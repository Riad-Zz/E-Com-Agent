"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiHeart, FiMinus, FiPlus } from "react-icons/fi";
import { ImHeart, ImStarFull } from "react-icons/im";
import type { Product } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import {
  findVariant,
  formatPrice,
  getDefaultInStockVariant,
} from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { getDictionary } from "@/dictionaries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/cn";

interface ProductPurchasePanelProps {
  product: Product;
  extraReviewCount?: number;
}

export function ProductPurchasePanel({
  product,
  extraReviewCount = 0,
}: ProductPurchasePanelProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const isWishlisted = useWishlistStore((s) =>
    s.productIds.includes(product.id)
  );

  const [liveProduct, setLiveProduct] = React.useState<Product>(product);

  React.useEffect(() => {
    void catalogRepository.getProductById(product.id).then((updated) => {
      if (updated) setLiveProduct(updated);
    });
  }, [product.id]);

  const initialVariant = React.useMemo(
    () => getDefaultInStockVariant(liveProduct) ?? liveProduct.variants[0],
    [liveProduct]
  );

  const [selectedColor, setSelectedColor] = React.useState(
    initialVariant?.color ?? ""
  );
  const [selectedSize, setSelectedSize] = React.useState(
    initialVariant?.size ?? ""
  );
  const [quantity, setQuantity] = React.useState(1);

  const colorOptions = React.useMemo(() => {
    const map = new Map<
      string,
      { color: string; colorName: { ar: string; en: string }; colorHex: string }
    >();
    for (const v of liveProduct.variants) {
      if (!map.has(v.color)) {
        map.set(v.color, {
          color: v.color,
          colorName: v.colorName,
          colorHex: v.colorHex,
        });
      }
    }
    return Array.from(map.values());
  }, [liveProduct.variants]);

  const sizeOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const v of liveProduct.variants) {
      set.add(v.size);
    }
    return Array.from(set);
  }, [liveProduct.variants]);

  const matchedVariant = findVariant(liveProduct, selectedColor, selectedSize);
  const availableStock = matchedVariant ? Math.max(0, matchedVariant.stock) : 0;
  const effectiveQuantity =
    availableStock > 0 ? Math.min(Math.max(1, quantity), availableStock) : 0;

  const handleAddToCart = async () => {
    if (!matchedVariant || availableStock <= 0) {
      toast.error(t.product.variantOutOfStock);
      return;
    }

    const res = await addItem(
      liveProduct.id,
      matchedVariant.id,
      matchedVariant.color,
      matchedVariant.size,
      effectiveQuantity
    );

    if (res.ok) {
      if (res.reason === "capped") {
        toast.info(
          t.product.variantStockCapped.replace(
            "{count}",
            String(availableStock)
          )
        );
      } else {
        toast.success(t.home.addedToCart);
      }
    } else {
      toast.error(t.product.variantOutOfStock);
    }
  };

  const handleWishlist = async () => {
    const res = await toggleWishlist(liveProduct.id);
    toast.success(
      res.saved ? t.home.addedToWishlist : t.home.removedFromWishlist
    );
  };

  const stockBadge =
    availableStock <= 0 ? (
      <Badge className="bg-destructive/15 text-[#b92b1d]">
        {t.common.outOfStock}
      </Badge>
    ) : availableStock <= 5 ? (
      <Badge className="bg-status-process-bg text-status-process-fg">
        {t.common.lowStock}
      </Badge>
    ) : (
      <Badge className="bg-status-success-bg text-status-success-fg">
        {t.common.inStock}
      </Badge>
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {liveProduct.brand}
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            {liveProduct.name[locale]}
          </p>
        </div>
        {stockBadge}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <div className="flex items-center gap-0.5 text-[#E1A053]" aria-hidden="true">
          {Array.from({ length: 5 }, (_, idx) => (
            <ImStarFull
              key={idx}
              className={cn(
                "size-4",
                idx + 1 <= Math.round(liveProduct.rating)
                  ? "text-[#E1A053]"
                  : "text-muted"
              )}
            />
          ))}
        </div>
        <span className="font-medium text-foreground">
          {liveProduct.rating.toFixed(1)}
        </span>
        <span className="text-muted-foreground">
          ({liveProduct.reviewCount + extraReviewCount} {t.product.reviewsCount})
        </span>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="text-2xl font-bold text-foreground">
          {formatPrice(liveProduct.price, locale)}
        </span>
        {liveProduct.originalPrice &&
        liveProduct.originalPrice > liveProduct.price ? (
          <span className="text-base text-muted-foreground line-through">
            {formatPrice(liveProduct.originalPrice, locale)}
          </span>
        ) : null}
      </div>

      <p className="text-sm/relaxed text-muted-foreground">
        {liveProduct.description[locale]}
      </p>

      <Separator />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">
            {t.product.colorLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {colorOptions.map((c) => {
              const active = c.color.toLowerCase() === selectedColor.toLowerCase();
              return (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => setSelectedColor(c.color)}
                  aria-label={c.colorName[locale]}
                  aria-pressed={active}
                  title={c.colorName[locale]}
                  className={cn(
                    "size-8 cursor-pointer rounded-md border border-black/15 transition-transform",
                    active
                      ? "ring-2 ring-primary ring-offset-2"
                      : "hover:scale-105"
                  )}
                  style={{ backgroundColor: c.colorHex }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">
            {t.product.sizeLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {sizeOptions.map((size) => {
              const active = size.toLowerCase() === selectedSize.toLowerCase();
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        <p
          aria-live="polite"
          className={cn(
            "text-xs font-medium",
            availableStock <= 0
              ? "text-destructive"
              : availableStock <= 5
                ? "text-amber-700 dark:text-amber-400"
                : "text-emerald-700 dark:text-emerald-400"
          )}
        >
          {availableStock <= 0
            ? t.product.variantOutOfStock
            : availableStock <= 5
              ? t.product.onlyLeft.replace("{count}", String(availableStock))
              : `${t.common.inStock} (${availableStock})`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2 sm:gap-3">
        <div
          className="inline-flex h-12 items-center rounded-lg border border-border bg-background"
          aria-label={t.product.quantityLabel}
        >
          <button
            type="button"
            disabled={availableStock <= 0 || effectiveQuantity <= 1}
            onClick={() =>
              setQuantity((q) => Math.max(1, Math.min(q, availableStock) - 1))
            }
            aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
            className="flex size-10 cursor-pointer items-center justify-center text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FiMinus className="size-4" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-8 text-center text-sm font-semibold"
          >
            {effectiveQuantity}
          </span>
          <button
            type="button"
            disabled={availableStock <= 0 || effectiveQuantity >= availableStock}
            onClick={() =>
              setQuantity((q) =>
                Math.min(availableStock, Math.min(q, availableStock) + 1)
              )
            }
            aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
            className="flex size-10 cursor-pointer items-center justify-center text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FiPlus className="size-4" aria-hidden="true" />
          </button>
        </div>

        <Button
          type="button"
          size="lg"
          disabled={!matchedVariant || availableStock <= 0}
          onClick={() => void handleAddToCart()}
          className="h-12 min-w-[140px] flex-1"
        >
          {t.product.addToCart}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => void handleWishlist()}
          aria-label={t.nav.wishlistLabel}
          aria-pressed={isWishlisted}
          className="size-12"
        >
          {isWishlisted ? (
            <ImHeart className="size-5 text-[#b21589]" aria-hidden="true" />
          ) : (
            <FiHeart className="size-5" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
