from dataclasses import dataclass
from pathlib import Path
import re
from typing import Any, Literal

from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    get_all_categories,
)

CATEGORY_ALIASES: dict[str, str] = {
    "electronics-gadgets": "electronics-gadgets",
    "electronics & gadgets": "electronics-gadgets",
    "electronics and gadgets": "electronics-gadgets",
    "electronic gadgets": "electronics-gadgets",
    "electronics": "electronics-gadgets",
    "electronic": "electronics-gadgets",
    "gadgets": "electronics-gadgets",
    "gadget": "electronics-gadgets",
    "home-appliances": "home-appliances",
    "home appliances": "home-appliances",
    "home appliance": "home-appliances",
    "appliances": "home-appliances",
    "appliance": "home-appliances",
    "winter-wear": "winter-wear",
    "winter wears": "winter-wear",
    "winter wear": "winter-wear",
    "winter clothes": "winter-wear",
    "winter clothing": "winter-wear",
    "winter apparel": "winter-wear",
    "winter": "winter-wear",
    "women": "women",
    "womens": "women",
    "women's": "women",
    "men": "men",
    "mens": "men",
    "men's": "men",
    "kids": "kids",
    "kid": "kids",
    "children": "kids",
    "bags": "bags",
    "bag": "bags",
    "handbag": "bags",
    "handbags": "bags",
    "belts": "belts",
    "belt": "belts",
    "wallets": "wallets",
    "wallet": "wallets",
    "watches": "watches",
    "watch": "watches",
    "accessories": "accessories",
    "accessory": "accessories",
}

AUDIENCE_CATEGORIES = {"men", "women", "kids"}

CROSS_CATEGORY_PRODUCT_HINTS = {
    "shoe",
    "shoes",
    "running",
    "sandal",
    "sandals",
    "sneaker",
    "sneakers",
    "footwear",
    "loafer",
    "loafers",
    "bag",
    "bags",
    "handbag",
    "handbags",
    "purse",
    "purses",
    "wallet",
    "wallets",
    "watch",
    "watches",
    "wristwatch",
    "belt",
    "belts",
    "jacket",
    "jackets",
    "coat",
    "coats",
    "blazer",
    "blazers",
    "trench",
    "winter",
    "headphone",
    "headphones",
    "keyboard",
    "keyboards",
    "laptop",
    "macbook",
    "console",
    "controller",
    "gaming",
    "smartwatch",
    "espresso",
    "purifier",
    "fryer",
    "vacuum",
    "dryer",
}

FILLER_WORDS = {
    "find",
    "show",
    "give",
    "list",
    "search",
    "tell",
    "check",
    "get",
    "suggest",
    "recommend",
    "me",
    "us",
    "please",
    "can",
    "you",
    "could",
    "would",
    "do",
    "have",
    "any",
    "some",
    "is",
    "are",
    "there",
    "a",
    "an",
    "the",
    "for",
    "of",
    "about",
    "with",
    "in",
    "on",
    "to",
    "that",
    "which",
    "what",
    "i",
    "need",
    "want",
    "looking",
    "buy",
    "product",
    "products",
    "item",
    "items",
    "one",
    "ones",
    "option",
    "options",
    "category",
    "platform",
    "store",
    "shop",
    "website",
    "site",
    "catalog",
    "here",
    "now",
    "currently",
    "available",
    "stock",
    "ready",
    "cheapest",
    "lowest",
    "price",
    "expensive",
    "highest",
    "priciest",
    "best",
    "rated",
    "top",
    "sar",
    "bdt",
    "taka",
    "tk",
    "riyal",
    "riyals",
    "hi",
    "hello",
    "hey",
}


@dataclass(frozen=True)
class ParsedQueryPlan:
    """Structured tool-selection and search-constraint plan derived from user text."""

    tool_name: Literal["search_products", "get_product_details"]
    tool_args: dict[str, Any]


def _extract_category_slug(
    question_lower: str,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> tuple[str | None, str | None]:
    """Return (canonical_category_slug, matched_phrase) if a category is mentioned."""
    try:
        categories = get_all_categories(categories_path)
        valid_slugs = {str(c.get("slug", "")).lower() for c in categories}
    except Exception:
        valid_slugs = set(CATEGORY_ALIASES.values())

    normalized_text = question_lower.replace("’", "'")
    words_in_query = set(re.findall(r"[a-z0-9-]+", normalized_text))

    for phrase in sorted(CATEGORY_ALIASES.keys(), key=len, reverse=True):
        slug = CATEGORY_ALIASES[phrase]
        if slug not in valid_slugs:
            continue
        pattern = rf"(?<![a-z0-9]){re.escape(phrase)}(?![a-z0-9])"
        if re.search(pattern, normalized_text):
            # When an audience modifier ("men", "women", "kids") appears alongside a
            # specific cross-category product noun (e.g. "Men Running Shoes"), keep it
            # as a search keyword instead of restricting categoryId.
            if slug in AUDIENCE_CATEGORIES and (
                words_in_query & CROSS_CATEGORY_PRODUCT_HINTS
            ):
                continue
            return slug, phrase

    return None, None


def _extract_detail_target(question: str) -> str | None:
    """Detect whether the user is asking for details/stock/price of a named product."""
    cleaned = question.strip().rstrip("?!. ")
    patterns = [
        r"(?:what\s+is|what's|check|show|get|tell\s+me)\s+(?:the\s+)?(?:current\s+)?(?:stock|quantity|availability|price|details|info|information)\s+(?:of|for|about)\s+(.+)$",
        r"(?:how\s+many|current\s+stock\s+of|stock\s+of|details\s+(?:of|for|about)|tell\s+me\s+about)\s+(.+)$",
    ]
    for pattern in patterns:
        match = re.search(pattern, cleaned, flags=re.IGNORECASE)
        if not match:
            continue
        candidate = match.group(1).strip()
        candidate = re.sub(
            r"\s+(?:are|is)\s+(?:in\s+stock|available|left).*$",
            "",
            candidate,
            flags=re.IGNORECASE,
        ).strip(" \"'?.!")
        if candidate and candidate.lower() not in FILLER_WORDS:
            return candidate
    return None


def parse_customer_query(
    question: str,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> ParsedQueryPlan:
    """Interpret a customer question into a controlled tool choice and filters."""
    text = question.strip()
    lower = text.lower().replace("’", "'")

    # 1. Explicit product ID lookup
    id_match = re.search(r"\b(prod-\d+)\b", lower)
    if id_match:
        return ParsedQueryPlan(
            tool_name="get_product_details",
            tool_args={"product_id_or_slug": id_match.group(1)},
        )

    # 2. Specific named product detail/stock/price query
    detail_target = _extract_detail_target(text)
    if detail_target:
        cat_match, _ = _extract_category_slug(detail_target.lower(), categories_path)
        if not cat_match or len(detail_target.split()) > 2:
            return ParsedQueryPlan(
                tool_name="get_product_details",
                tool_args={"product_name": detail_target},
            )

    # 3. Structured search_products filter extraction
    working = lower

    max_price: float | None = None
    max_pattern = (
        r"(?:under|below|less\s+than|maximum|max|within|up\s+to)"
        r"\s*(?:sar|bdt|tk\.?|taka|৳|ر\.س)?\s*(\d[\d,]*(?:\.\d+)?)"
        r"(?:\s*(?:sar|bdt|tk\.?|taka|riyal|riyals))?"
    )
    max_match = re.search(max_pattern, working)
    if max_match:
        max_price = float(max_match.group(1).replace(",", ""))
        working = working[: max_match.start()] + " " + working[max_match.end() :]

    min_price: float | None = None
    min_pattern = (
        r"(?:above|over|more\s+than|minimum|min|at\s+least|from)"
        r"\s*(?:sar|bdt|tk\.?|taka|৳|ر\.س)?\s*(\d[\d,]*(?:\.\d+)?)"
        r"(?:\s*(?:sar|bdt|tk\.?|taka|riyal|riyals))?"
    )
    min_match = re.search(min_pattern, working)
    if min_match:
        min_price = float(min_match.group(1).replace(",", ""))
        working = working[: min_match.start()] + " " + working[min_match.end() :]

    in_stock: bool | None = None
    if any(
        kw in lower
        for kw in ("available", "in stock", "in-stock", "ready to buy", "stock")
    ):
        in_stock = True

    sort_by: Literal["price_asc", "price_desc", "rating", "latest"] | None = None
    limit = 6
    if any(
        kw in lower
        for kw in ("cheapest", "lowest price", "least expensive", "most affordable")
    ):
        sort_by = "price_asc"
        limit = 3
    elif any(kw in lower for kw in ("most expensive", "highest price", "priciest")):
        sort_by = "price_desc"
        limit = 3
    elif any(kw in lower for kw in ("best rated", "top rated", "highest rated")):
        sort_by = "rating"
        limit = 3

    category, matched_cat_phrase = _extract_category_slug(lower, categories_path)
    if matched_cat_phrase:
        working = re.sub(
            rf"(?<![a-z0-9]){re.escape(matched_cat_phrase)}(?![a-z0-9])",
            " ",
            working,
        )

    working = re.sub(r"'s\b", "", working)
    raw_tokens = re.findall(r"[a-z0-9-]+", working)
    residual_tokens = [
        tok for tok in raw_tokens if tok not in FILLER_WORDS and not tok.isdigit()
    ]
    residual_query = " ".join(residual_tokens).strip() or None

    return ParsedQueryPlan(
        tool_name="search_products",
        tool_args={
            "query": residual_query,
            "category": category,
            "min_price": min_price,
            "max_price": max_price,
            "in_stock": in_stock,
            "sort_by": sort_by,
            "limit": limit,
        },
    )

