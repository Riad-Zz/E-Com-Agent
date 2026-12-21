from pathlib import Path
import tempfile
import unittest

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


if __name__ == "__main__":
    unittest.main()
