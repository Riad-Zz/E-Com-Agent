import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from agent.conversation_context import ConversationContextStore
from agent.llm.model import QwenModelManager
from agent.logging.agent_logger import LOG_FILE
from agent.orchestrator import AgentOrchestrator
from agent.rag import RAGService
from agent.retrieval.product_retriever import (
    format_product_for_llm,
    serialize_products_for_chat,
)
from agent.retrieval.query_parser import parse_customer_query
from agent.tools.executor import execute_tool
from agent.tools.product_tools import GetProductDetailsArgs, SearchProductsArgs
from apps.api.main import app
from apps.api.services import cart_service, product_service
from apps.api.tests.test_products import asgi_request


class _StubModelManager:
    """Deterministic LLM stub for testing orchestration without loading Qwen weights."""

    def __init__(self) -> None:
        self.call_count = 0

    def generate_chat_completion(
        self, messages: list[dict[str, str]], max_new_tokens: int = 110
    ) -> str:
        self.call_count += 1
        return "Here are the matching products from our store."


class TestModularAgent(unittest.TestCase):
    def test_five_user_queries_through_modular_pipeline(self) -> None:
        # 1. Men Running Shoes -> prod-03
        plan1 = parse_customer_query("Men Running Shoes")
        self.assertEqual(plan1.tool_name, "search_products")
        self.assertIsNone(plan1.tool_args["category"])
        exec1 = execute_tool(plan1.tool_name, plan1.tool_args)
        self.assertIsInstance(exec1.validated_args, SearchProductsArgs)
        self.assertEqual([p["id"] for p in exec1.results], ["prod-03"])

        # 2. Find me keyboard -> prod-21
        plan2 = parse_customer_query("Find me keyboard")
        exec2 = execute_tool(plan2.tool_name, plan2.tool_args)
        self.assertEqual([p["id"] for p in exec2.results], ["prod-21"])

        # 3. Any shoe available in the platform -> prod-03 & prod-11
        plan3 = parse_customer_query("Any shoe available in the platform")
        exec3 = execute_tool(plan3.tool_name, plan3.tool_args)
        self.assertEqual([p["id"] for p in exec3.results], ["prod-03", "prod-11"])

        # 4. Keyboard -> prod-21 only
        plan4 = parse_customer_query("Keyboard")
        exec4 = execute_tool(plan4.tool_name, plan4.tool_args)
        self.assertEqual([p["id"] for p in exec4.results], ["prod-21"])

        # 5. Winter wears -> all 6 winter-wear products
        plan5 = parse_customer_query("Winter wears")
        self.assertEqual(plan5.tool_args["category"], "winter-wear")
        exec5 = execute_tool(plan5.tool_name, plan5.tool_args)
        self.assertEqual(
            [p["id"] for p in exec5.results],
            ["prod-10", "prod-14", "prod-29", "prod-30", "prod-31", "prod-32"],
        )

    def test_orchestrator_returns_structured_products_and_variants(self) -> None:
        orchestrator = AgentOrchestrator(model_manager=_StubModelManager())  # type: ignore[arg-type]

        found = orchestrator.handle_message("Men Running Shoes")
        self.assertEqual(
            found["response"], "Here are the matching products from our store."
        )
        self.assertEqual(len(found["products"]), 1)
        card = found["products"][0]
        self.assertEqual(card["id"], "prod-03")
        self.assertEqual(card["slug"], "adidas-adi-dash-running-shoes")
        self.assertEqual(card["price"], 60)
        self.assertEqual(card["currency"], "SAR")
        self.assertEqual(card["stock"], 17)
        self.assertEqual(len(card["variants"]), 2)

        empty = orchestrator.handle_message(
            "Find a wireless mouse under 1500 taka."
        )
        self.assertEqual(empty["products"], [])
        self.assertIn("couldn't find", empty["response"])

    def test_product_details_and_lazy_rag_service(self) -> None:
        q = "What is the current stock of Studio ANC Wireless Headphones?"
        plan = parse_customer_query(q)
        self.assertEqual(plan.tool_name, "get_product_details")
        exec_res = execute_tool(plan.tool_name, plan.tool_args)
        self.assertIsInstance(exec_res.validated_args, GetProductDetailsArgs)
        self.assertEqual([p["id"] for p in exec_res.results], ["prod-18"])
        self.assertIn("Total Stock: 19", format_product_for_llm(exec_res.results[0]))

        cards = serialize_products_for_chat(exec_res.results)
        self.assertEqual(len(cards), 1)
        self.assertEqual(cards[0]["id"], "prod-18")
        self.assertEqual(len(cards[0]["variants"]), 2)

        lazy_rag = RAGService(eager_load=False)
        self.assertFalse(lazy_rag.model_manager.is_loaded)
        self.assertTrue(LOG_FILE.exists())

    def test_conversational_greetings_skip_tools_and_preserve_product_search(self) -> None:
        stub = _StubModelManager()
        orchestrator = AgentOrchestrator(model_manager=stub)  # type: ignore[arg-type]

        hi = orchestrator.handle_message("Hi")
        self.assertEqual(hi["response"], "Hey! Welcome to UNeed. How can I help you today?")
        self.assertEqual(hi["products"], [])

        hello = orchestrator.handle_message("Hello!")
        self.assertEqual(hello["response"], "Hello! Looking for something today?")
        self.assertEqual(hello["products"], [])

        status_reply = orchestrator.handle_message("How are you?")
        self.assertEqual(
            status_reply["response"],
            "I'm doing great! Ready to help you find something.",
        )
        self.assertEqual(status_reply["products"], [])

        thanks = orchestrator.handle_message("Thanks")
        self.assertEqual(
            thanks["response"],
            "You're welcome! Let me know if you need anything else.",
        )
        self.assertEqual(thanks["products"], [])

        bye = orchestrator.handle_message("Bye")
        self.assertEqual(bye["products"], [])
        self.assertIn("Goodbye", bye["response"])
        self.assertEqual(stub.call_count, 0)

        # Greeting combined with a product request must still invoke product search.
        mixed = orchestrator.handle_message("Hi, find me keyboard")
        self.assertEqual([p["id"] for p in mixed["products"]], ["prod-21"])
        self.assertEqual(stub.call_count, 1)

    def test_missing_local_model_raises_helpful_download_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            missing_dir = Path(tmpdir) / "missing-qwen"
            manager = QwenModelManager(model_path=str(missing_dir))
            with self.assertRaises(FileNotFoundError) as ctx:
                manager.load()
            self.assertIn("download_models.py", str(ctx.exception))

    def test_conversational_add_to_cart_flows_and_validation(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_dir = Path(tmpdir)
            tmp_carts = tmp_dir / "carts.json"
            shutil.copy2(cart_service.CARTS_DATA_PATH, tmp_carts)
            tmp_products = tmp_dir / "products.json"
            shutil.copy2(product_service.PRODUCTS_DATA_PATH, tmp_products)

            store = ConversationContextStore()
            orchestrator = AgentOrchestrator(
                model_manager=_StubModelManager(),  # type: ignore[arg-type]
                context_store=store,
            )

            # 1. Search keyboard -> add first result
            search_kb = orchestrator.handle_message(
                "Find me a wireless keyboard.",
                session_id="s1",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertEqual([p["id"] for p in search_kb["products"]], ["prod-21"])

            add_first = orchestrator.handle_message(
                "Add the first one to my cart.",
                session_id="s1",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(add_first["action"]["success"])
            self.assertEqual(add_first["action"]["product_id"], "prod-21")
            self.assertEqual(add_first["action"]["quantity"], 1)
            self.assertIn("Compact Wireless Aluminum Keyboard", add_first["response"])
            self.assertEqual(
                cart_service.get_cart("guest:s1", carts_path=tmp_carts, products_path=tmp_products),
                [
                    {
                        "productId": "prod-21",
                        "variantId": "v-21-bk-reg",
                        "color": "Black",
                        "size": "Regular",
                        "quantity": 1,
                    }
                ],
            )

            # 2. Search multiple products -> add second result ("Add the second one.")
            search_wireless = orchestrator.handle_message(
                "Show me wireless products",
                session_id="s2",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertEqual(
                [p["id"] for p in search_wireless["products"][:2]],
                ["prod-18", "prod-21"],
            )
            add_second = orchestrator.handle_message(
                "Add the second one.",
                session_id="s2",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(add_second["action"]["success"])
            self.assertEqual(add_second["action"]["product_id"], "prod-21")

            # Also verify phrase "Put that keyboard in my cart." & "Add option 1 to my cart."
            put_that = orchestrator.handle_message(
                "Put that keyboard in my cart.",
                session_id="s2",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(put_that["action"]["success"])
            self.assertEqual(put_that["action"]["product_id"], "prod-21")
            self.assertEqual(
                cart_service.get_cart("guest:s2", carts_path=tmp_carts, products_path=tmp_products)[0]["quantity"],
                2,
            )

            # 3. Add two units of the first result ("Add two of the first one.")
            orchestrator.handle_message(
                "Find me a wireless keyboard.",
                session_id="s3",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            add_two = orchestrator.handle_message(
                "Add two of the first one.",
                session_id="s3",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(add_two["action"]["success"])
            self.assertEqual(add_two["action"]["quantity"], 2)
            self.assertEqual(
                cart_service.get_cart("guest:s3", carts_path=tmp_carts, products_path=tmp_products)[0]["quantity"],
                2,
            )

            # 4. Explicit product ID ("Add prod-21 to my cart.")
            add_explicit = orchestrator.handle_message(
                "Add prod-21 to my cart.",
                session_id="s4",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(add_explicit["action"]["success"])
            self.assertEqual(add_explicit["action"]["product_id"], "prod-21")

            # 5. Ambiguous reference -> ask clarification without adding
            orchestrator.handle_message(
                "Any shoe available in the platform",
                session_id="s5",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            ambig = orchestrator.handle_message(
                "Add that one to my cart.",
                session_id="s5",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(ambig["action"]["success"])
            self.assertEqual(ambig["action"]["reason"], "clarification_required")
            self.assertEqual(
                cart_service.get_cart("guest:s5", carts_path=tmp_carts, products_path=tmp_products),
                [],
            )

            # 6a. Out-of-stock variant (real catalog: prod-02 Blue / L has stock=0)
            oos_variant = orchestrator.handle_message(
                "Add Polo Collar T-Shirt Blue L to my cart.",
                session_id="s6",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(oos_variant["action"]["success"])
            self.assertEqual(oos_variant["action"]["reason"], "out_of_stock")
            self.assertIn("out of stock", oos_variant["response"].lower())

            # 6b. Entire product out of stock in isolated temp copy
            raw_catalog = json.loads(tmp_products.read_text(encoding="utf-8"))
            for item in raw_catalog:
                if item["id"] == "prod-21":
                    for v in item["variants"]:
                        v["stock"] = 0
            tmp_oos_products = tmp_dir / "products_oos.json"
            tmp_oos_products.write_text(json.dumps(raw_catalog), encoding="utf-8")

            orchestrator.handle_message(
                "Find me a wireless keyboard.",
                session_id="s6b",
                products_path=tmp_oos_products,
                carts_path=tmp_carts,
            )
            oos_full = orchestrator.handle_message(
                "Add the first one to my cart.",
                session_id="s6b",
                products_path=tmp_oos_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(oos_full["action"]["success"])
            self.assertEqual(oos_full["action"]["reason"], "out_of_stock")

            # 7. Multi-variant product requires variant choice before adding, then follow-up works
            orchestrator.handle_message(
                "Men Running Shoes",
                session_id="s7",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            needs_var = orchestrator.handle_message(
                "Add the first one to my cart.",
                session_id="s7",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(needs_var["action"]["success"])
            self.assertEqual(needs_var["action"]["reason"], "variant_required")
            self.assertIn("Blue / L", needs_var["response"])
            self.assertEqual(
                cart_service.get_cart("guest:s7", carts_path=tmp_carts, products_path=tmp_products),
                [],
            )

            picked_var = orchestrator.handle_message(
                "Blue L",
                session_id="s7",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertTrue(picked_var["action"]["success"])
            self.assertEqual(picked_var["action"]["product_id"], "prod-03")
            self.assertEqual(picked_var["action"]["variant_id"], "v-03-bl-l")

            # Same-session explicit switch to another named product (Polo Collar T-Shirt Blue L)
            # must resolve to prod-02, not collide on variant letter 'L' with s7 shoe search.
            other_oos = orchestrator.handle_message(
                "Add Polo Collar T-Shirt Blue L to my cart.",
                session_id="s7",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(other_oos["action"]["success"])
            self.assertEqual(other_oos["action"]["product_id"], "prod-02")
            self.assertEqual(other_oos["action"]["reason"], "out_of_stock")

            # 9. Session and user isolation: sess-b and user-ahmed cannot use sess-a / user-sara context
            orchestrator.handle_message(
                "Find me a wireless keyboard.",
                session_id="isolated-a",
                user_id="user-sara",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            cross_session = orchestrator.handle_message(
                "Add the first one to my cart.",
                session_id="isolated-b",
                user_id="user-sara",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(cross_session["action"]["success"])
            self.assertEqual(cross_session["action"]["reason"], "clarification_required")

            cross_user = orchestrator.handle_message(
                "Add the first one to my cart.",
                session_id="isolated-a",
                user_id="user-ahmed",
                products_path=tmp_products,
                carts_path=tmp_carts,
            )
            self.assertFalse(cross_user["action"]["success"])
            self.assertEqual(cross_user["action"]["reason"], "clarification_required")

    def test_http_chat_followup_updates_persisted_backend_cart(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_carts = Path(tmpdir) / "carts.json"
            shutil.copy2(cart_service.CARTS_DATA_PATH, tmp_carts)

            fake_rag = RAGService(eager_load=False)
            fake_rag.orchestrator = AgentOrchestrator(
                model_manager=_StubModelManager(),  # type: ignore[arg-type]
                context_store=ConversationContextStore(),
            )

            prev_rag = getattr(app.state, "rag", None)
            app.state.rag = fake_rag
            try:
                with patch.object(cart_service, "CARTS_DATA_PATH", tmp_carts):
                    s1, search_res = asgi_request(
                        "POST",
                        "/chat",
                        body={
                            "message": "Find me a wireless keyboard.",
                            "session_id": "http-sara-1",
                            "user_id": "user-sara",
                        },
                    )
                    self.assertEqual(s1, 200)
                    self.assertEqual([p["id"] for p in search_res["products"]], ["prod-21"])

                    s2, action_res = asgi_request(
                        "POST",
                        "/chat",
                        body={
                            "message": "Add option 1 to my cart.",
                            "session_id": "http-sara-1",
                            "user_id": "user-sara",
                        },
                    )
                    self.assertEqual(s2, 200)
                    self.assertTrue(action_res["action"]["success"])
                    self.assertEqual(action_res["action"]["product_id"], "prod-21")

                    s3, cart_res = asgi_request("GET", "/api/cart/user-sara")
                    self.assertEqual(s3, 200)
                    self.assertTrue(
                        any(
                            item["productId"] == "prod-21" and item["quantity"] == 1
                            for item in cart_res["items"]
                        )
                    )
            finally:
                app.state.rag = prev_rag


if __name__ == "__main__":
    unittest.main()
