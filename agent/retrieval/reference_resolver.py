from dataclasses import dataclass
from pathlib import Path
import re
from typing import Any

from agent.conversation_context import ConversationContext
from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    PRODUCTS_DATA_PATH,
    get_product_by_id,
    get_product_total_stock,
    search_products as backend_search_products,
)

ORDINAL_WORDS: dict[str, int] = {
    "first": 0,
    "1st": 0,
    "second": 1,
    "2nd": 1,
    "third": 2,
    "3rd": 2,
    "fourth": 3,
    "4th": 3,
    "fifth": 4,
    "5th": 4,
    "sixth": 5,
    "6th": 5,
    "last": -1,
}

QUANTITY_WORDS: dict[str, int] = {
    "zero": 0,
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
}

ACTION_STOP_WORDS = {
    "add",
    "put",
    "place",
    "buy",
    "take",
    "please",
    "can",
    "you",
    "could",
    "would",
    "i",
    "want",
    "need",
    "to",
    "into",
    "in",
    "onto",
    "on",
    "my",
    "the",
    "a",
    "an",
    "for",
    "me",
    "of",
    "cart",
    "bag",
    "basket",
    "shopping",
    "that",
    "this",
    "these",
    "those",
    "it",
    "one",
    "item",
    "product",
    "option",
    "number",
    "unit",
    "units",
    "piece",
    "pieces",
    "pcs",
    "qty",
    "quantity",
    "size",
    "color",
}


@dataclass(frozen=True)
class CartIntentParse:
    """Structured parse of an add-to-cart follow-up message."""

    reference_text: str
    quantity: int
    invalid_quantity_message: str | None = None
    product_id: str | None = None
    position_index: int | None = None
    product_name_query: str | None = None
    is_anaphoric: bool = False
    is_variant_followup: bool = False


@dataclass(frozen=True)
class ResolvedCartTarget:
    """Outcome of resolving product reference, variant, and stock eligibility."""

    resolved: bool
    product: dict[str, Any] | None = None
    variant: dict[str, Any] | None = None
    quantity: int = 1
    resolution_label: str = ""
    clarification_message: str | None = None
    awaiting_variant_product_id: str | None = None


def _matches_variant_followup(text: str, product: dict[str, Any]) -> bool:
    """Return True when a short follow-up names a color/size of the pending product."""
    cleaned = text.strip().lower()
    if len(cleaned.split()) > 6:
        return False
    tokens = set(re.findall(r"[a-z0-9-]+", cleaned))
    for variant in product.get("variants") or []:
        vid = str(variant.get("id", "")).lower()
        color = str(variant.get("color", "")).lower()
        size = str(variant.get("size", "")).lower()
        color_en = str(((variant.get("colorName") or {}).get("en") or "")).lower()
        if vid and vid in cleaned:
            return True
        if (color and color in tokens) or (color_en and color_en in tokens):
            return True
        if size and size != "regular" and size in tokens:
            return True
    return False


def _looks_like_add_to_cart_request(
    text: str,
    context: ConversationContext | None,
    products_path: Path = PRODUCTS_DATA_PATH,
) -> tuple[bool, bool]:
    """Return (is_add_to_cart, is_variant_followup)."""
    lower = text.strip().lower().replace("’", "'")

    # Follow-up answer choosing a variant for an already selected product
    if context and context.last_selected_product_id:
        pending = get_product_by_id(
            context.last_selected_product_id, data_path=products_path
        )
        if pending is not None and _matches_variant_followup(lower, pending):
            has_cart_verb = bool(re.search(r"\b(?:add|put|place|take|buy)\b", lower))
            has_search_verb = bool(
                re.search(r"\b(?:find|search|show|list|compare|what|how\s+many)\b", lower)
            )
            if has_cart_verb or not has_search_verb:
                return True, True

    # Explicit "add/put/place ... in/to/into ... cart/bag/basket"
    if re.search(
        r"\b(?:add|put|place)\b.*\b(?:to|in|into)\s+(?:my\s+|the\s+)?(?:cart|bag|basket)\b",
        lower,
    ):
        return True, False

    # Direct imperative follow-ups without repeating "to cart", e.g. "Add the second one."
    if re.match(
        r"^(?:please\s+|can\s+you\s+|could\s+you\s+)?"
        r"(?:add|put)\s+(?:(?:the|this|that|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+)?(?:of\s+)?(?:the\s+)?"
        r"(?:(?:first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|last)\b|"
        r"(?:option|item|number)\s*#?\d+\b|#\d+\b|prod-\d+\b|"
        r"(?:one|ones|product|item)\b|it\b)",
        lower,
    ):
        return True, False

    # "Buy the first one" / "Take option 2" when search results already exist
    if context and context.last_search_results and re.match(
        r"^(?:please\s+)?(?:buy|take)\s+(?:the\s+)?(?:first|1st|second|2nd|third|3rd|last|option\s*\d+|item\s*\d+|one|it|that)\b",
        lower,
    ):
        return True, False

    return False, False


def _extract_quantity(lower: str) -> tuple[int, str | None, str]:
    """Extract requested quantity while ignoring option numbers, ordinals, and product IDs."""
    # Remove identifiers and option selectors before scanning quantities so
    # "prod-21", "option 2", and "2nd" are never misread as quantities.
    scrubbed = re.sub(r"\bprod-\d+\b", " ", lower)
    scrubbed = re.sub(r"\b(?:option|item|number|choice)\s*#?\d+\b", " ", scrubbed)
    scrubbed = re.sub(r"#\d+\b", " ", scrubbed)
    scrubbed = re.sub(r"\b\d+(?:st|nd|rd|th)\b", " ", scrubbed)

    # Numeric quantity followed by "of" / units / standalone after add/put/qty
    num_match = re.search(
        r"(?:\b(?:add|put|place|buy|take|qty|quantity)\s+|(?:\b))(\d+)\s*"
        r"(?=(?:of\b|units?\b|pieces?\b|pcs\b|items?\b|x\b|of\s+the\b))",
        scrubbed,
    )
    if not num_match:
        num_match = re.search(r"^\s*(?:please\s+)?(?:add|put|buy|take)\s+(\d+)\b", scrubbed)

    if num_match:
        qty = int(num_match.group(1))
        if qty < 1:
            return 0, "Please specify a quantity of at least 1.", scrubbed
        cleaned = scrubbed[: num_match.start(1)] + " " + scrubbed[num_match.end(1) :]
        return qty, None, cleaned

    # Negative number guard
    neg_match = re.search(r"(?:^|\s)(-\d+)\b", scrubbed)
    if neg_match:
        return 0, "Quantity must be a positive number (at least 1).", scrubbed

    # Word quantity like "two of the first one" or "add zero of..."
    word_pattern = "|".join(QUANTITY_WORDS.keys())
    word_match = re.search(
        rf"\b({word_pattern})\s+(?:units?\s+|pieces?\s+|items?\s+)?of\b",
        scrubbed,
    )
    if not word_match:
        # Handle "add two <product>" while avoiding "the first one"
        word_match = re.search(
            rf"(?:add|put|buy|take)\s+(?!first\b|second\b|third\b|fourth\b|fifth\b|last\b)"
            rf"({word_pattern})\b(?!\s+to\b|\s+in\b|\s+into\b)",
            scrubbed,
        )

    if word_match:
        word = word_match.group(1)
        qty = QUANTITY_WORDS[word]
        if qty < 1:
            return 0, "Please specify a quantity of at least 1.", scrubbed
        cleaned = scrubbed[: word_match.start(1)] + " " + scrubbed[word_match.end(1) :]
        return qty, None, cleaned

    return 1, None, scrubbed


def _extract_position_index(lower: str) -> tuple[int | None, str]:
    """Extract 0-based ordinal index or -1 for 'last'."""
    for word, idx in ORDINAL_WORDS.items():
        if re.search(rf"\b{re.escape(word)}\b", lower):
            return idx, word

    opt_match = re.search(
        r"\b(?:option|item|number|choice)\s*#?(\d+)\b|#(\d+)\b",
        lower,
    )
    if opt_match:
        raw_num = int(opt_match.group(1) or opt_match.group(2))
        if raw_num >= 1:
            return raw_num - 1, opt_match.group(0)
        return -99, opt_match.group(0)

    return None, ""


def _strip_variant_tokens(text: str, product: dict[str, Any] | None = None) -> list[str]:
    """Return meaningful product-name search tokens excluding cart framing words."""
    scrubbed = re.sub(r"\bprod-\d+\b", " ", text)
    scrubbed = re.sub(r"\b(?:option|item|number|choice)\s*#?\d+\b", " ", scrubbed)
    scrubbed = re.sub(
        r"\b(?:first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|last)\b",
        " ",
        scrubbed,
    )
    for word in QUANTITY_WORDS:
        scrubbed = re.sub(rf"\b{word}\b", " ", scrubbed)

    variant_words: set[str] = set()
    if product:
        for variant in product.get("variants") or []:
            variant_words.add(str(variant.get("color", "")).lower())
            variant_words.add(str(variant.get("size", "")).lower())

    tokens = re.findall(r"[a-z0-9-]+", scrubbed)
    return [
        tok
        for tok in tokens
        if tok not in ACTION_STOP_WORDS
        and tok not in variant_words
        and not tok.isdigit()
    ]


def parse_cart_action_request(
    question: str,
    context: ConversationContext | None = None,
    products_path: Path = PRODUCTS_DATA_PATH,
) -> CartIntentParse | None:
    """Detect and parse a conversational add-to-cart request if present."""
    text = question.strip()
    if not text:
        return None

    is_cart_action, is_variant_followup = _looks_like_add_to_cart_request(
        text, context, products_path=products_path
    )
    if not is_cart_action:
        return None

    lower = text.lower().replace("’", "'")
    quantity, invalid_qty_msg, _ = _extract_quantity(lower)

    id_match = re.search(r"\b(prod-\d+)\b", lower)
    product_id = id_match.group(1) if id_match else None

    position_index, pos_label = _extract_position_index(lower)

    residual_tokens = _strip_variant_tokens(lower)
    # Also remove common colors/sizes if the text explicitly includes them with a product
    product_name_query = " ".join(residual_tokens).strip() or None

    anaphoric = bool(
        re.search(r"\b(?:it|this|that|that\s+one|this\s+one|first\s+one|second\s+one)\b", lower)
    )

    reference_label = product_id or pos_label or product_name_query or text
    return CartIntentParse(
        reference_text=reference_label,
        quantity=quantity if invalid_qty_msg is None else 1,
        invalid_quantity_message=invalid_qty_msg,
        product_id=product_id,
        position_index=position_index,
        product_name_query=product_name_query,
        is_anaphoric=anaphoric,
        is_variant_followup=is_variant_followup,
    )


def _format_variant_label(variant: dict[str, Any]) -> str:
    color = str(variant.get("colorName", {}).get("en") or variant.get("color") or "")
    size = str(variant.get("size") or "")
    stock = max(0, int(variant.get("stock", 0)))
    status_text = f"{stock} in stock" if stock > 0 else "out of stock"
    return f"{color} / {size} ({status_text})"


def _resolve_variant_from_text(
    question_lower: str,
    product: dict[str, Any],
) -> tuple[dict[str, Any] | None, str | None]:
    """Resolve a product variant or return an honest variant clarification prompt."""
    variants = list(product.get("variants") or [])
    if not variants:
        return None, "This product currently has no purchasable variants configured."

    name_en = str((product.get("name") or {}).get("en") or product.get("id") or "this product")

    # Single-variant products resolve unambiguously (cart_service still validates stock).
    if len(variants) == 1:
        return variants[0], None

    total_stock = get_product_total_stock(product)
    if total_stock <= 0:
        # All variants are out of stock; pass the first variant to add_to_cart so
        # cart_service reports honest backend out-of-stock validation cleanly.
        return variants[0], None

    tokens = set(re.findall(r"[a-z0-9-]+", question_lower))

    # 1. Exact variant ID match if supplied
    for variant in variants:
        vid = str(variant.get("id", "")).lower()
        if vid and vid in question_lower:
            return variant, None

    # 2. Match color / size indicators mentioned in customer text
    scored: list[tuple[dict[str, Any], int]] = []
    for variant in variants:
        color = str(variant.get("color", "")).lower()
        color_en = str((variant.get("colorName") or {}).get("en", "")).lower()
        size = str(variant.get("size", "")).lower()

        color_hit = bool((color and color in tokens) or (color_en and color_en in tokens))
        size_hit = bool(size and size in tokens and size != "regular")
        if color_hit or size_hit:
            scored.append((variant, (2 if color_hit else 0) + (2 if size_hit else 0)))

    if scored:
        max_score = max(score for _, score in scored)
        best = [variant for variant, score in scored if score == max_score]
        if len(best) == 1:
            return best[0], None
        options_list = ", ".join(_format_variant_label(v) for v in best)
        return (
            None,
            f"Which option of {name_en} would you like? Matching options: {options_list}.",
        )

    options_list = ", ".join(_format_variant_label(v) for v in variants)
    return (
        None,
        f"{name_en} comes in multiple options: {options_list}. "
        "Please specify which option you'd like to add to your cart.",
    )


COMMON_VARIANT_WORDS = {
    "black",
    "blue",
    "red",
    "green",
    "orange",
    "yellow",
    "white",
    "silver",
    "gold",
    "gray",
    "grey",
    "xs",
    "s",
    "m",
    "l",
    "xl",
    "xxl",
    "regular",
}


def _match_in_context(
    name_query: str,
    context: ConversationContext,
    products_path: Path,
) -> list[dict[str, Any]]:
    """Find products in last_search_results matching product-name tokens."""
    raw_tokens = [tok for tok in re.findall(r"[a-z0-9-]+", name_query.lower()) if tok]
    name_tokens = [tok for tok in raw_tokens if tok not in COMMON_VARIANT_WORDS]
    if not name_tokens:
        return []

    scored: list[tuple[dict[str, Any], int]] = []
    for ref in context.last_search_results:
        live_product = get_product_by_id(ref.id, data_path=products_path)
        if live_product is None:
            continue
        haystack_words = set(
            re.findall(
                r"[a-z0-9-]+",
                " ".join(
                    [
                        str(live_product.get("id", "")).lower(),
                        str((live_product.get("name") or {}).get("en", "")).lower(),
                        str(live_product.get("brand", "")).lower(),
                        str(live_product.get("categoryId", "")).lower(),
                        " ".join(str(t).lower() for t in (live_product.get("tags") or [])),
                    ]
                ),
            )
        )
        # Allow basic plural/singular equivalence without short-letter substring collisions
        expanded_words = set(haystack_words)
        for word in haystack_words:
            if word.endswith("s") and len(word) > 3:
                expanded_words.add(word[:-1])

        matched = sum(
            1
            for tok in name_tokens
            if tok in expanded_words
            or (tok.endswith("s") and len(tok) > 3 and tok[:-1] in expanded_words)
        )
        required_matches = (
            len(name_tokens)
            if len(name_tokens) <= 4
            else len(name_tokens) - 1
        )
        if matched >= required_matches:
            scored.append((live_product, matched))

    if not scored:
        return []
    top_score = max(score for _, score in scored)
    return [prod for prod, score in scored if score == top_score]


def resolve_cart_target(
    question: str,
    parsed: CartIntentParse,
    context: ConversationContext | None = None,
    products_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> ResolvedCartTarget:
    """Resolve the intended backend product and variant before invoking add_to_cart."""
    if parsed.invalid_quantity_message:
        return ResolvedCartTarget(
            resolved=False,
            clarification_message=parsed.invalid_quantity_message,
        )

    lower = question.strip().lower().replace("’", "'")
    product: dict[str, Any] | None = None
    resolution_label = parsed.reference_text

    # 1. Explicit product ID (validated directly against live catalog)
    if parsed.product_id:
        product = get_product_by_id(parsed.product_id, data_path=products_path)
        if product is None:
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    f"I couldn't find product '{parsed.product_id}' in our catalog. "
                    "Please check the product ID or search by product name."
                ),
            )
        resolution_label = parsed.product_id

    # 2. Variant clarification follow-up for an already selected product
    elif parsed.is_variant_followup and context and context.last_selected_product_id:
        product = get_product_by_id(
            context.last_selected_product_id, data_path=products_path
        )
        if product is not None:
            resolution_label = f"pending product {product['id']}"

    # 3. Ordinal / option position inside this conversation's previous search results
    elif parsed.position_index is not None:
        if not context or not context.last_search_results:
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    "I don't have a recent search result list in this conversation yet. "
                    "Please search for a product first or tell me the product name or ID."
                ),
            )

        results = context.last_search_results
        idx = parsed.position_index
        if idx == -1:
            target_ref = results[-1]
        elif 0 <= idx < len(results):
            target_ref = results[idx]
        else:
            count = len(results)
            summary = ", ".join(f"{i + 1}. {r.name}" for i, r in enumerate(results))
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    f"The last search only returned {count} "
                    f"{'product' if count == 1 else 'products'} ({summary}). "
                    "Which one would you like to add?"
                ),
            )

        product = get_product_by_id(target_ref.id, data_path=products_path)
        if product is None:
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    f"The recommended product '{target_ref.name}' is no longer available in the catalog."
                ),
            )

    # 4. Product name or demonstrative phrase ("that keyboard", "Compact Wireless Aluminum Keyboard")
    elif parsed.product_name_query:
        in_context_matches = (
            _match_in_context(parsed.product_name_query, context, products_path)
            if context and context.last_search_results
            else []
        )
        if len(in_context_matches) == 1:
            product = in_context_matches[0]
        elif len(in_context_matches) > 1:
            names = ", ".join(
                f"'{(p.get('name') or {}).get('en', p['id'])}'"
                for p in in_context_matches[:4]
            )
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    f"Multiple recommended products match '{parsed.product_name_query}': "
                    f"{names}. Please tell me which one you mean (e.g. 'the first one' or 'the second one')."
                ),
            )
        else:
            catalog_matches = backend_search_products(
                query=parsed.product_name_query,
                limit=5,
                data_path=products_path,
                categories_path=categories_path,
            )
            if not catalog_matches:
                # Retry without color/size words so variant-qualified
                # requests like "Add Men adi-dash Running Shoes in Blue L to my cart" match.
                base_tokens = [
                    tok
                    for tok in parsed.product_name_query.split()
                    if tok.lower() not in COMMON_VARIANT_WORDS
                ]
                base_query = " ".join(base_tokens).strip()
                if base_query and base_query != parsed.product_name_query:
                    catalog_matches = backend_search_products(
                        query=base_query,
                        limit=5,
                        data_path=products_path,
                        categories_path=categories_path,
                    )
            if len(catalog_matches) == 1:
                product = catalog_matches[0]
            elif len(catalog_matches) > 1:
                exact = [
                    p
                    for p in catalog_matches
                    if str((p.get("name") or {}).get("en", "")).strip().lower()
                    == parsed.product_name_query.lower()
                ]
                if len(exact) == 1:
                    product = exact[0]
                else:
                    names = ", ".join(
                        f"'{(p.get('name') or {}).get('en', p['id'])}' ({p['id']})"
                        for p in catalog_matches[:4]
                    )
                    return ResolvedCartTarget(
                        resolved=False,
                        clarification_message=(
                            f"Multiple products match '{parsed.product_name_query}': "
                            f"{names}. Could you specify which one you'd like to add?"
                        ),
                    )
            else:
                return ResolvedCartTarget(
                    resolved=False,
                    clarification_message=(
                        f"I couldn't find '{parsed.product_name_query}' in our store catalog. "
                        "Could you share the exact product name or ID?"
                    ),
                )

    # 5. Pure anaphoric reference ("put it in my cart", "add that one")
    else:
        if not context or not context.last_search_results:
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    "Which product would you like to add to your cart? "
                    "You can search first or mention a product name or ID."
                ),
            )
        if len(context.last_search_results) == 1:
            product = get_product_by_id(
                context.last_search_results[0].id, data_path=products_path
            )
        else:
            options = ", ".join(
                f"{i + 1}. {r.name}"
                for i, r in enumerate(context.last_search_results[:4])
            )
            return ResolvedCartTarget(
                resolved=False,
                clarification_message=(
                    "Multiple products were recommended recently "
                    f"({options}). Please say which one you want, such as 'first one' or 'second one'."
                ),
            )

    if product is None:
        return ResolvedCartTarget(
            resolved=False,
            clarification_message="Which product would you like to add to your cart?",
        )

    # Resolve variant carefully; never guess silently when multiple options exist.
    variant, variant_clarification = _resolve_variant_from_text(lower, product)
    if variant is None:
        return ResolvedCartTarget(
            resolved=False,
            product=product,
            quantity=parsed.quantity,
            resolution_label=resolution_label,
            clarification_message=variant_clarification,
            awaiting_variant_product_id=str(product["id"]),
        )

    return ResolvedCartTarget(
        resolved=True,
        product=product,
        variant=variant,
        quantity=parsed.quantity,
        resolution_label=resolution_label,
    )
