"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowRight, FiHeart, FiPlus } from "react-icons/fi";
import { ImHeart, ImStarFull } from "react-icons/im";
import type { Product } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice, getProductTotalStock } from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useCatalogActions } from "@/lib/use-catalog-actions";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";

interface DealsCountdownProps {
  targetIso: string;
  products?: Product[];
}

interface TimeLeft {
  days: number;
  hours: number;
  mins: number;
  secs: number;
}

function getTimeRemaining(targetIso: string): TimeLeft {
  const totalMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSeconds = Math.floor(totalMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    mins: Math.floor((totalSeconds % 3600) / 60),
    secs: totalSeconds % 60,
  };
}

function padTwo(n: number) {
  return String(n).padStart(2, "0");
}

function getUniqueSwatches(product: Product) {
  const seen = new Set<string>();
  return product.variants.filter((v) => {
    if (seen.has(v.color)) return false;
    seen.add(v.color);
    return true;
  });
}

export function DealsCountdown({ targetIso, products }: DealsCountdownProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const { quickAdd: handleQuickAdd, toggleSave: handleToggleWishlist } =
    useCatalogActions();
  const wishlistIds = useWishlistStore((s) => s.productIds);
  const [fetchedDeals, setFetchedDeals] = React.useState<Product[]>([]);

  React.useEffect(() => {
    if (products && products.length > 0) return;
    let active = true;
    void catalogRepository
      .listProducts({ isDeal: true })
      .then((list) => {
        if (active) setFetchedDeals(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [products]);

  const [timeLeft, setTimeLeft] = React.useState<TimeLeft>({
    days: 0,
    hours: 0,
    mins: 0,
    secs: 0,
  });

  React.useEffect(() => {
    const initTimer = window.setTimeout(() => {
      setTimeLeft(getTimeRemaining(targetIso));
    }, 0);
    const timer = window.setInterval(() => {
      setTimeLeft(getTimeRemaining(targetIso));
    }, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [targetIso]);

  const boxes = [
    { key: "days", value: padTwo(timeLeft.days), label: t.home.days },
    { key: "hours", value: padTwo(timeLeft.hours), label: t.home.hours },
    { key: "mins", value: padTwo(timeLeft.mins), label: t.home.mins },
    { key: "secs", value: padTwo(timeLeft.secs), label: t.home.secs },
  ];

  const dealProducts = React.useMemo(() => {
    const source =
      products && products.length > 0 ? products : fetchedDeals;
    return [...source].sort((a, b) => {
      if (a.id === "prod-12") return -1;
      if (b.id === "prod-12") return 1;
      return Number(Boolean(a.isFeatured)) - Number(Boolean(b.isFeatured));
    });
  }, [products]);

  const featuredDeal = dealProducts[0];
  const secondaryDeals = dealProducts.slice(1, 5);

  const getDiscountPct = (product: Product) =>
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) *
            100
        )
      : 0;

  return (
    <section className="w-full border-y border-black/5 bg-[#F5F4F0] py-14 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        {/* Top Bar with Mechanical Rolling-Digit Counter */}
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            <h2 className="text-xl font-bold tracking-tight text-[#131118] sm:text-2xl">
              {t.home.dealsTitle}
            </h2>

            <div
              aria-label={t.home.dealsTitle}
              className="flex items-start gap-1.5 tabular-nums"
            >
              {boxes.map((b, idx) => (
                <React.Fragment key={b.key}>
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex h-10 min-w-[42px] items-center justify-center overflow-hidden rounded-lg bg-[#131118] px-2 text-white shadow-sm">
                      <span
                        key={`${b.key}-${b.value}`}
                        className="uneed-digit-roll inline-block text-base font-bold leading-none sm:text-lg"
                      >
                        {b.value}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-[#575360]">
                      {b.label}
                    </span>
                  </div>
                  {idx < boxes.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="pt-2 text-base font-bold text-[#131118]/50"
                    >
                      :
                    </span>
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          </div>

          <Button
            asChild
            size="sm"
            className="self-start rounded-full bg-[#131118] px-5 text-white hover:bg-[#2b292f] sm:self-auto"
          >
            <Link href="/shop?deals=true">
              {t.home.dealsBrowseAll}
              <FiArrowRight
                className="size-3.5 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </Button>
        </div>

        {/* Asymmetric Spotlight Grid matching REFB22B006 */}
        {featuredDeal ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Featured Deal Card (~42% width, horizontal split inside) */}
            <article
              data-reveal-item
              className="group uneed-hover-card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-100 bg-white p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {getDiscountPct(featuredDeal) > 0 ? (
                    <span className="rounded-full bg-black/85 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-md tabular-nums">
                      -{getDiscountPct(featuredDeal)}%
                    </span>
                  ) : null}
                  <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    {t.home.featuredDealBadge}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleToggleWishlist(featuredDeal.id)}
                  aria-label={t.nav.wishlistLabel}
                  aria-pressed={wishlistIds.includes(featuredDeal.id)}
                  className={
                    wishlistIds.includes(featuredDeal.id)
                      ? "flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#ef5350] bg-[#ef5350] text-white ring-4 ring-[#ef5350]/20 transition-transform duration-200 hover:scale-105 active:scale-95"
                      : "flex size-8 cursor-pointer items-center justify-center rounded-full border border-neutral-200/80 bg-white/80 text-neutral-400 transition-[color,background-color,border-color,transform] duration-200 hover:border-[#ef5350] hover:bg-[#ef5350] hover:text-white active:scale-95"
                  }
                >
                  {wishlistIds.includes(featuredDeal.id) ? (
                    <ImHeart className="size-3.5" aria-hidden="true" />
                  ) : (
                    <FiHeart className="size-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="my-auto grid grid-cols-1 items-center gap-6 py-4 sm:grid-cols-12">
                <Link
                  href={`/products/${featuredDeal.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="flex min-h-[200px] items-center justify-center overflow-hidden rounded-xl bg-[#FBFBFA] p-5 sm:col-span-6 sm:min-h-[250px]"
                >
                  <img
                    src={resolveAssetUrl(featuredDeal.images[0])}
                    alt=""
                    loading="lazy"
                    className="uneed-hover-zoom max-h-[210px] w-auto object-contain drop-shadow-[0_12px_22px_rgba(19,17,24,0.1)]"
                  />
                </Link>

                <div className="flex flex-col gap-2 sm:col-span-6">
                  <span className="text-xl font-bold tracking-tight text-neutral-950">
                    {featuredDeal.brand}
                  </span>
                  <Link
                    href={`/products/${featuredDeal.slug}`}
                    className="text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-950"
                  >
                    {featuredDeal.name[locale]}
                  </Link>
                  <div className="flex items-center gap-1 text-xs tabular-nums">
                    <ImStarFull
                      className="size-3 text-[#d4a024]"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-neutral-900">
                      {featuredDeal.rating.toFixed(1)}
                    </span>
                    <span className="text-neutral-400">
                      ({featuredDeal.reviewCount} {t.home.reviewsSuffix})
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 pt-1 tabular-nums">
                    <span className="text-lg font-bold text-neutral-950">
                      {formatPrice(featuredDeal.price, locale)}
                    </span>
                    {featuredDeal.originalPrice &&
                    featuredDeal.originalPrice > featuredDeal.price ? (
                      <span className="text-xs text-neutral-400 line-through">
                        {formatPrice(featuredDeal.originalPrice, locale)}
                      </span>
                    ) : null}
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">
                    {featuredDeal.description[locale]}
                  </p>

                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      asChild
                      className="group/deal h-10 w-full rounded-full bg-[#131118] text-xs font-medium text-white hover:bg-[#2b292f] active:scale-[0.98]"
                    >
                      <Link href={`/products/${featuredDeal.slug}`}>
                        <span>{t.home.shopDealCta}</span>
                        <FiArrowRight
                          className="size-3.5 transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover/deal:translate-x-1 rtl:rotate-180 rtl:group-hover/deal:-translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </article>

            {/* Right 2x2 Compact Horizontal Deal Cards (~58% width) */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:col-span-7">
              {secondaryDeals.map((item) => {
                const totalStock = getProductTotalStock(item);
                const swatches = getUniqueSwatches(item).slice(0, 3);
                const discountPct = getDiscountPct(item);
                return (
                  <article
                    key={item.id}
                    data-reveal-item
                    className="group uneed-hover-card flex flex-col justify-between gap-2 rounded-2xl border border-neutral-100 bg-white p-2.5 sm:gap-3 sm:p-4"
                  >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3.5">
                      <Link
                        href={`/products/${item.slug}`}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#FBFBFA] p-2 sm:aspect-square sm:size-26 sm:p-2.5"
                      >
                        <img
                          src={resolveAssetUrl(item.images[0])}
                          alt=""
                          loading="lazy"
                          className="uneed-hover-zoom size-full object-contain drop-shadow-[0_6px_12px_rgba(19,17,24,0.06)]"
                        />
                        {discountPct > 0 ? (
                          <span className="absolute top-1.5 start-1.5 rounded-full bg-black/85 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md tabular-nums sm:px-2">
                            -{discountPct}%
                          </span>
                        ) : null}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-[11px] font-medium tracking-wide text-neutral-500 uppercase">
                          {item.brand}
                        </span>
                        <Link
                          href={`/products/${item.slug}`}
                          className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900 transition-colors hover:text-neutral-600"
                        >
                          {item.name[locale]}
                        </Link>
                        <div className="flex items-baseline gap-2 pt-0.5 tabular-nums">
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
                    </div>

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                      {swatches.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          {swatches.map((swatch) => (
                            <span
                              key={swatch.id}
                              title={swatch.colorName[locale]}
                              className="size-3 rounded-full border border-black/15 sm:size-3.5"
                              style={{ backgroundColor: swatch.colorHex }}
                            />
                          ))}
                        </div>
                      ) : null}

                      <button
                        type="button"
                        disabled={totalStock <= 0}
                        onClick={() => void handleQuickAdd(item)}
                        aria-label={
                          totalStock > 0
                            ? t.home.addToCart
                            : t.common.outOfStock
                        }
                        className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 text-[11px] font-semibold whitespace-nowrap text-neutral-900 shadow-xs transition-[background-color,color,transform] duration-200 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-3.5 sm:text-xs"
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
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
