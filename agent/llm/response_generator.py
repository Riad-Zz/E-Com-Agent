from typing import Any

from agent.llm.model import QwenModelManager
from agent.logging.agent_logger import get_agent_logger
from agent.retrieval.product_retriever import format_product_for_llm

logger = get_agent_logger()

NO_MATCH_RESPONSE = (
    "Sorry, I couldn't find any matching products in our store catalog."
)


def generate_assistant_response(
    question: str,
    results: list[dict[str, Any]],
    model_manager: QwenModelManager,
) -> str:
    """Generate a concise natural-language reply strictly grounded in tool results."""
    if not results:
        logger.info("[CHAT] No matching products found; returning grounded response.")
        return NO_MATCH_RESPONSE

    product_context = "\n\n".join(
        format_product_for_llm(product) for product in results
    )

    messages = [
        {
            "role": "system",
            "content": (
                "You are a concise, helpful shopping assistant for UNeed. "
                "Structured product cards with image, price, and stock will be shown "
                "directly below your reply. Write only 1 or 2 short, friendly sentences "
                "answering the customer's question using ONLY the supplied records. "
                "Do not list raw product IDs, bulleted specs, or repeat full descriptions. "
                "Do not invent products, prices, or stock counts."
            ),
        },
        {
            "role": "user",
            "content": (
                f"Customer question:\n{question}\n\n"
                f"Matching product records ({len(results)} found):\n{product_context}\n\n"
                "Provide a brief 1-2 sentence reply."
            ),
        },
    ]

    logger.info("[LLM] Generating final response.")
    try:
        return model_manager.generate_chat_completion(messages, max_new_tokens=110)
    except Exception as exc:
        logger.exception(f"[ERROR] LLM generation failed: {exc}")
        raise

