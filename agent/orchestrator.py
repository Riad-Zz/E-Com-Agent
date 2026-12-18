from pathlib import Path
from typing import Any

from agent.conversation import match_conversational_intent
from agent.llm.model import QwenModelManager
from agent.llm.response_generator import generate_assistant_response
from agent.logging.agent_logger import get_agent_logger
from agent.retrieval.product_retriever import serialize_products_for_chat
from agent.retrieval.query_parser import parse_customer_query
from agent.tools.executor import execute_tool
from agent.tools.registry import DEFAULT_TOOL_REGISTRY, ToolRegistry
from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    PRODUCTS_DATA_PATH,
    STORE_CONFIG_DATA_PATH,
)

logger = get_agent_logger()


class AgentOrchestrator:
    """Coordinates query parsing, tool execution, structured cards, and LLM reply."""

    def __init__(
        self,
        model_manager: QwenModelManager,
        registry: ToolRegistry = DEFAULT_TOOL_REGISTRY,
    ) -> None:
        self.model_manager = model_manager
        self.registry = registry

    def handle_message(
        self,
        question: str,
        products_path: Path = PRODUCTS_DATA_PATH,
        categories_path: Path = CATEGORIES_DATA_PATH,
        store_config_path: Path = STORE_CONFIG_DATA_PATH,
    ) -> dict[str, Any]:
        """Run the full agent pipeline for a customer question."""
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
            }

        plan = parse_customer_query(question, categories_path=categories_path)
        execution = execute_tool(
            tool_name=plan.tool_name,
            raw_args=plan.tool_args,
            registry=self.registry,
            products_path=products_path,
            categories_path=categories_path,
        )

        structured_products = serialize_products_for_chat(
            execution.results,
            store_config_path=store_config_path,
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
        }

