"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FiHeart, FiTrash2 } from "react-icons/fi";
import type { Product, ProductVariant } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useCartStore } from "@/stores/use-cart-store";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice, getProductTotalStock } from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/cn";

interface WishlistViewProps {
  columns?: 3 | 4;
  showHeading?: boolean;
}

export function WishlistView({
  columns = 4,
  showHeading = true,
}: WishlistViewProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const products = useWishlistStore((s) => s.products);
  const hydrated = useWishlistStore((s) => s.hydrated);
  const removeWishlist = useWishlistStore((s) => s.removeWishlist);
  const addItem = useCartStore((s) => s.addItem);

  const [variantDialogProduct, setVariantDialogProduct] =
    React.useState<Product | null>(null);
  const [chosenVariantId, setChosenVariantId] = React.useState("");

  const moveVariantToCart = async (
    product: Product,
    variant: ProductVariant
  ) => {
    if (variant.stock <= 0) {
      toast.error(t.common.outOfStock);
      return;
    }
    const res = await addItem(
      product.id,
      variant.id,
      variant.color,
      variant.size,
      1
    );
    if (res.ok) {
      await removeWishlist(product.id);
      toast.success(
        res.reason === "capped"
          ? t.product.variantStockCapped.replace(
              "{count}",
              String(variant.stock)
            )
          : t.wishlist.movedToCart
      );
    } else {
      toast.error(t.common.outOfStock);
    }
  };

  const handleMoveClick = (product: Product) => {
    const inStockVariants = product.variants.filter((v) => v.stock > 0);
    if (inStockVariants.length === 0) {
      toast.error(t.common.outOfStock);
      return;
    }
    if (inStockVariants.length === 1) {
      void moveVariantToCart(product, inStockVariants[0]);
      return;
    }
    setChosenVariantId(inStockVariants[0].id);
    setVariantDialogProduct(product);
  };

  if (hydrated && products.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {showHeading ? (
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t.wishlist.pageTitle}
          </h1>
        ) : null}
        <Empty className="min-h-80 border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiHeart aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t.wishlist.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.wishlist.emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/shop">{t.cart.continueShopping}</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {showHeading ? (
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t.wishlist.pageTitle}
        </h1>
      ) : null}

      <div
        className={cn(
          "grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5",
          columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
        )}
      >
        {products.map((product) => {
          const totalStock = getProductTotalStock(product);
          return (
            <article
              key={product.id}
              className="group uneed-hover-card flex flex-col gap-3"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-surface-tile transition-colors duration-200 group-hover:bg-surface-tile-hover">
                <Link
                  href={`/products/${product.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="block size-full"
                >
                  <img
                    src={resolveAssetUrl(product.images[0])}
                    alt=""
                    loading="lazy"
                    className="uneed-hover-zoom size-full object-contain p-5"
                  />
                </Link>

                {totalStock <= 0 ? (
                  <Badge className="absolute top-3 start-3 bg-destructive/15 text-[#b92b1d]">
                    {t.common.outOfStock}
                  </Badge>
                ) : null}

                <button
                  type="button"
                  onClick={() => void removeWishlist(product.id)}
                  aria-label={t.wishlist.removeLabel}
                  className="absolute top-2 end-2 flex size-7 sm:top-3 sm:end-3 sm:size-9 cursor-pointer items-center justify-center rounded-full bg-white text-destructive shadow-sm transition-transform hover:scale-105"
                >
                  <FiTrash2 className="size-4" aria-hidden="true" />
                </button>

                <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={totalStock <= 0}
                    onClick={() => handleMoveClick(product)}
                    className="w-full bg-white text-foreground shadow-sm hover:bg-primary hover:text-primary-foreground"
                  >
                    {totalStock > 0
                      ? t.wishlist.moveToCart
                      : t.common.outOfStock}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-foreground">
                  {product.brand}
                </span>
                <Link
                  href={`/products/${product.slug}`}
                  className="truncate text-sm text-[#575360] hover:text-foreground"
                >
                  {product.name[locale]}
                </Link>
                <div className="flex items-center gap-2 pt-0.5 text-sm">
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatPrice(product.price, locale)}
                  </span>
                  {product.originalPrice &&
                  product.originalPrice > product.price ? (
                    <span className="text-xs text-[#a29fa9] line-through tabular-nums">
                      {formatPrice(product.originalPrice, locale)}
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog
        open={Boolean(variantDialogProduct)}
        onOpenChange={(open) => {
          if (!open) setVariantDialogProduct(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.wishlist.chooseVariantTitle}</DialogTitle>
          </DialogHeader>
          {variantDialogProduct ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm font-medium text-foreground">
                {variantDialogProduct.brand} — {variantDialogProduct.name[locale]}
              </p>
              <div className="flex flex-wrap gap-2">
                {variantDialogProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={v.stock <= 0}
                    onClick={() => setChosenVariantId(v.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40",
                      chosenVariantId === v.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground"
                    )}
                  >
                    <span
                      className="size-3 rounded-full border border-black/15"
                      style={{ backgroundColor: v.colorHex }}
                    />
                    <span>
                      {v.colorName[locale]} / {v.size}
                    </span>
                  </button>
                ))}
              </div>
              <Button
                type="button"
                onClick={() => {
                  const chosen = variantDialogProduct.variants.find(
                    (v) => v.id === chosenVariantId
                  );
                  if (chosen) {
                    void moveVariantToCart(variantDialogProduct, chosen);
                    setVariantDialogProduct(null);
                  }
                }}
              >
                {t.wishlist.moveToCart}
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
