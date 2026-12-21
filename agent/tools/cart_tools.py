from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field

from agent.logging.agent_logger import get_agent_logger
from apps.api.services import cart_service, product_service
from apps.api.services.cart_service import (
    add_cart_item,
    get_cart,
)
from apps.api.services.product_service import get_product_by_id

logger = get_agent_logger()


class AddToCartArgs(BaseModel):
    """Validated arguments for the backend add_to_cart tool."""

    cart_key: str = Field(..., min_length=1)
    product_id: str = Field(..., min_length=1)
    variant_id: str = Field(..., min_length=1)
    quantity: int = Field(default=1, ge=1)


def _find_variant(product: dict[str, Any], variant_id: str) -> dict[str, Any] | None:
    for variant in product.get("variants") or []:
        if str(variant.get("id", "")) == variant_id:
            return variant
    return None


def add_to_cart(
    args: AddToCartArgs,
    products_path: Path | None = None,
    categories_path: Path | None = None,
    carts_path: Path | None = None,
) -> dict[str, Any]:
    """Add a resolved product variant to the user's cart using backend cart_service."""
    del categories_path  # Unused; kept for uniform handler signature compatibility.
    resolved_products_path = products_path or product_service.PRODUCTS_DATA_PATH
    resolved_carts_path = carts_path or cart_service.CARTS_DATA_PATH

    logger.info("[TOOL] Executing add_to_cart.")
    logger.info("[BACKEND] Validating product and stock.")

    product = get_product_by_id(args.product_id, data_path=resolved_products_path)
    if product is None:
        logger.info("[BACKEND] Cart update rejected: product not found.")
        return {
            "success": False,
            "action": "add_to_cart",
            "product_id": args.product_id,
            "product_name": None,
            "variant_id": args.variant_id,
            "color": None,
            "size": None,
            "quantity": 0,
            "reason": "product_not_found",
            "message": f"Product '{args.product_id}' does not exist in the catalog.",
        }

    name_field = product.get("name", {})
    product_name = (
        str(name_field.get("en") or name_field.get("ar") or product["id"])
        if isinstance(name_field, dict)
        else str(name_field or product["id"])
    )

    variant = _find_variant(product, args.variant_id)
    if variant is None:
        logger.info("[BACKEND] Cart update rejected: variant not found.")
        return {
            "success": False,
            "action": "add_to_cart",
            "product_id": str(product["id"]),
            "product_name": product_name,
            "variant_id": args.variant_id,
            "color": None,
            "size": None,
            "quantity": 0,
            "reason": "variant_not_found",
            "message": f"The selected option for {product_name} could not be found.",
        }

    color = str(variant.get("color", ""))
    size = str(variant.get("size", ""))

    # Measure previous cart quantity so the confirmed added delta is always exact.
    existing_items = get_cart(
        args.cart_key,
        carts_path=resolved_carts_path,
        products_path=resolved_products_path,
    )
    prev_qty = next(
        (
            int(item.get("quantity", 0))
            for item in existing_items
            if item.get("productId") == product["id"]
            and item.get("variantId") == variant["id"]
        ),
        0,
    )

    result = add_cart_item(
        cart_key=args.cart_key,
        product_id=str(product["id"]),
        variant_id=str(variant["id"]),
        quantity=args.quantity,
        carts_path=resolved_carts_path,
        products_path=resolved_products_path,
    )

    if not result.get("ok"):
        logger.info("[BACKEND] Cart update rejected: out of stock.")
        return {
            "success": False,
            "action": "add_to_cart",
            "product_id": str(product["id"]),
            "product_name": product_name,
            "variant_id": str(variant["id"]),
            "color": color,
            "size": size,
            "quantity": 0,
            "reason": str(result.get("reason") or "out_of_stock"),
            "message": f"Sorry, {product_name} ({color} / {size}) is currently out of stock.",
        }

    new_total_qty = next(
        (
            int(item.get("quantity", 0))
            for item in result.get("items", [])
            if item.get("productId") == product["id"]
            and item.get("variantId") == variant["id"]
        ),
        0,
    )
    added_qty = max(0, new_total_qty - prev_qty)
    reason = result.get("reason")

    if added_qty == 0 and reason == "capped":
        logger.info("[BACKEND] Cart update rejected: max available stock already in cart.")
        return {
            "success": False,
            "action": "add_to_cart",
            "product_id": str(product["id"]),
            "product_name": product_name,
            "variant_id": str(variant["id"]),
            "color": color,
            "size": size,
            "quantity": 0,
            "reason": "capped",
            "message": (
                f"Your cart already has all {new_total_qty} available units of "
                f"{product_name}."
            ),
        }

    logger.info("[BACKEND] Cart updated successfully.")

    if reason == "capped":
        message = (
            f"Added {added_qty} of {product_name} to your cart "
            f"(capped at maximum available stock: {new_total_qty})."
        )
    else:
        message = "Product added to cart."

    return {
        "success": True,
        "action": "add_to_cart",
        "product_id": str(product["id"]),
        "product_name": product_name,
        "variant_id": str(variant["id"]),
        "color": color,
        "size": size,
        "quantity": added_qty,
        "reason": reason,
        "message": message,
    }
