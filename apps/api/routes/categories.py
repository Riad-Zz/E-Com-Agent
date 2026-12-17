from fastapi import APIRouter, HTTPException, status

from apps.api.schemas import (
    CategoryListResponse,
    CategorySchema,
    StoreConfigSchema,
)
from apps.api.services.json_store import StorageError
from apps.api.services.product_service import (
    get_all_categories,
    get_store_config,
)

router = APIRouter(prefix="/api", tags=["catalog"])


@router.get("/categories", response_model=CategoryListResponse)
def list_categories() -> CategoryListResponse:
    """List all storefront product categories."""
    try:
        categories = get_all_categories()
    except (StorageError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load categories.",
        ) from exc

    return CategoryListResponse(
        total=len(categories),
        items=[CategorySchema(**category) for category in categories],
    )


@router.get("/store-config", response_model=StoreConfigSchema)
def read_store_config() -> StoreConfigSchema:
    """Retrieve storefront shipping, currency, coupon, and deal configuration."""
    try:
        config = get_store_config()
    except (StorageError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load store configuration.",
        ) from exc

    return StoreConfigSchema(**config)

