from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator

from agent.logging.agent_logger import get_agent_logger
from agent.retrieval.product_retriever import (
    retrieve_product_details,
    retrieve_products,
)
from apps.api.services.product_service import (
    CATEGORIES_DATA_PATH,
    PRODUCTS_DATA_PATH,
)

logger = get_agent_logger()


class SearchProductsArgs(BaseModel):
    """Validated arguments for the backend search_products tool."""

    query: str | None = None
    category: str | None = None
    brand: str | None = None
    min_price: float | None = Field(default=None, ge=0)
    max_price: float | None = Field(default=None, ge=0)
    in_stock: bool | None = None
    sort_by: Literal["price_asc", "price_desc", "rating", "latest"] | None = None
    limit: int = Field(default=6, ge=1, le=10)

    @model_validator(mode="after")
    def validate_price_range(self) -> "SearchProductsArgs":
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price cannot exceed max_price.")
        return self


class GetProductDetailsArgs(BaseModel):
    """Validated arguments for the backend get_product_details tool."""

    product_id_or_slug: str | None = None
    product_name: str | None = None

    @model_validator(mode="after")
    def validate_identifier_present(self) -> "GetProductDetailsArgs":
        has_id = bool(self.product_id_or_slug and self.product_id_or_slug.strip())
        has_name = bool(self.product_name and self.product_name.strip())
        if not has_id and not has_name:
            raise ValueError(
                "Either product_id_or_slug or product_name must be provided."
            )
        return self


def search_products(
    args: SearchProductsArgs,
    products_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> list[dict[str, Any]]:
    """Search and filter live storefront products via backend retrieval."""
    results, total_before = retrieve_products(
        query=args.query,
        category=args.category,
        brand=args.brand,
        min_price=args.min_price,
        max_price=args.max_price,
        in_stock=args.in_stock,
        sort_by=args.sort_by,
        limit=args.limit,
        data_path=products_path,
        categories_path=categories_path,
    )
    matched_summary = ", ".join(
        f"{p.get('id')} ({(p.get('name') or {}).get('en', '')})" for p in results
    )
    logger.info(
        "[BACKEND] Searching product records (records_before=%d).",
        total_before,
    )
    logger.info(
        "[BACKEND] Filtering complete (records_before=%d, records_after=%d).",
        total_before,
        len(results),
    )
    logger.info(
        "[BACKEND] Matching products: %s",
        matched_summary if matched_summary else "none",
    )
    return results


def get_product_details(
    args: GetProductDetailsArgs,
    products_path: Path = PRODUCTS_DATA_PATH,
    categories_path: Path = CATEGORIES_DATA_PATH,
) -> list[dict[str, Any]]:
    """Retrieve details for a specific product via backend retrieval."""
    matches, total_before = retrieve_product_details(
        product_id_or_slug=args.product_id_or_slug,
        product_name=args.product_name,
        data_path=products_path,
        categories_path=categories_path,
    )
    matched_summary = ", ".join(
        f"{p.get('id')} ({(p.get('name') or {}).get('en', '')})" for p in matches
    )
    logger.info(
        "[BACKEND] Retrieving product details (records_before=%d).",
        total_before,
    )
    logger.info(
        "[BACKEND] Detail lookup complete (records_before=%d, records_after=%d).",
        total_before,
        len(matches),
    )
    logger.info(
        "[BACKEND] Matching products: %s",
        matched_summary if matched_summary else "none",
    )
    return matches

