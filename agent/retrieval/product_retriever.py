from pathlib import Path
from typing import Any, Literal

from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    PRODUCTS_DATA_PATH,
    STORE_CONFIG_DATA_PATH,
    get_all_products,
    get_product_by_id_or_slug,
    get_product_total_stock,
    get_store_config,
    search_products as backend_search_products,
)

SortOrder = Literal["price_asc", "price_desc", "rating", "latest"]


def retrieve_products(
    query: str | None = None,
    category: str | None = None,
    brand: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    in_stock: bool | None = None,
    sort_by: SortOrder | None = None,
    limit: int = 6,
    data_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> tuple[list[dict[str, Any]], int]:
    """Retrieve matching products from the live backend product_service."""
    total_before = len(get_all_products(data_path=data_path))
    results = backend_search_products(
        query=query,
        category=category,
        brand=brand,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort_by=sort_by,
        limit=limit,
        data_path=data_path,
        categories_path=categories_path,
    )
    return results, total_before


def retrieve_product_details(
    product_id_or_slug: str | None = None,
    product_name: str | None = None,
    data_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> tuple[list[dict[str, Any]], int]:
    """Retrieve detailed records for a specific product via backend product_service."""
    total_before = len(get_all_products(data_path=data_path))
    matches: list[dict[str, Any]] = []

    if product_id_or_slug:
        found = get_product_by_id_or_slug(
            product_id_or_slug,
            data_path=data_path,
        )
        if found is not None:
            matches = [found]
    elif product_name:
        matches = backend_search_products(
            query=product_name,
            limit=3,
            data_path=data_path,
            categories_path=categories_path,
        )

    return matches, total_before


def serialize_products_for_chat(
    products: list[dict[str, Any]],
    store_config_path: Path = STORE_CONFIG_DATA_PATH,
) -> list[dict[str, Any]]:
    """Build structured chat product cards directly from live backend records."""
    if not products:
        return []

    try:
        currency = str(get_store_config(store_config_path).get("currency", "SAR"))
    except Exception:
        currency = "SAR"

    cards: list[dict[str, Any]] = []
    for product in products:
        name_field = product.get("name", {})
        if isinstance(name_field, dict):
            name_en = str(name_field.get("en") or name_field.get("ar") or "")
            name_localized = {
                "ar": str(name_field.get("ar") or name_en),
                "en": str(name_field.get("en") or name_en),
            }
        else:
            name_en = str(name_field or "")
            name_localized = None

        images = product.get("images") or []
        first_image = str(images[0]) if images else ""

        cards.append(
            {
                "id": str(product.get("id", "")),
                "slug": str(product.get("slug", "")),
                "name": name_en,
                "nameLocalized": name_localized,
                "brand": str(product.get("brand", "")) or None,
                "price": product.get("price", 0),
                "currency": currency,
                "image": first_image,
                "stock": get_product_total_stock(product),
                "variants": product.get("variants", []),
            }
        )
    return cards


def format_product_for_llm(product: dict[str, Any]) -> str:
    """Format a backend product record into concise grounded context for Qwen."""
    name_field = product.get("name", {})
    name_en = (
        name_field.get("en", "") if isinstance(name_field, dict) else str(name_field)
    )
    name_ar = name_field.get("ar", "") if isinstance(name_field, dict) else ""

    desc_field = product.get("description", {})
    desc_en = (
        desc_field.get("en", "") if isinstance(desc_field, dict) else str(desc_field)
    )

    total_stock = get_product_total_stock(product)
    variants = product.get("variants", [])
    variant_summary = ", ".join(
        f"{v.get('color')}/{v.get('size')}: {v.get('stock')}"
        for v in variants
    )

    tags = ", ".join(str(t) for t in product.get("tags", []))
    lines = [
        f"ID: {product.get('id')}",
        f"Name: {name_en}" + (f" ({name_ar})" if name_ar else ""),
        f"Category: {product.get('categoryId')}",
        f"Brand: {product.get('brand')}",
        f"Price: {product.get('price')} SAR",
        f"Total Stock: {total_stock}",
    ]
    if variant_summary:
        lines.append(f"Variants Stock: {variant_summary}")
    lines.append(f"Description: {desc_en}")
    if tags:
        lines.append(f"Tags: {tags}")
    return "\n".join(lines)

