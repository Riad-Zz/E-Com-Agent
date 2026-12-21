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


def generate_cart_action_response(
    question: str,
    action_result: dict[str, Any],
    model_manager: QwenModelManager | None = None,
) -> str:
    """Generate a grounded confirmation or failure reply from an executed cart tool result."""
    if not action_result.get("success") or action_result.get("reason") == "capped":
        return str(action_result.get("message") or "Unable to update your cart.")

    product_name = str(action_result.get("product_name") or "the selected product")
    quantity = int(action_result.get("quantity") or 1)
    fallback = (
        f"Done! I've added {quantity} x {product_name} to your cart."
        if quantity > 1
        else f"Done! I've added {product_name} to your cart."
    )

    if model_manager is None:
        return fallback

    color = action_result.get("color")
    size = action_result.get("size")
    variant_detail = f"{color} / {size}" if color and size else ""

    messages = [
        {
            "role": "system",
            "content": (
                "You are a concise, friendly UNeed shopping assistant speaking directly to the customer. "
                "The backend cart action has ALREADY succeeded. Write one short confirmation sentence "
                "addressing the shopper as 'you' (never say 'the customer' or 'they'), stating the exact "
                "product name and quantity added to 'your cart'. Do not invent prices or extra items."
            ),
        },
        {
            "role": "user",
            "content": (
                f"Customer message: {question}\n"
                f"Confirmed backend result: added quantity={quantity}, "
                f"product_name='{product_name}'"
                + (f", option='{variant_detail}'" if variant_detail else "")
                + "."
            ),
        },
    ]

    logger.info("[LLM] Generating cart action confirmation.")
    try:
        candidate = model_manager.generate_chat_completion(messages, max_new_tokens=60)
    except Exception as exc:
        logger.exception(f"[ERROR] Cart confirmation LLM generation failed: {exc}")
        return fallback

    cand_lower = candidate.lower()
    if (
        candidate
        and product_name.lower() in cand_lower
        and any(word in cand_lower for word in ("added", "cart", "in your"))
        and not any(
            third_person in cand_lower
            for third_person in ("customer", "their cart", "the user", "they ")
        )
        and (quantity == 1 or str(quantity) in cand_lower)
    ):
        return candidate
    return fallback

