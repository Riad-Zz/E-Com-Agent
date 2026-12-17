from fastapi import APIRouter, HTTPException, status

from apps.api.schemas import (
    AddCartItemRequest,
    AddCartItemResponse,
    CartResponse,
    MergeCartRequest,
    MergeCartResponse,
    ReplaceCartRequest,
)
from apps.api.services.cart_service import (
    add_cart_item,
    get_cart,
    merge_cart_items,
    replace_cart,
)
from apps.api.services.json_store import StorageError

router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("/{cart_key}", response_model=CartResponse)
def read_cart_route(cart_key: str) -> CartResponse:
    """Return validated cart item references for a user or guest cart key."""
    try:
        items = get_cart(cart_key)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load shopping cart.",
        ) from exc

    return CartResponse(cartKey=cart_key, items=items)


@router.post("/{cart_key}/items", response_model=AddCartItemResponse)
def add_cart_item_route(
    cart_key: str,
    payload: AddCartItemRequest,
) -> AddCartItemResponse:
    """Add a product variant to the cart with backend stock validation."""
    try:
        result = add_cart_item(
            cart_key=cart_key,
            product_id=payload.productId,
            variant_id=payload.variantId,
            quantity=payload.quantity,
        )
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update shopping cart.",
        ) from exc

    return AddCartItemResponse(**result)


@router.put("/{cart_key}", response_model=CartResponse)
def replace_cart_route(
    cart_key: str,
    payload: ReplaceCartRequest,
) -> CartResponse:
    """Replace the cart item list for a user or guest cart key."""
    try:
        items = replace_cart(
            cart_key=cart_key,
            items=[item.model_dump() for item in payload.items],
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save shopping cart.",
        ) from exc

    return CartResponse(cartKey=cart_key, items=items)


@router.delete("/{cart_key}", response_model=CartResponse)
def clear_cart_route(cart_key: str) -> CartResponse:
    """Clear all items in a cart."""
    try:
        items = replace_cart(cart_key=cart_key, items=[])
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to clear shopping cart.",
        ) from exc

    return CartResponse(cartKey=cart_key, items=items)


@router.post("/{cart_key}/merge", response_model=MergeCartResponse)
def merge_cart_route(
    cart_key: str,
    payload: MergeCartRequest,
) -> MergeCartResponse:
    """Merge guest cart items into a signed-in user's cart."""
    try:
        result = merge_cart_items(
            target_key=cart_key,
            guest_items=[item.model_dump() for item in payload.items],
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except StorageError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to merge shopping cart.",
        ) from exc

    return MergeCartResponse(**result)

