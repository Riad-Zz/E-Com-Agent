from pathlib import Path
from typing import Any

from agent.conversation import match_conversational_intent
from agent.conversation_context import (
    DEFAULT_CONTEXT_STORE,
    ConversationContextStore,
)
from agent.llm.model import QwenModelManager
from agent.llm.response_generator import (
    generate_assistant_response,
    generate_cart_action_response,
)
from agent.logging.agent_logger import get_agent_logger
from agent.retrieval.product_retriever import serialize_products_for_chat
from agent.retrieval.query_parser import parse_customer_query
from agent.retrieval.reference_resolver import (
    parse_cart_action_request,
    resolve_cart_target,
)
from agent.tools.executor import execute_tool
from agent.tools.registry import DEFAULT_TOOL_REGISTRY, ToolRegistry
from apps.api.services import cart_service, product_service

logger = get_agent_logger()


class AgentOrchestrator:
    """Coordinates query parsing, context tracking, tool execution, cards, and LLM reply."""

    def __init__(
        self,
        model_manager: QwenModelManager,
        registry: ToolRegistry = DEFAULT_TOOL_REGISTRY,
        context_store: ConversationContextStore = DEFAULT_CONTEXT_STORE,
    ) -> None:
        self.model_manager = model_manager
        self.registry = registry
        self.context_store = context_store

    def handle_message(
        self,
        question: str,
        session_id: str | None = None,
        user_id: str | None = None,
        products_path: Path | None = None,
        categories_path: Path | None = None,
        store_config_path: Path | None = None,
        carts_path: Path | None = None,
    ) -> dict[str, Any]:
        """Run the full agent pipeline for a customer question or follow-up action."""
        resolved_products_path = products_path or product_service.PRODUCTS_DATA_PATH
        resolved_categories_path = (
            categories_path or product_service.CATEGORIES_DATA_PATH
        )
        resolved_store_config_path = (
            store_config_path or product_service.STORE_CONFIG_DATA_PATH
        )
        resolved_carts_path = carts_path or cart_service.CARTS_DATA_PATH

        if not question or not question.strip():
            raise ValueError("Question cannot be empty.")

        logger.info("[CHAT] New user message received.")
        logger.info("[AGENT] Interpreting user request.")
        logger.info(f"[AGENT] Original query: {question.strip()}")

        small_talk = match_conversational_intent(question)
        if small_talk is not None:
            logger.info(
                f"[AGENT] Conversational intent handled (intent={small_talk.intent}); "
                "skipping product search tools."
            )
            logger.info("[CHAT] Conversational response returned successfully.")
            return {
                "response": small_talk.response,
                "products": [],
                "action": None,
            }

        context = self.context_store.get(session_id=session_id, user_id=user_id)

        cart_intent = parse_cart_action_request(
            question,
            context=context,
            products_path=resolved_products_path,
        )
        if cart_intent is not None:
            logger.info("[AGENT] User requested a cart action.")
            logger.info(
                f"[AGENT] Resolving product reference: {cart_intent.reference_text}."
            )
            resolution = resolve_cart_target(
                question=question,
                parsed=cart_intent,
                context=context,
                products_path=resolved_products_path,
                categories_path=resolved_categories_path,
            )

            if not resolution.resolved or not resolution.product or not resolution.variant:
                self.context_store.set_selected_product(
                    resolution.awaiting_variant_product_id,
                    session_id=session_id,
                    user_id=user_id,
                )
                clarification = (
                    resolution.clarification_message
                    or "Could you clarify which product you would like to add to your cart?"
                )
                logger.info(f"[AGENT] Cart action needs clarification: {clarification}")
                return {
                    "response": clarification,
                    "products": [],
                    "action": {
                        "success": False,
                        "action": "add_to_cart",
                        "product_id": str(resolution.product["id"])
                        if resolution.product
                        else None,
                        "product_name": (
                            (resolution.product.get("name") or {}).get("en")
                            if resolution.product
                            else None
                        ),
                        "variant_id": None,
                        "color": None,
                        "size": None,
                        "quantity": 0,
                        "reason": (
                            "variant_required"
                            if resolution.awaiting_variant_product_id
                            else "clarification_required"
                        ),
                        "message": clarification,
                    },
                }

            self.context_store.set_selected_product(
                None,
                session_id=session_id,
                user_id=user_id,
            )

            product_id = str(resolution.product["id"])
            variant_id = str(resolution.variant["id"])
            logger.info(f"[AGENT] Resolved product: {product_id}.")

            cleaned_user = (user_id or "").strip()
            cleaned_session = (session_id or "").strip() or "default"
            cart_key = cleaned_user if cleaned_user else f"guest:{cleaned_session}"

            execution = execute_tool(
                tool_name="add_to_cart",
                raw_args={
                    "cart_key": cart_key,
                    "product_id": product_id,
                    "variant_id": variant_id,
                    "quantity": resolution.quantity,
                },
                registry=self.registry,
                products_path=resolved_products_path,
                categories_path=resolved_categories_path,
                carts_path=resolved_carts_path,
            )

            action_result = execution.action_result or {
                "success": False,
                "action": "add_to_cart",
                "product_id": product_id,
                "product_name": (resolution.product.get("name") or {}).get("en"),
                "variant_id": variant_id,
                "quantity": 0,
                "reason": "execution_failed",
                "message": "Unable to update your cart.",
            }

            if action_result.get("success"):
                logger.info("[AGENT] Action completed successfully.")
            else:
                logger.info(
                    f"[AGENT] Action could not be completed (reason={action_result.get('reason')})."
                )

            response_text = generate_cart_action_response(
                question=question,
                action_result=action_result,
                model_manager=self.model_manager,
            )
            return {
                "response": response_text,
                "products": [],
                "action": action_result,
            }

        plan = parse_customer_query(question, categories_path=resolved_categories_path)
        execution = execute_tool(
            tool_name=plan.tool_name,
            raw_args=plan.tool_args,
            registry=self.registry,
            products_path=resolved_products_path,
            categories_path=resolved_categories_path,
            carts_path=resolved_carts_path,
        )

        if execution.results:
            self.context_store.update_search_results(
                execution.results,
                session_id=session_id,
                user_id=user_id,
            )

        structured_products = serialize_products_for_chat(
            execution.results,
            store_config_path=resolved_store_config_path,
        )
        response_text = generate_assistant_response(
            question=question,
            results=execution.results,
            model_manager=self.model_manager,
        )

        if execution.results:
            logger.info("[CHAT] Response generated successfully.")

        return {
            "response": response_text,
            "products": structured_products,
            "action": None,
        }
