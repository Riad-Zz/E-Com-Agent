"use client";

import * as React from "react";
import Link from "next/link";
import { FiHeart, FiPlus, FiShoppingBag } from "react-icons/fi";
import { ImHeart, ImStarFull } from "react-icons/im";
import type { Product } from "@/types/domain";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatPrice,
  getDefaultInStockVariant,
  getProductTotalStock,
} from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useCatalogActions } from "@/lib/use-catalog-actions";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

interface ProductCardProps {
  product: Product;
  layout?: "grid" | "list";
}

export function ProductCard({ product, layout = "grid" }: ProductCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const { quickAdd, toggleSave } = useCatalogActions();
  const isWishlisted = useWishlistStore((s) =>
    s.productIds.includes(product.id)
  );

  const totalStock = getProductTotalStock(product);
  const defaultVariant = getDefaultInStockVariant(product);

  const uniqueSwatches = React.useMemo(() => {
    const seen = new Set<string>();
    return product.variants.filter((v) => {
      if (seen.has(v.color)) return false;
      seen.add(v.color);
      return true;
    });
  }, [product.variants]);

  const [selectedColor, setSelectedColor] = React.useState<string>(
    () => defaultVariant?.color ?? uniqueSwatches[0]?.color ?? ""
  );
  const [selectedSize, setSelectedSize] = React.useState<string | null>(null);

  const uniqueSizes = React.useMemo(() => {
    const sizes = new Set<string>();
    for (const v of product.variants) {
      sizes.add(v.size);
    }
    return Array.from(sizes);
  }, [product.variants]);

  const activeVariant = React.useMemo(() => {
    if (selectedSize) {
      return (
        product.variants.find(
          (v) => v.color === selectedColor && v.size === selectedSize && v.stock > 0
        ) ??
        product.variants.find((v) => v.size === selectedSize && v.stock > 0) ??
        defaultVariant
      );
    }
    return (
      product.variants.find((v) => v.color === selectedColor && v.stock > 0) ??
      defaultVariant
    );
  }, [product.variants, selectedColor, selectedSize, defaultVariant]);

  const activeImageIndex = React.useMemo(() => {
    const idx = uniqueSwatches.findIndex((v) => v.color === selectedColor);
    if (idx < 0 || product.images.length <= 1) return 0;
    return idx % product.images.length;
  }, [uniqueSwatches, selectedColor, product.images.length]);

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : 0;

  const title = product.name[locale];
  const displayImage = product.images[activeImageIndex] ?? product.images[0];
  const hasMultipleSizes = uniqueSizes.length > 1;
  const isSizeSelected = selectedSize !== null;

  const handleActionClick = async () => {
    await quickAdd(product, activeVariant);
    setSelectedSize(null);
  };

  if (layout === "list") {
    return (
      <article className="flex flex-col gap-4 rounded-2xl border border-neutral-100 bg-white p-4 transition-[transform,border-color,box-shadow] duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5 hover:border-neutral-200 hover:shadow-[0_16px_36px_rgba(0,0,0,0.06)] sm:flex-row sm:items-center">
        <Link
          href={`/products/${product.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="group relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-xl bg-[#FBFBFA] sm:w-44"
        >
          <img
            src={resolveAssetUrl(displayImage)}
            alt=""
            loading="lazy"
            className="uneed-hover-zoom size-full object-contain p-4"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
                {product.brand}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-neutral-600 tabular-nums">
                <ImStarFull className="size-3 text-[#d4a024]" aria-hidden="true" />
                <span className="font-semibold text-neutral-900">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-neutral-400">
                  ({product.reviewCount} {t.home.reviewsSuffix})
                </span>
              </span>
            </div>
            <Badge
              variant="secondary"
              className={cn(
                totalStock > 0
                  ? "bg-status-success-bg text-status-success-fg"
                  : "bg-destructive/15 text-[#b92b1d]"
              )}
            >
              {totalStock > 0 ? t.common.inStock : t.common.outOfStock}
            </Badge>
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="text-base font-bold text-neutral-900 hover:underline"
          >
            {title}
          </Link>
          <p className="line-clamp-2 text-sm text-neutral-500">
            {product.description[locale]}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
              <span className="text-base font-bold text-neutral-950">
                {formatPrice(product.price, locale)}
              </span>
              {product.originalPrice && product.originalPrice > product.price ? (
                <span className="text-sm text-neutral-400 line-through">
                  {formatPrice(product.originalPrice, locale)}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void toggleSave(product.id)}
                aria-label={t.nav.wishlistLabel}
              >
                {isWishlisted ? (
                  <ImHeart className="text-[#ef5350]" aria-hidden="true" />
                ) : (
                  <FiHeart aria-hidden="true" />
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={totalStock <= 0}
                onClick={() => void handleActionClick()}
                aria-label={totalStock > 0 ? t.home.addToCart : t.common.outOfStock}
              >
                <FiShoppingBag data-icon="inline-start" aria-hidden="true" />
                {totalStock > 0 ? t.home.quickAdd : t.common.outOfStock}
              </Button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-reveal-item
      className="group flex flex-col gap-2.5 rounded-2xl border border-neutral-100 bg-white p-2 transition-[transform,border-color,box-shadow] duration-300 [transition-timing-function:var(--ease-out)] hover:-translate-y-0.5 hover:border-neutral-200 hover:shadow-[0_16px_36px_rgba(0,0,0,0.06)] sm:p-3"
    >
      {/* State 01–03 Interactive Media Frame */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[#FBFBFA]">
        <Link
          href={`/products/${product.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="flex size-full items-center justify-center p-3 pb-12 sm:p-5 sm:pb-14 md:pb-5"
        >
          <img
            key={displayImage}
            src={resolveAssetUrl(displayImage)}
            alt=""
            loading="lazy"
            className="uneed-hover-zoom size-full object-contain drop-shadow-[0_12px_20px_rgba(19,17,24,0.06)] transition-opacity duration-300"
          />
        </Link>

        {/* Top-start Dark Frosted Discount Badge */}
        {totalStock <= 0 ? (
          <span className="absolute top-2 start-2 rounded-full bg-black/85 px-1.5 py-0.5 text-[10px] sm:top-2.5 sm:start-2.5 sm:px-2.5 sm:text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-md">
            {t.common.outOfStock}
          </span>
        ) : discountPct > 0 ? (
          <span className="absolute top-2.5 start-2.5 rounded-full bg-black/85 px-2 py-0.5 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-md tabular-nums">
            -{discountPct}%
          </span>
        ) : null}

        {/* Top-end Subtle Outline -> Coral Ring Glow Wishlist Heart */}
        <button
          type="button"
          onClick={() => void toggleSave(product.id)}
          aria-label={t.nav.wishlistLabel}
          aria-pressed={isWishlisted}
          className={cn(
            "absolute top-2 end-2 flex size-7 cursor-pointer items-center justify-center rounded-full border backdrop-blur-sm transition-[color,background-color,border-color,box-shadow,transform] duration-200 [transition-timing-function:var(--ease-out)] hover:scale-105 active:scale-95 sm:top-2.5 sm:end-2.5 sm:size-8",
            isWishlisted
              ? "border-[#ef5350] bg-[#ef5350] text-white ring-4 ring-[#ef5350]/20"
              : "border-neutral-200/80 bg-white/80 text-neutral-400 md:group-hover:border-[#ef5350]/80 md:group-hover:bg-[#ef5350] md:group-hover:text-white md:group-hover:ring-4 md:group-hover:ring-[#ef5350]/15"
          )}
        >
          {isWishlisted ? (
            <ImHeart className="size-3 sm:size-3.5" aria-hidden="true" />
          ) : (
            <FiHeart className="size-3 sm:size-3.5" aria-hidden="true" />
          )}
        </button>

        {/* State 02 & State 03 Frosted Overlay: Size Chips + Quick Add / Confirm & Add */}
        <div
          className={cn(
            "absolute inset-x-1.5 bottom-1.5 flex flex-col items-center gap-1.5 transition-[transform,opacity] duration-300 [transition-timing-function:var(--ease-out)] sm:inset-x-2.5 sm:bottom-2.5 sm:gap-2",
            isSizeSelected
              ? "translate-y-0 opacity-100"
              : "uneed-hover-cta"
          )}
        >
          {hasMultipleSizes ? (
            <div
              role="group"
              aria-label={t.shop.sizeHeading}
              className="flex flex-wrap items-center justify-center gap-0.5 rounded-full border border-white/30 bg-white/80 px-1.5 py-0.5 shadow-sm backdrop-blur-md sm:gap-1 sm:px-2 sm:py-1"
            >
              {uniqueSizes.map((size) => {
                const variantForSize =
                  product.variants.find(
                    (v) => v.color === selectedColor && v.size === size
                  ) ?? product.variants.find((v) => v.size === size);
                const available = Boolean(variantForSize && variantForSize.stock > 0);
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    aria-pressed={active}
                    onClick={() =>
                      setSelectedSize((prev) => (prev === size ? null : size))
                    }
                    className={cn(
                      "flex h-5 min-w-5 cursor-pointer items-center justify-center rounded-full px-1.5 text-[10px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-35 sm:h-6 sm:min-w-6 sm:text-[11px]",
                      active
                        ? "bg-neutral-900 text-white shadow-sm"
                        : "text-neutral-700 hover:bg-neutral-900/10"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          ) : null}

          <button
            type="button"
            disabled={totalStock <= 0}
            onClick={() => void handleActionClick()}
            aria-label={
              totalStock > 0 ? t.home.addToCart : t.common.outOfStock
            }
            className={cn(
              "flex h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shadow-sm backdrop-blur-md transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm",
              isSizeSelected
                ? "border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800"
                : "border-white/20 bg-white/75 text-black hover:bg-neutral-900 hover:text-white"
            )}
          >
            {totalStock <= 0 ? (
              <span>{t.common.outOfStock}</span>
            ) : isSizeSelected ? (
              <span>{t.home.confirmAndAdd}</span>
            ) : (
              <>
                <FiPlus className="size-3.5" aria-hidden="true" />
                <span>{t.home.quickAdd}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Metadata Column matching b56b64eb.jpg */}
      <div className="flex flex-col gap-0.5 px-0.5 pb-0.5 sm:gap-1 sm:px-1 sm:pb-1">
        <span className="truncate text-[10px] font-medium tracking-wider text-neutral-500 uppercase sm:text-[11px]">
          {product.brand}
        </span>

        <div className="flex items-center gap-1 text-[11px] tabular-nums sm:text-xs">
          <ImStarFull className="size-3 text-[#d4a024]" aria-hidden="true" />
          <span className="font-semibold text-neutral-900">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-neutral-400">
            ({product.reviewCount}
            <span className="hidden sm:inline"> {t.home.reviewsSuffix}</span>)
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 min-h-[2rem] pt-0.5 text-xs leading-snug font-medium sm:min-h-[2.5rem] sm:text-sm sm:font-semibold text-neutral-900 transition-colors hover:text-neutral-600"
        >
          {title}
        </Link>

        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
          <span className="text-xs font-bold text-neutral-950 sm:text-base">
            {formatPrice(product.price, locale)}
          </span>
          {product.originalPrice && product.originalPrice > product.price ? (
            <span className="text-[11px] text-neutral-400 line-through sm:text-xs">
              {formatPrice(product.originalPrice, locale)}
            </span>
          ) : null}
        </div>

        {uniqueSwatches.length > 0 ? (
          <div className="flex items-center gap-1.5 pt-1">
            {uniqueSwatches.map((swatch) => {
              const active = swatch.color === selectedColor;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  title={swatch.colorName[locale]}
                  aria-label={swatch.colorName[locale]}
                  aria-pressed={active}
                  onMouseEnter={() => setSelectedColor(swatch.color)}
                  onClick={() => setSelectedColor(swatch.color)}
                  className={cn(
                    "size-3 cursor-pointer rounded-full border border-black/15 transition-transform duration-150 hover:scale-110 sm:size-3.5",
                    active ? "ring-2 ring-neutral-900 ring-offset-1" : ""
                  )}
                  style={{ backgroundColor: swatch.colorHex }}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}
