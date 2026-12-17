from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status

from apps.api.dependencies import require_admin_dev_access
from apps.api.schemas import (
    DeleteProductResponse,
    ProductCreateSchema,
    ProductListResponse,
    ProductSchema,
    ProductUpdateSchema,
    ReviewCreateSchema,
    ReviewListResponse,
    ReviewSchema,
)
from apps.api.services.json_store import StorageError
from apps.api.services.product_service import (
    add_review,
    create_product,
    delete_product,
    get_product_by_id_or_slug,
    list_reviews,
    query_products,
    update_product,
)

router = APIRouter(prefix="/api/products", tags=["products"])


@router.get("", response_model=ProductListResponse)
def list_products(
    q: str | None = Query(
        default=None,
        description="Search text across product name, brand, description, and tags.",
    ),
    category: str | None = Query(
        default=None,
        description="Filter by exact category slug (case-insensitive).",
    ),
    subcategory: str | None = Query(
        default=None,
        description="Filter by subcategory slug (case-insensitive).",
    ),
    brand: str | None = Query(
        default=None,
        description="Filter by exact brand name (case-insensitive).",
    ),
    min_price: float | None = Query(
        default=None,
        ge=0,
        description="Minimum product price (inclusive).",
    ),
    max_price: float | None = Query(
        default=None,
        ge=0,
        description="Maximum product price (inclusive).",
    ),
    color: str | None = Query(
        default=None,
        description="Filter by variant color.",
    ),
    size: str | None = Query(
        default=None,
        description="Filter by variant size.",
    ),
    in_stock: bool | None = Query(
        default=None,
        description="When true, return only products with available stock.",
    ),
    is_featured: bool | None = Query(
        default=None,
        description="When true, return only featured products.",
    ),
    is_deal: bool | None = Query(
        default=None,
        description="When true, return only deal products.",
    ),
    sort_by: Literal[
        "price_asc", "price_desc", "price-asc", "price-desc", "rating", "latest"
    ] | None = Query(
        default=None,
        description="Sort order: price_asc, price_desc, rating, or latest.",
    ),
    limit: int | None = Query(
        default=None,
        ge=1,
        le=200,
        description="Maximum number of products to return.",
    ),
    offset: int = Query(
        default=0,
        ge=0,
        description="Number of matching products to skip.",
    ),
) -> ProductListResponse:
    """List and search products using structured filters."""
    try:
        items, total = query_products(
            query=q,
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
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load product catalog.",
        ) from exc

    return ProductListResponse(
        total=total,
        items=[ProductSchema(**item) for item in items],
        limit=limit,
        offset=offset,
    )


@router.get("/{product_id_or_slug}", response_model=ProductSchema)
def get_product(product_id_or_slug: str) -> ProductSchema:
    """Retrieve a single product by ID or slug."""
    try:
        product = get_product_by_id_or_slug(product_id_or_slug)
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load product details.",
        ) from exc

    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return ProductSchema(**product)


@router.post(
    "",
    response_model=ProductSchema,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin_dev_access)],
)
def create_product_route(payload: ProductCreateSchema) -> ProductSchema:
    """Create a new product (development admin protected)."""
    try:
        created = create_product(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save product.",
        ) from exc

    return ProductSchema(**created)


@router.patch(
    "/{product_id}",
    response_model=ProductSchema,
    dependencies=[Depends(require_admin_dev_access)],
)
def update_product_route(
    product_id: str,
    payload: ProductUpdateSchema,
) -> ProductSchema:
    """Update product fields or variant stock (development admin protected)."""
    try:
        updated = update_product(product_id, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update product.",
        ) from exc

    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return ProductSchema(**updated)


@router.delete(
    "/{product_id}",
    response_model=DeleteProductResponse,
    dependencies=[Depends(require_admin_dev_access)],
)
def delete_product_route(product_id: str) -> DeleteProductResponse:
    """Delete a product by ID (development admin protected)."""
    try:
        deleted = delete_product(product_id)
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete product.",
        ) from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return DeleteProductResponse(deleted=True, id=product_id)


@router.get("/{product_id}/reviews", response_model=ReviewListResponse)
def list_product_reviews_route(product_id: str) -> ReviewListResponse:
    """List reviews for a product."""
    try:
        items = list_reviews(product_id)
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load product reviews.",
        ) from exc

    return ReviewListResponse(
        total=len(items),
        items=[ReviewSchema(**item) for item in items],
    )


@router.post(
    "/{product_id}/reviews",
    response_model=ReviewSchema,
    status_code=status.HTTP_201_CREATED,
)
def create_product_review_route(
    product_id: str,
    payload: ReviewCreateSchema,
) -> ReviewSchema:
    """Add a review to a product."""
    try:
        created = add_review(product_id, payload)
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save product review.",
        ) from exc

    return ReviewSchema(**created)
