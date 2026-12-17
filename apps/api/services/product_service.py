import copy
from datetime import datetime, timezone
from pathlib import Path
import re
from typing import Any, Literal

from apps.api.schemas import (
    ProductCreateSchema,
    ProductUpdateSchema,
    ReviewCreateSchema,
)
from apps.api.services.json_store import read_json, update_json_atomic

SortOrder = Literal[
    "price_asc",
    "price_desc",
    "price-asc",
    "price-desc",
    "rating",
    "latest",
]

DEFAULT_FALLBACK_IMAGE = "products/Allen Solly - Women Textured Handheld Bag.png"

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PRODUCTS_DATA_PATH = DATA_DIR / "products.json"
CATEGORIES_DATA_PATH = DATA_DIR / "categories.json"
REVIEWS_DATA_PATH = DATA_DIR / "reviews.json"
STORE_CONFIG_DATA_PATH = DATA_DIR / "store_config.json"


def _clone(value: Any) -> Any:
    return copy.deepcopy(value)


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.strip().lower()).strip("-")
    return slug or "product"


def get_product_total_stock(product: dict[str, Any]) -> int:
    """Return total available stock across all variants of a product."""
    variants = product.get("variants")
    if isinstance(variants, list) and variants:
        return sum(max(0, int(v.get("stock", 0))) for v in variants)
    return max(0, int(product.get("stock", 0)))


def get_all_products(data_path: Path | None = None) -> list[dict[str, Any]]:
    """Return all products from the JSON data store."""
    records = read_json(data_path or PRODUCTS_DATA_PATH)
    if not isinstance(records, list):
        raise ValueError("Products data store must be a JSON array.")
    return [_clone(product) for product in records]


def get_product_by_id(
    product_id: str,
    data_path: Path | None = None,
) -> dict[str, Any] | None:
    """Return one product by exact ID (case-insensitive), or None."""
    normalized = product_id.strip().lower()
    if not normalized:
        return None

    for product in get_all_products(data_path):
        if str(product.get("id", "")).lower() == normalized:
            return product
    return None


def get_product_by_id_or_slug(
    product_id_or_slug: str,
    data_path: Path | None = None,
) -> dict[str, Any] | None:
    """Return one product matching either ID or slug (case-insensitive), or None."""
    normalized = product_id_or_slug.strip().lower()
    if not normalized:
        return None

    for product in get_all_products(data_path):
        if (
            str(product.get("id", "")).lower() == normalized
            or str(product.get("slug", "")).lower() == normalized
        ):
            return product
    return None


def _matches_variant_filters(
    product: dict[str, Any],
    color: str | None,
    size: str | None,
    in_stock: bool | None,
) -> bool:
    variants = product.get("variants", [])
    color_target = color.strip().lower() if color and color.strip() else None
    size_target = size.strip().lower() if size and size.strip() else None

    if color_target and size_target:
        return any(
            str(v.get("color", "")).lower() == color_target
            and str(v.get("size", "")).lower() == size_target
            and (not in_stock or int(v.get("stock", 0)) > 0)
            for v in variants
        )
    if color_target:
        return any(
            str(v.get("color", "")).lower() == color_target
            and (not in_stock or int(v.get("stock", 0)) > 0)
            for v in variants
        )
    if size_target:
        return any(
            str(v.get("size", "")).lower() == size_target
            and (not in_stock or int(v.get("stock", 0)) > 0)
            for v in variants
        )
    if in_stock is True:
        return get_product_total_stock(product) > 0
    return True


def _normalize_token(token: str) -> str:
    """Normalize simple English plural/possessive variations to a canonical stem."""
    t = token.strip().lower().replace("’", "'")
    if t.endswith("'s"):
        t = t[:-2]
    elif t.endswith("s'"):
        t = t[:-1]

    irregular = {
        "mens": "men",
        "womens": "women",
        "children": "kids",
        "child": "kids",
        "wears": "wear",
        "shoes": "shoe",
        "dresses": "dress",
        "watches": "watch",
        "accessories": "accessory",
        "clothes": "wear",
        "clothing": "wear",
        "apparel": "wear",
        "sneakers": "shoe",
        "sneaker": "shoe",
    }
    if t in irregular:
        return irregular[t]

    if len(t) > 4 and t.endswith("ies"):
        return t[:-3] + "y"
    if len(t) > 4 and t.endswith(("ches", "shes", "xes", "zes")):
        return t[:-2]
    if len(t) > 3 and t.endswith("s") and not t.endswith(("ss", "us", "is")):
        return t[:-1]
    return t


def _tokenize_normalized(text: str) -> list[str]:
    raw = re.findall(r"[a-z0-9\u0600-\u06ff]+(?:'[a-z]+)?", text.lower())
    return [_normalize_token(tok) for tok in raw if tok]


def _field_text_and_tokens(value: Any) -> tuple[str, set[str]]:
    if isinstance(value, dict):
        combined = f"{value.get('en', '')} {value.get('ar', '')}".strip().lower()
    elif isinstance(value, list):
        combined = " ".join(str(item) for item in value).lower()
    else:
        combined = str(value or "").lower()
    return combined, set(_tokenize_normalized(combined))


def _score_product_match(
    product: dict[str, Any],
    query_phrase: str,
    query_tokens: list[str],
    category_names_by_slug: dict[str, str],
) -> tuple[int, bool]:
    """Compute relevance score and whether product matched outside additionalInfo only.

    Priority order:
    1. Exact / full product-name matches
    2. Category & subcategory matches
    3. Brand & tag matches
    4. Description matches
    5. Additional specifications (additionalInfo) only as last-resort fallback
    """
    name_text, name_tokens = _field_text_and_tokens(product.get("name", {}))
    slug_text, slug_tokens = _field_text_and_tokens(product.get("slug", ""))
    cat_slug = str(product.get("categoryId", "")).lower()
    cat_display = category_names_by_slug.get(cat_slug, cat_slug)
    _, cat_tokens = _field_text_and_tokens(
        f"{cat_slug} {cat_display} {product.get('subcategorySlug') or ''}"
    )
    _, brand_tokens = _field_text_and_tokens(product.get("brand", ""))
    _, tag_tokens = _field_text_and_tokens(product.get("tags", []))
    _, desc_tokens = _field_text_and_tokens(product.get("description", {}))
    _, info_tokens = _field_text_and_tokens(product.get("additionalInfo", {}))

    # Map apparel/wear category tokens cleanly
    if "winter" in cat_slug:
        cat_tokens.add("wear")
        cat_tokens.add("winter")

    all_tokens = (
        name_tokens
        | slug_tokens
        | cat_tokens
        | brand_tokens
        | tag_tokens
        | desc_tokens
        | info_tokens
    )

    if not all(tok in all_tokens for tok in query_tokens):
        return 0, False

    score = 0
    norm_phrase = " ".join(query_tokens)
    if norm_phrase and (
        query_phrase in name_text or norm_phrase in " ".join(_tokenize_normalized(name_text))
    ):
        score += 200

    if all(tok in name_tokens or tok in slug_tokens for tok in query_tokens):
        score += 120

    core_tokens = (
        name_tokens | slug_tokens | cat_tokens | brand_tokens | tag_tokens | desc_tokens
    )
    has_non_info_match = all(tok in core_tokens for tok in query_tokens)

    for tok in query_tokens:
        if tok in name_tokens or tok in slug_tokens:
            score += 50
        elif tok in cat_tokens:
            score += 35
        elif tok in brand_tokens or tok in tag_tokens:
            score += 25
        elif tok in desc_tokens:
            score += 8
        elif tok in info_tokens:
            score += 2

    return score, has_non_info_match


def query_products(
    query: str | None = None,
    category: str | None = None,
    subcategory: str | None = None,
    brand: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    color: str | None = None,
    size: str | None = None,
    in_stock: bool | None = None,
    is_featured: bool | None = None,
    is_deal: bool | None = None,
    sort_by: SortOrder | None = None,
    limit: int | None = None,
    offset: int = 0,
    data_path: Path | None = None,
    categories_path: Path | None = None,
) -> tuple[list[dict[str, Any]], int]:
    """Filter, score, sort, and paginate products deterministically.

    Returns (paged_items, total_matching_count).
    """
    if min_price is not None and min_price < 0:
        raise ValueError("min_price cannot be negative.")
    if max_price is not None and max_price < 0:
        raise ValueError("max_price cannot be negative.")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise ValueError("min_price cannot be greater than max_price.")
    if offset < 0:
        raise ValueError("offset cannot be negative.")
    if limit is not None and limit < 1:
        raise ValueError("limit must be at least 1.")

    normalized_sort: str | None = None
    if sort_by is not None:
        normalized_sort = sort_by.strip().lower().replace("-", "_")
        if normalized_sort not in ("price_asc", "price_desc", "rating", "latest"):
            raise ValueError(
                "sort_by must be one of: price_asc, price_desc, rating, latest."
            )

    query_phrase = query.strip().lower() if query and query.strip() else ""
    query_tokens = _tokenize_normalized(query_phrase) if query_phrase else []
    category_filter = (
        category.strip().lower()
        if category and category.strip() and category.strip().lower() != "all"
        else None
    )
    subcategory_filter = (
        subcategory.strip().lower() if subcategory and subcategory.strip() else None
    )
    brand_filter = brand.strip().lower() if brand and brand.strip() else None

    category_names_by_slug: dict[str, str] = {}
    try:
        for cat in get_all_categories(categories_path):
            slug = str(cat.get("slug", "")).lower()
            name_en = str((cat.get("name") or {}).get("en", ""))
            category_names_by_slug[slug] = name_en
    except Exception:
        pass

    scored_matches: list[tuple[dict[str, Any], int, bool]] = []

    for product in get_all_products(data_path):
        if category_filter is not None:
            if str(product.get("categoryId", "")).lower() != category_filter:
                continue

        if subcategory_filter is not None:
            if str(product.get("subcategorySlug", "") or "").lower() != subcategory_filter:
                continue

        if brand_filter is not None:
            if str(product.get("brand", "")).lower() != brand_filter:
                continue

        price = product.get("price", 0)
        if min_price is not None and price < min_price:
            continue
        if max_price is not None and price > max_price:
            continue

        if is_featured is True and not product.get("isFeatured"):
            continue
        if is_deal is True and not product.get("isDeal"):
            continue

        if not _matches_variant_filters(product, color, size, in_stock):
            continue

        if query_tokens:
            score, has_core_match = _score_product_match(
                product, query_phrase, query_tokens, category_names_by_slug
            )
            if score <= 0:
                continue
            scored_matches.append((product, score, has_core_match))
        else:
            scored_matches.append((product, 0, True))

    # Do not let incidental additionalInfo-only matches pollute results when
    # genuine name/category/brand/tag/description matches exist.
    if query_tokens and any(has_core for _, _, has_core in scored_matches):
        scored_matches = [entry for entry in scored_matches if entry[2]]

    if normalized_sort == "price_asc":
        scored_matches.sort(
            key=lambda entry: (entry[0]["price"], -entry[1], str(entry[0]["id"]))
        )
    elif normalized_sort == "price_desc":
        scored_matches.sort(
            key=lambda entry: (-entry[0]["price"], -entry[1], str(entry[0]["id"]))
        )
    elif normalized_sort == "rating":
        scored_matches.sort(
            key=lambda entry: (
                -float(entry[0].get("rating", 0)),
                -entry[1],
                str(entry[0]["id"]),
            )
        )
    elif normalized_sort == "latest":
        if query_tokens:
            scored_matches.sort(
                key=lambda entry: (
                    entry[1],
                    str(entry[0].get("createdAt", "")),
                    str(entry[0]["id"]),
                ),
                reverse=True,
            )
        else:
            scored_matches.sort(
                key=lambda entry: (str(entry[0].get("createdAt", "")), str(entry[0]["id"])),
                reverse=True,
            )
    elif query_tokens:
        scored_matches.sort(
            key=lambda entry: (
                -entry[1],
                0 if get_product_total_stock(entry[0]) > 0 else 1,
                str(entry[0]["id"]),
            )
        )

    matches = [entry[0] for entry in scored_matches]
    total = len(matches)
    if offset > 0:
        matches = matches[offset:]
    if limit is not None:
        matches = matches[:limit]

    return matches, total


def search_products(
    query: str | None = None,
    category: str | None = None,
    subcategory: str | None = None,
    brand: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    color: str | None = None,
    size: str | None = None,
    in_stock: bool | None = None,
    is_featured: bool | None = None,
    is_deal: bool | None = None,
    sort_by: SortOrder | None = None,
    limit: int | None = None,
    offset: int = 0,
    data_path: Path | None = None,
    categories_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Search, filter, sort, and limit products using deterministic rules."""
    items, _ = query_products(
        query=query,
        category=category,
        subcategory=subcategory,
        brand=brand,
        min_price=min_price,
        max_price=max_price,
        color=color,
        size=size,
        in_stock=in_stock,
        is_featured=is_featured,
        is_deal=is_deal,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
        data_path=data_path,
        categories_path=categories_path,
    )
    return items


def get_all_categories(
    data_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Return all storefront categories."""
    records = read_json(data_path or CATEGORIES_DATA_PATH)
    if not isinstance(records, list):
        raise ValueError("Categories data store must be a JSON array.")
    return [_clone(cat) for cat in records]


def _resolve_category_slug(
    category_id: str,
    categories_path: Path | None = None,
) -> str:
    target = category_id.strip().lower()
    categories = get_all_categories(categories_path)
    for cat in categories:
        if (
            str(cat.get("slug", "")).lower() == target
            or str(cat.get("id", "")).lower() == target
        ):
            return str(cat["slug"])
    raise ValueError(f"Unknown category '{category_id}'.")


def _next_product_id(existing: list[dict[str, Any]]) -> str:
    max_num = 0
    for item in existing:
        match = re.fullmatch(r"prod-(\d+)", str(item.get("id", "")).strip())
        if match:
            max_num = max(max_num, int(match.group(1)))
    return f"prod-{max_num + 1:02d}"


def _unique_slug(base_slug: str, existing: list[dict[str, Any]]) -> str:
    existing_slugs = {str(item.get("slug", "")).lower() for item in existing}
    if base_slug not in existing_slugs:
        return base_slug
    suffix = 2
    while f"{base_slug}-{suffix}" in existing_slugs:
        suffix += 1
    return f"{base_slug}-{suffix}"


def create_product(
    payload: ProductCreateSchema,
    data_path: Path | None = None,
    categories_path: Path | None = None,
) -> dict[str, Any]:
    """Create and persist a new product record atomically."""
    category_slug = _resolve_category_slug(payload.categoryId, categories_path)

    def _updater(current: Any) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        if not isinstance(current, list):
            raise ValueError("Products data store must be a JSON array.")

        new_id = _next_product_id(current)
        slug = _unique_slug(_slugify(payload.name.en), current)
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

        variants: list[dict[str, Any]] = []
        for idx, variant in enumerate(payload.variants, start=1):
            variant_dict = variant.model_dump()
            if not variant_dict.get("id"):
                variant_dict["id"] = f"v-{new_id}-{idx}"
            variants.append(variant_dict)

        images = [img.strip() for img in payload.images if img.strip()]
        if not images:
            images = [DEFAULT_FALLBACK_IMAGE]

        additional_info = (
            payload.additionalInfo.model_dump()
            if payload.additionalInfo is not None
            else payload.description.model_dump()
        )

        record: dict[str, Any] = {
            "id": new_id,
            "slug": slug,
            "brand": payload.brand.strip(),
            "name": payload.name.model_dump(),
            "description": payload.description.model_dump(),
            "additionalInfo": additional_info,
            "categoryId": category_slug,
            "price": payload.price,
            "images": images,
            "tags": [t.strip() for t in payload.tags if t.strip()],
            "rating": 5.0,
            "reviewCount": 0,
            "isFeatured": payload.isFeatured,
            "isDeal": payload.isDeal,
            "variants": variants,
            "createdAt": now_iso,
        }
        if payload.subcategorySlug:
            record["subcategorySlug"] = payload.subcategorySlug
        if payload.originalPrice is not None:
            record["originalPrice"] = payload.originalPrice
        if payload.dealEndsAt:
            record["dealEndsAt"] = payload.dealEndsAt

        next_records = [*current, record]
        return next_records, _clone(record)

    return update_json_atomic(data_path or PRODUCTS_DATA_PATH, _updater)


def update_product(
    product_id: str,
    payload: ProductUpdateSchema,
    data_path: Path | None = None,
    categories_path: Path | None = None,
) -> dict[str, Any] | None:
    """Update product fields or variant stock counts atomically."""
    normalized_id = product_id.strip().lower()
    if not normalized_id:
        return None

    resolved_category: str | None = None
    if payload.categoryId is not None:
        resolved_category = _resolve_category_slug(payload.categoryId, categories_path)

    def _updater(current: Any) -> tuple[list[dict[str, Any]], dict[str, Any] | None]:
        if not isinstance(current, list):
            raise ValueError("Products data store must be a JSON array.")

        target_index: int | None = None
        for idx, item in enumerate(current):
            if str(item.get("id", "")).lower() == normalized_id:
                target_index = idx
                break

        if target_index is None:
            return current, None

        updated = _clone(current[target_index])

        if payload.brand is not None:
            updated["brand"] = payload.brand.strip()
        if payload.name is not None:
            updated["name"] = payload.name.model_dump()
        if payload.description is not None:
            updated["description"] = payload.description.model_dump()
        if payload.additionalInfo is not None:
            updated["additionalInfo"] = payload.additionalInfo.model_dump()
        if resolved_category is not None:
            updated["categoryId"] = resolved_category
        if payload.subcategorySlug is not None:
            updated["subcategorySlug"] = payload.subcategorySlug
        if payload.price is not None:
            updated["price"] = payload.price
        if payload.originalPrice is not None:
            updated["originalPrice"] = payload.originalPrice
        if payload.images is not None:
            cleaned_images = [img.strip() for img in payload.images if img.strip()]
            if not cleaned_images:
                raise ValueError("Product must retain at least one image.")
            updated["images"] = cleaned_images
        if payload.tags is not None:
            updated["tags"] = [t.strip() for t in payload.tags if t.strip()]
        if payload.isFeatured is not None:
            updated["isFeatured"] = payload.isFeatured
        if payload.isDeal is not None:
            updated["isDeal"] = payload.isDeal
        if payload.dealEndsAt is not None:
            updated["dealEndsAt"] = payload.dealEndsAt
        if payload.variants is not None:
            next_variants: list[dict[str, Any]] = []
            for idx, variant in enumerate(payload.variants, start=1):
                v_dict = variant.model_dump()
                if not v_dict.get("id"):
                    v_dict["id"] = f"v-{updated['id']}-{idx}"
                next_variants.append(v_dict)
            updated["variants"] = next_variants

        if payload.variantStock is not None:
            variants_by_id = {
                str(v.get("id", "")): v for v in updated.get("variants", [])
            }
            for variant_id, next_stock in payload.variantStock.items():
                if variant_id not in variants_by_id:
                    raise ValueError(f"Variant '{variant_id}' not found on product.")
                variants_by_id[variant_id]["stock"] = int(next_stock)

        next_records = list(current)
        next_records[target_index] = updated
        return next_records, _clone(updated)

    return update_json_atomic(data_path or PRODUCTS_DATA_PATH, _updater)


def delete_product(
    product_id: str,
    data_path: Path | None = None,
) -> bool:
    """Delete a product record by ID atomically."""
    normalized_id = product_id.strip().lower()
    if not normalized_id:
        return False

    def _updater(current: Any) -> tuple[list[dict[str, Any]], bool]:
        if not isinstance(current, list):
            raise ValueError("Products data store must be a JSON array.")
        filtered = [
            item
            for item in current
            if str(item.get("id", "")).lower() != normalized_id
        ]
        if len(filtered) == len(current):
            return current, False
        return filtered, True

    return update_json_atomic(data_path or PRODUCTS_DATA_PATH, _updater)


def list_reviews(
    product_id: str,
    reviews_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Return reviews for a given product ID ordered newest first."""
    records = read_json(reviews_path or REVIEWS_DATA_PATH)
    if not isinstance(records, list):
        raise ValueError("Reviews data store must be a JSON array.")

    target = product_id.strip().lower()
    matching = [
        _clone(review)
        for review in records
        if str(review.get("productId", "")).lower() == target
    ]
    matching.sort(key=lambda r: str(r.get("createdAt", "")), reverse=True)
    return matching


def add_review(
    product_id: str,
    payload: ReviewCreateSchema,
    reviews_path: Path | None = None,
    products_path: Path | None = None,
) -> dict[str, Any]:
    """Append a product review and increment the product's reviewCount."""
    resolved_reviews_path = reviews_path or REVIEWS_DATA_PATH
    resolved_products_path = products_path or PRODUCTS_DATA_PATH
    product = get_product_by_id(product_id, resolved_products_path)
    if product is None:
        raise LookupError("Product not found.")

    canonical_id = str(product["id"])
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    def _review_updater(current: Any) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        if not isinstance(current, list):
            raise ValueError("Reviews data store must be a JSON array.")

        max_num = 0
        for item in current:
            match = re.fullmatch(r"rev-(\d+)", str(item.get("id", "")).strip())
            if match:
                max_num = max(max_num, int(match.group(1)))
        new_id = f"rev-{max_num + 1:02d}"

        entry: dict[str, Any] = {
            "id": new_id,
            "productId": canonical_id,
            "authorName": payload.authorName.strip(),
            "authorEmail": payload.authorEmail.strip(),
            "rating": payload.rating,
            "title": payload.title.strip(),
            "comment": payload.comment.strip(),
            "createdAt": now_iso,
        }
        if payload.userId:
            entry["userId"] = payload.userId
        if payload.authorNameLocalized:
            entry["authorNameLocalized"] = payload.authorNameLocalized.model_dump()
        if payload.avatar:
            entry["avatar"] = payload.avatar
        if payload.titleLocalized:
            entry["titleLocalized"] = payload.titleLocalized.model_dump()
        if payload.commentLocalized:
            entry["commentLocalized"] = payload.commentLocalized.model_dump()

        return [entry, *current], _clone(entry)

    created = update_json_atomic(resolved_reviews_path, _review_updater)

    def _product_updater(current: Any) -> tuple[list[dict[str, Any]], None]:
        if not isinstance(current, list):
            return current, None
        next_records = list(current)
        for idx, item in enumerate(next_records):
            if str(item.get("id", "")) == canonical_id:
                updated = _clone(item)
                updated["reviewCount"] = int(updated.get("reviewCount", 0)) + 1
                next_records[idx] = updated
                break
        return next_records, None

    update_json_atomic(resolved_products_path, _product_updater)
    return created


def get_store_config(data_path: Path | None = None) -> dict[str, Any]:
    """Return global storefront configuration."""
    data = read_json(data_path or STORE_CONFIG_DATA_PATH)
    if not isinstance(data, dict):
        raise ValueError("Store configuration must be a JSON object.")
    return _clone(data)
