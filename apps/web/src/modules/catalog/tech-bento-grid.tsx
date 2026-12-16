"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowRight, FiPlus } from "react-icons/fi";
import { ImStarFull } from "react-icons/im";
import type { Product } from "@/types/domain";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice, getProductTotalStock } from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCatalogActions } from "@/lib/use-catalog-actions";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";

interface TechBentoGridProps {
  products: Product[];
}

export function TechBentoGrid({ products }: TechBentoGridProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const { quickAdd: handleQuickAdd } = useCatalogActions();

  const byId = React.useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const flagship = byId.get("prod-22") ?? products[0];
  const wideTop = byId.get("prod-20") ?? products[1];
  const compactLeft = byId.get("prod-23") ?? products[2];
  const compactRight = byId.get("prod-21") ?? products[3];

  if (!flagship) return null;

  const compactPair = [compactLeft, compactRight].filter(
    (item): item is Product => Boolean(item)
  );

  const getDiscountPct = (product: Product) =>
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) *
            100
        )
      : 0;

  const flagshipDiscount = getDiscountPct(flagship);
  const flagshipHighlights = flagship.additionalInfo[locale]
    .split(/[،,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <section className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t.home.electronicsTitle}
        </h2>
        <Button asChild variant="outline" size="sm" className="h-9 rounded-full bg-white px-4 text-xs font-medium whitespace-nowrap sm:text-sm">
          <Link href="/shop?category=electronics-gadgets">
            {t.home.showAll}
            <FiArrowRight
              className="size-3.5 rtl:rotate-180"
              aria-hidden="true"
            />
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Feature Card (Span 6): Flagship PS5 Studio Showcase */}
        <article
          data-reveal-item
          className="group uneed-hover-card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-100 bg-[radial-gradient(circle_at_72%_52%,#FFFFFF,#F3F2EE_82%)] p-6 lg:col-span-6"
        >
          <div className="flex items-center gap-2.5">
            {flagshipDiscount > 0 ? (
              <span className="rounded-full bg-black/85 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-md tabular-nums">
                -{flagshipDiscount}%
              </span>
            ) : null}
            <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
              {t.home.topPickBadge}
            </span>
          </div>

          <div className="my-auto grid grid-cols-1 items-center gap-6 py-4 sm:grid-cols-12">
            <div className="flex flex-col gap-3 sm:col-span-7">
              <Link
                href={`/products/${flagship.slug}`}
                className="text-lg font-bold leading-snug tracking-tight text-neutral-950 transition-colors hover:text-neutral-600 sm:text-xl"
              >
                {flagship.brand} {flagship.name[locale]}
              </Link>

              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-base font-bold text-neutral-950">
                  {formatPrice(flagship.price, locale)}
                </span>
                {flagship.originalPrice &&
                flagship.originalPrice > flagship.price ? (
                  <span className="text-xs text-neutral-400 line-through">
                    {formatPrice(flagship.originalPrice, locale)}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-1 text-xs tabular-nums">
                <ImStarFull
                  className="size-3 text-[#d4a024]"
                  aria-hidden="true"
                />
                <span className="font-semibold text-neutral-900">
                  {flagship.rating.toFixed(1)}
                </span>
                <span className="text-neutral-400">
                  ({flagship.reviewCount} {t.home.reviewsSuffix})
                </span>
              </div>

              {flagshipHighlights.length > 0 ? (
                <ul className="flex flex-col gap-1 pt-1 text-xs text-neutral-500">
                  {flagshipHighlights.map((line) => (
                    <li key={line} className="truncate">
                      • {line}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="pt-2">
                <button
                  type="button"
                  disabled={getProductTotalStock(flagship) <= 0}
                  onClick={() => void handleQuickAdd(flagship)}
                  aria-label={
                    getProductTotalStock(flagship) > 0
                      ? t.home.addToCart
                      : t.common.outOfStock
                  }
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#131118] px-5 text-xs font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-[#2b292f] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>
                    {getProductTotalStock(flagship) > 0
                      ? t.home.addToCart
                      : t.common.outOfStock}
                  </span>
                  <FiPlus className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <Link
              href={`/products/${flagship.slug}`}
              tabIndex={-1}
              aria-hidden="true"
              className="flex min-h-[200px] items-center justify-center overflow-hidden sm:col-span-5 sm:min-h-[260px]"
            >
              <img
                src={resolveAssetUrl(flagship.images[0])}
                alt=""
                loading="lazy"
                className="uneed-hover-zoom max-h-[250px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(19,17,24,0.12)]"
              />
            </Link>
          </div>
        </article>

        {/* Right Stack (Span 6): Horizontal MacBook Card + 2 Compact Cards */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          {wideTop ? (
            <article
              data-reveal-item
              className="group uneed-hover-card relative grid grid-cols-1 items-center gap-4 overflow-hidden rounded-2xl border border-neutral-100 bg-[#FBFBFA] p-5 sm:grid-cols-12"
            >
              <div className="flex flex-col gap-2 sm:col-span-7">
                <span className="text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
                  {wideTop.brand}
                </span>
                <Link
                  href={`/products/${wideTop.slug}`}
                  className="text-base font-bold text-neutral-950 transition-colors hover:text-neutral-600"
                >
                  {wideTop.name[locale]}
                </Link>

                <div className="flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="text-sm font-bold text-neutral-950">
                    {formatPrice(wideTop.price, locale)}
                  </span>
                  {wideTop.originalPrice &&
                  wideTop.originalPrice > wideTop.price ? (
                    <span className="text-xs text-neutral-400 line-through">
                      {formatPrice(wideTop.originalPrice, locale)}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600">
                    <ImStarFull
                      className="size-3 text-[#d4a024]"
                      aria-hidden="true"
                    />
                    {wideTop.rating.toFixed(1)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-full border-neutral-200 bg-white px-3.5 text-xs font-medium whitespace-nowrap text-neutral-900 hover:bg-neutral-900 hover:text-white"
                  >
                    <Link href={`/products/${wideTop.slug}`}>
                      {t.home.viewDetails}
                    </Link>
                  </Button>
                  <button
                    type="button"
                    disabled={getProductTotalStock(wideTop) <= 0}
                    onClick={() => void handleQuickAdd(wideTop)}
                    aria-label={
                      getProductTotalStock(wideTop) > 0
                        ? t.home.addToCart
                        : t.common.outOfStock
                    }
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-neutral-900 px-3.5 text-xs font-medium whitespace-nowrap text-white transition-[background-color,transform] duration-200 hover:bg-neutral-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      {getProductTotalStock(wideTop) > 0
                        ? t.home.quickAdd
                        : t.common.outOfStock}
                    </span>
                    <FiPlus className="size-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <Link
                href={`/products/${wideTop.slug}`}
                tabIndex={-1}
                aria-hidden="true"
                className="flex h-36 items-center justify-center overflow-hidden p-2 sm:col-span-5 sm:h-40"
              >
                <img
                  src={resolveAssetUrl(wideTop.images[0])}
                  alt=""
                  loading="lazy"
                  className="uneed-hover-zoom size-full object-contain drop-shadow-[0_12px_20px_rgba(19,17,24,0.1)]"
                />
              </Link>
            </article>
          ) : null}

          <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-2">
            {compactPair.map((item) => {
              const totalStock = getProductTotalStock(item);
              const pct = getDiscountPct(item);
              return (
                <article
                  key={item.id}
                  data-reveal-item
                  className="group uneed-hover-card relative flex flex-col justify-between gap-3 rounded-2xl border border-neutral-100 bg-[#FBFBFA] p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
                      {item.brand}
                    </span>
                    {pct > 0 ? (
                      <span className="rounded-full bg-black/85 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md tabular-nums">
                        -{pct}%
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-7 flex flex-col gap-1">
                      <Link
                        href={`/products/${item.slug}`}
                        className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-950 transition-colors hover:text-neutral-600"
                      >
                        {item.name[locale]}
                      </Link>
                      <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                        <span className="text-sm font-bold text-neutral-950">
                          {formatPrice(item.price, locale)}
                        </span>
                        {item.originalPrice &&
                        item.originalPrice > item.price ? (
                          <span className="text-xs text-neutral-400 line-through">
                            {formatPrice(item.originalPrice, locale)}
                          </span>
                        ) : null}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 tabular-nums">
                        <ImStarFull
                          className="size-3 text-[#d4a024]"
                          aria-hidden="true"
                        />
                        {item.rating.toFixed(1)}
                      </span>
                    </div>

                    <Link
                      href={`/products/${item.slug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="col-span-5 flex h-24 items-center justify-center overflow-hidden"
                    >
                      <img
                        src={resolveAssetUrl(item.images[0])}
                        alt=""
                        loading="lazy"
                        className="uneed-hover-zoom size-full object-contain drop-shadow-[0_10px_16px_rgba(19,17,24,0.08)]"
                      />
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={totalStock <= 0}
                    onClick={() => void handleQuickAdd(item)}
                    aria-label={
                      totalStock > 0 ? t.home.addToCart : t.common.outOfStock
                    }
                    className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-semibold whitespace-nowrap text-neutral-900 shadow-xs transition-[background-color,color,border-color,transform] duration-200 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      {totalStock > 0
                        ? t.home.quickAdd
                        : t.common.outOfStock}
                    </span>
                    {totalStock > 0 ? (
                      <FiPlus className="size-3" aria-hidden="true" />
                    ) : null}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
