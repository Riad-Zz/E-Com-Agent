from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    """Request payload for the /chat endpoint."""

    message: str = Field(..., min_length=1, description="Customer question")
    session_id: str | None = Field(
        default=None,
        description="Lightweight client chat session identifier.",
    )
    user_id: str | None = Field(
        default=None,
        description="Authenticated storefront user ID when signed in.",
    )

    @field_validator("message")
    @classmethod
    def validate_non_blank_message(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Message cannot be empty or whitespace only.")
        return stripped


class LocalizedTextSchema(BaseModel):
    """Bilingual text structure preserving storefront Arabic and English copy."""

    ar: str = Field(..., min_length=1)
    en: str = Field(..., min_length=1)


class ProductVariantSchema(BaseModel):
    """Color and size variant with per-variant inventory count."""

    id: str
    color: str
    colorName: LocalizedTextSchema
    colorHex: str
    size: str
    stock: int = Field(..., ge=0)


class ChatProductCardSchema(BaseModel):
    """Structured product card returned by /chat from backend records."""

    id: str
    slug: str
    name: str
    nameLocalized: LocalizedTextSchema | None = None
    brand: str | None = None
    price: int | float
    currency: str
    image: str
    stock: int = Field(..., ge=0)
    variants: list[ProductVariantSchema] = Field(default_factory=list)


class ChatActionResultSchema(BaseModel):
    """Structured result of a conversational agent action such as add_to_cart."""

    success: bool
    action: str
    product_id: str | None = None
    product_name: str | None = None
    variant_id: str | None = None
    color: str | None = None
    size: str | None = None
    quantity: int = Field(default=0, ge=0)
    reason: str | None = None
    message: str


class ChatResponse(BaseModel):
    """Response payload for the /chat endpoint."""

    response: str
    products: list[ChatProductCardSchema] = Field(default_factory=list)
    action: ChatActionResultSchema | None = None


class ProductVariantCreateSchema(BaseModel):
    """Variant input accepted when creating or replacing product variants."""

    id: str | None = None
    color: str = Field(..., min_length=1)
    colorName: LocalizedTextSchema
    colorHex: str = Field(..., min_length=1)
    size: str = Field(..., min_length=1)
    stock: int = Field(..., ge=0)


class ProductSchema(BaseModel):
    """Full storefront product representation."""

    id: str
    slug: str
    brand: str
    name: LocalizedTextSchema
    description: LocalizedTextSchema
    additionalInfo: LocalizedTextSchema
    categoryId: str
    subcategorySlug: str | None = None
    price: int | float
    originalPrice: int | float | None = None
    images: list[str]
    tags: list[str]
    rating: float
    reviewCount: int
    isFeatured: bool = False
    isDeal: bool = False
    dealEndsAt: str | None = None
    variants: list[ProductVariantSchema]
    createdAt: str


class ProductCreateSchema(BaseModel):
    """Validated payload for creating a new product."""

    brand: str = Field(..., min_length=1)
    name: LocalizedTextSchema
    description: LocalizedTextSchema
    additionalInfo: LocalizedTextSchema | None = None
    categoryId: str = Field(..., min_length=1)
    subcategorySlug: str | None = None
    price: int | float = Field(..., gt=0)
    originalPrice: int | float | None = Field(default=None, gt=0)
    images: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    isFeatured: bool = True
    isDeal: bool = False
    dealEndsAt: str | None = None
    variants: list[ProductVariantCreateSchema] = Field(..., min_length=1)


class ProductUpdateSchema(BaseModel):
    """Validated payload for partial product and variant stock updates."""

    brand: str | None = Field(default=None, min_length=1)
    name: LocalizedTextSchema | None = None
    description: LocalizedTextSchema | None = None
    additionalInfo: LocalizedTextSchema | None = None
    categoryId: str | None = Field(default=None, min_length=1)
    subcategorySlug: str | None = None
    price: int | float | None = Field(default=None, gt=0)
    originalPrice: int | float | None = Field(default=None, gt=0)
    images: list[str] | None = None
    tags: list[str] | None = None
    isFeatured: bool | None = None
    isDeal: bool | None = None
    dealEndsAt: str | None = None
    variants: list[ProductVariantCreateSchema] | None = Field(default=None, min_length=1)
    variantStock: dict[str, int] | None = None

    @field_validator("variantStock")
    @classmethod
    def validate_variant_stock_non_negative(
        cls, value: dict[str, int] | None
    ) -> dict[str, int] | None:
        if value is None:
            return None
        for variant_id, stock in value.items():
            if not variant_id.strip():
                raise ValueError("Variant ID cannot be empty.")
            if stock < 0:
                raise ValueError("Variant stock cannot be negative.")
        return value


class ProductListResponse(BaseModel):
    """Response payload for product listing and search."""

    total: int
    items: list[ProductSchema]
    limit: int | None = None
    offset: int = 0


class DeleteProductResponse(BaseModel):
    """Response payload after deleting a product."""

    deleted: bool
    id: str


class CategorySubcategorySchema(BaseModel):
    """Nested category subcategory entry."""

    slug: str
    name: LocalizedTextSchema


class CategorySchema(BaseModel):
    """Storefront category record."""

    id: str
    slug: str
    name: LocalizedTextSchema
    image: str
    group: str
    subcategories: list[CategorySubcategorySchema]


class CategoryListResponse(BaseModel):
    """Response payload for listing categories."""

    total: int
    items: list[CategorySchema]


class ReviewSchema(BaseModel):
    """Customer product review record."""

    id: str
    productId: str
    userId: str | None = None
    authorName: str
    authorNameLocalized: LocalizedTextSchema | None = None
    authorEmail: str
    avatar: str | None = None
    rating: int = Field(..., ge=1, le=5)
    title: str
    titleLocalized: LocalizedTextSchema | None = None
    comment: str
    commentLocalized: LocalizedTextSchema | None = None
    createdAt: str


class ReviewCreateSchema(BaseModel):
    """Validated payload for creating a product review."""

    userId: str | None = None
    authorName: str = Field(..., min_length=1)
    authorNameLocalized: LocalizedTextSchema | None = None
    authorEmail: str = Field(..., min_length=3)
    avatar: str | None = None
    rating: int = Field(..., ge=1, le=5)
    title: str = Field(..., min_length=1)
    titleLocalized: LocalizedTextSchema | None = None
    comment: str = Field(..., min_length=1)
    commentLocalized: LocalizedTextSchema | None = None


class ReviewListResponse(BaseModel):
    """Response payload for product reviews."""

    total: int
    items: list[ReviewSchema]


class CouponConfigSchema(BaseModel):
    """Coupon discount rule."""

    code: str
    type: str
    value: int | float
    minSubtotal: int | float


class StoreConfigSchema(BaseModel):
    """Global storefront settings."""

    currency: str
    deliveryCharge: int | float
    freeShippingThreshold: int | float
    coupons: list[CouponConfigSchema]
    dealBannerEndsAt: str


class CartItemRefSchema(BaseModel):
    """Minimal persisted cart item reference matching domain CartItemRef."""

    productId: str = Field(..., min_length=1)
    variantId: str = Field(..., min_length=1)
    color: str = Field(..., min_length=1)
    size: str = Field(..., min_length=1)
    quantity: int = Field(..., ge=1)


class AddCartItemRequest(BaseModel):
    """Request payload for adding a product variant to a cart."""

    productId: str = Field(..., min_length=1)
    variantId: str = Field(..., min_length=1)
    quantity: int = Field(default=1, ge=1)


class ReplaceCartRequest(BaseModel):
    """Request payload for replacing a user's cart item list."""

    items: list[CartItemRefSchema] = Field(default_factory=list)


class MergeCartRequest(BaseModel):
    """Request payload for merging guest cart items into a user's cart."""

    items: list[CartItemRefSchema] = Field(default_factory=list)


class CartResponse(BaseModel):
    """Response payload for reading or updating a cart."""

    cartKey: str
    items: list[CartItemRefSchema]


class AddCartItemResponse(BaseModel):
    """Response payload for adding an item to a cart with stock clamping details."""

    ok: bool
    reason: str | None = None
    items: list[CartItemRefSchema]


class MergeCartResponse(BaseModel):
    """Response payload for merging guest cart items into a user cart."""

    items: list[CartItemRefSchema]
    adjustedItems: list[str]
