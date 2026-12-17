import copy
from pathlib import Path
from typing import Any

from apps.api.services.json_store import read_json, update_json_atomic
from apps.api.services.product_service import (
    DATA_DIR,
    PRODUCTS_DATA_PATH,
    get_product_by_id,
)

CARTS_DATA_PATH = DATA_DIR / "carts.json"


def _normalize_cart_key(cart_key: str) -> str:
    cleaned = cart_key.strip()
    if not cleaned:
        raise ValueError("Cart key cannot be empty.")
    return cleaned


def _find_variant(product: dict[str, Any], variant_id: str) -> dict[str, Any] | None:
    for variant in product.get("variants", []):
        if str(variant.get("id", "")) == variant_id:
            return variant
    return None


def _sanitize_cart_items(
    raw_items: Any,
    products_path: Path | None = None,
) -> list[dict[str, Any]]:
    if not isinstance(raw_items, list):
        return []

    valid: list[dict[str, Any]] = []
    for entry in raw_items:
        if not isinstance(entry, dict):
            continue
        product_id = str(entry.get("productId", "")).strip()
        variant_id = str(entry.get("variantId", "")).strip()
        if not product_id or not variant_id:
            continue

        product = get_product_by_id(product_id, data_path=products_path or PRODUCTS_DATA_PATH)
        if product is None:
            continue
        variant = _find_variant(product, variant_id)
        if variant is None:
            continue

        try:
            qty = max(1, int(entry.get("quantity", 1)))
        except (TypeError, ValueError):
            qty = 1

        valid.append(
            {
                "productId": str(product["id"]),
                "variantId": str(variant["id"]),
                "color": str(variant["color"]),
                "size": str(variant["size"]),
                "quantity": qty,
            }
        )
    return valid


def get_cart(
    cart_key: str,
    carts_path: Path | None = None,
    products_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Return validated cart item references for a cart key."""
    key = _normalize_cart_key(cart_key)
    data = read_json(carts_path or CARTS_DATA_PATH)
    if not isinstance(data, dict):
        raise ValueError("Carts data store must be a JSON object.")
    return _sanitize_cart_items(data.get(key, []), products_path=products_path)


def replace_cart(
    cart_key: str,
    items: list[dict[str, Any]],
    carts_path: Path | None = None,
    products_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Replace a user's cart with sanitized references."""
    key = _normalize_cart_key(cart_key)
    cleaned = _sanitize_cart_items(items, products_path=products_path)

    def _updater(current: Any) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        if not isinstance(current, dict):
            raise ValueError("Carts data store must be a JSON object.")
        next_map = copy.deepcopy(current)
        next_map[key] = cleaned
        return next_map, copy.deepcopy(cleaned)

    return update_json_atomic(carts_path or CARTS_DATA_PATH, _updater)


def add_cart_item(
    cart_key: str,
    product_id: str,
    variant_id: str,
    quantity: int = 1,
    carts_path: Path | None = None,
    products_path: Path | None = None,
) -> dict[str, Any]:
    """Add a product variant to the cart with live backend stock validation."""
    key = _normalize_cart_key(cart_key)
    if quantity < 1:
        raise ValueError("Quantity must be at least 1.")

    product = get_product_by_id(
        product_id, data_path=products_path or PRODUCTS_DATA_PATH
    )
    if product is None:
        raise LookupError("Product not found.")

    variant = _find_variant(product, variant_id)
    if variant is None:
        raise ValueError("Selected product variant was not found.")

    available_stock = max(0, int(variant.get("stock", 0)))
    if available_stock <= 0:
        current_items = get_cart(
            key, carts_path=carts_path, products_path=products_path
        )
        return {
            "ok": False,
            "reason": "out_of_stock",
            "items": current_items,
        }

    def _updater(current: Any) -> tuple[dict[str, Any], dict[str, Any]]:
        if not isinstance(current, dict):
            raise ValueError("Carts data store must be a JSON object.")

        next_map = copy.deepcopy(current)
        existing = _sanitize_cart_items(
            next_map.get(key, []), products_path=products_path
        )

        idx = next(
            (
                i
                for i, item in enumerate(existing)
                if item["productId"] == product["id"]
                and item["variantId"] == variant["id"]
            ),
            None,
        )
        current_qty = existing[idx]["quantity"] if idx is not None else 0
        target_qty = current_qty + quantity
        capped = target_qty > available_stock
        next_qty = min(target_qty, available_stock)

        entry = {
            "productId": str(product["id"]),
            "variantId": str(variant["id"]),
            "color": str(variant["color"]),
            "size": str(variant["size"]),
            "quantity": next_qty,
        }
        if idx is not None:
            existing[idx] = entry
        else:
            existing.append(entry)

        next_map[key] = existing
        return next_map, {
            "ok": True,
            "reason": "capped" if capped else None,
            "items": copy.deepcopy(existing),
        }

    return update_json_atomic(carts_path or CARTS_DATA_PATH, _updater)


def merge_cart_items(
    target_key: str,
    guest_items: list[dict[str, Any]],
    carts_path: Path | None = None,
    products_path: Path | None = None,
) -> dict[str, Any]:
    """Merge guest cart items into a user's persisted cart, clamped by live stock."""
    key = _normalize_cart_key(target_key)
    sanitized_guest = _sanitize_cart_items(guest_items, products_path=products_path)

    def _updater(current: Any) -> tuple[dict[str, Any], dict[str, Any]]:
        if not isinstance(current, dict):
            raise ValueError("Carts data store must be a JSON object.")

        next_map = copy.deepcopy(current)
        user_items = _sanitize_cart_items(
            next_map.get(key, []), products_path=products_path
        )

        merged_by_key: dict[tuple[str, str], dict[str, Any]] = {}
        adjusted: list[str] = []

        for item in [*user_items, *sanitized_guest]:
            pair = (item["productId"], item["variantId"])
            product = get_product_by_id(
                item["productId"], data_path=products_path or PRODUCTS_DATA_PATH
            )
            if product is None:
                continue
            variant = _find_variant(product, item["variantId"])
            if variant is None:
                continue

            stock = max(0, int(variant.get("stock", 0)))
            existing_qty = (
                merged_by_key[pair]["quantity"] if pair in merged_by_key else 0
            )
            combined_qty = existing_qty + item["quantity"]
            capped_qty = min(combined_qty, stock) if stock > 0 else 0

            if combined_qty > stock:
                adjusted.append(str(product["id"]))

            if capped_qty > 0:
                merged_by_key[pair] = {
                    "productId": str(product["id"]),
                    "variantId": str(variant["id"]),
                    "color": str(variant["color"]),
                    "size": str(variant["size"]),
                    "quantity": capped_qty,
                }

        merged_list = list(merged_by_key.values())
        next_map[key] = merged_list
        return next_map, {
            "items": copy.deepcopy(merged_list),
            "adjustedItems": list(dict.fromkeys(adjusted)),
        }

    return update_json_atomic(carts_path or CARTS_DATA_PATH, _updater)

