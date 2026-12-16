"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { Category } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { resolveAssetUrl } from "@/lib/assets";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";

interface CategoriesCarouselProps {
  categories: Category[];
  productCounts?: Record<string, number>;
}

export function CategoriesCarousel({
  categories,
  productCounts,
}: CategoriesCarouselProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [offset, setOffset] = React.useState(0);
  const [fetchedCounts, setFetchedCounts] = React.useState<
    Record<string, number>
  >({});

  React.useEffect(() => {
    if (productCounts) return;
    let active = true;
    void catalogRepository
      .listProducts()
      .then((list) => {
        if (!active) return;
        const nextCounts = list.reduce<Record<string, number>>((acc, item) => {
          acc[item.categoryId] = (acc[item.categoryId] ?? 0) + 1;
          return acc;
        }, {});
        setFetchedCounts(nextCounts);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [productCounts]);

  const counts = productCounts ?? fetchedCounts;
  const visibleCount = 8;
  const maxOffset = Math.max(0, categories.length - visibleCount);
  const displayed = categories.slice(offset, offset + visibleCount);

  return (
    <section className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t.home.categoriesTitle}
        </h2>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon-xs"
            disabled={offset === 0}
            onClick={() => setOffset((prev) => Math.max(0, prev - 1))}
            aria-label={t.shop.previous}
            className="size-9 rounded-full"
          >
            <FiArrowLeft className="rtl:rotate-180" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="default"
            size="icon-xs"
            disabled={offset >= maxOffset}
            onClick={() => setOffset((prev) => Math.min(maxOffset, prev + 1))}
            aria-label={t.shop.next}
            className="size-9 rounded-full"
          >
            <FiArrowRight className="rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4 lg:grid-cols-8">
        {displayed.map((category) => {
          const itemCount = counts[category.slug] ?? 0;
          return (
            <div
              key={category.id}
              className="group relative flex flex-col items-center gap-2.5 text-center"
            >
              <div
                aria-hidden="true"
                className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-black/[0.04] bg-gradient-to-b from-[#FAF9F7] to-[#F1EFEA] p-4 transition-[border-color,box-shadow] duration-300 [transition-timing-function:var(--ease-out)] group-hover:border-black/10 group-hover:shadow-[0_10px_24px_rgba(0,0,0,0.05)]"
              >
                <img
                  src={resolveAssetUrl(category.image)}
                  alt=""
                  loading="lazy"
                  className="size-full object-contain drop-shadow-[0_6px_10px_rgba(19,17,24,0.08)] transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:scale-[1.04]"
                />
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <Link
                  href={`/shop?category=${category.slug}`}
                  className="line-clamp-2 text-xs font-semibold text-foreground transition-colors duration-200 group-hover:text-foreground/75 after:absolute after:inset-0 sm:text-[13px]"
                >
                  {category.name[locale]}
                </Link>
                {itemCount > 0 ? (
                  <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                    {t.home.itemsCount.replace("{count}", String(itemCount))}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
