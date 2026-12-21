from dataclasses import dataclass, field
import threading
from typing import Any

from apps.api.services.product_service import get_product_total_stock


@dataclass(frozen=True)
class RecommendedProductRef:
    """Ordered snapshot of a product returned in the previous chat turn."""

    id: str
    slug: str
    name: str
    price: int | float
    stock: int
    variants: list[dict[str, Any]] = field(default_factory=list)


@dataclass
class ConversationContext:
    """Per-session conversation memory for follow-up shopping actions."""

    session_id: str | None = None
    user_id: str | None = None
    last_search_results: list[RecommendedProductRef] = field(default_factory=list)
    last_selected_product_id: str | None = None


class ConversationContextStore:
    """Thread-safe in-memory store isolating search context per user and session."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._contexts: dict[str, ConversationContext] = {}

    @staticmethod
    def build_context_key(
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> str:
        """Build an isolated context key combining user identity and session ID."""
        user_part = (user_id or "").strip() or "guest"
        session_part = (session_id or "").strip() or "default"
        return f"{user_part}::{session_part}"

    def get(
        self,
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> ConversationContext:
        """Return the isolated ConversationContext for a session, creating if needed."""
        key = self.build_context_key(session_id, user_id)
        with self._lock:
            ctx = self._contexts.get(key)
            if ctx is None:
                ctx = ConversationContext(
                    session_id=(session_id or "").strip() or None,
                    user_id=(user_id or "").strip() or None,
                )
                self._contexts[key] = ctx
            return ctx

    def update_search_results(
        self,
        products: list[dict[str, Any]],
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> None:
        """Replace last_search_results preserving exact backend recommendation order."""
        refs: list[RecommendedProductRef] = []
        for product in products:
            name_field = product.get("name", {})
            if isinstance(name_field, dict):
                name_en = str(name_field.get("en") or name_field.get("ar") or "")
            else:
                name_en = str(name_field or "")
            refs.append(
                RecommendedProductRef(
                    id=str(product.get("id", "")),
                    slug=str(product.get("slug", "")),
                    name=name_en,
                    price=product.get("price", 0),
                    stock=get_product_total_stock(product),
                    variants=list(product.get("variants") or []),
                )
            )

        with self._lock:
            ctx = self.get(session_id=session_id, user_id=user_id)
            ctx.last_search_results = refs
            ctx.last_selected_product_id = None

    def set_selected_product(
        self,
        product_id: str | None,
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> None:
        """Remember the product awaiting variant clarification in this session."""
        with self._lock:
            ctx = self.get(session_id=session_id, user_id=user_id)
            ctx.last_selected_product_id = product_id

    def clear(
        self,
        session_id: str | None = None,
        user_id: str | None = None,
    ) -> None:
        """Clear saved context for a single session."""
        key = self.build_context_key(session_id, user_id)
        with self._lock:
            self._contexts.pop(key, None)


DEFAULT_CONTEXT_STORE = ConversationContextStore()

