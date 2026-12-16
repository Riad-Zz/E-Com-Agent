"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/modules/catalog/product-card";
import { cn } from "@/lib/cn";

export type HomeSliderTitleKey =
  | "dealsTitle"
  | "winterTitle"
  | "electronicsTitle"
  | "appliancesTitle";

export type HomeSliderCtaKey = "dealsBrowseAll" | "showAll";

interface ProductSliderSectionProps {
  title?: string;
  titleKey?: HomeSliderTitleKey;
  headerExtra?: React.ReactNode;
  products: Product[];
  viewAllHref: string;
  viewAllLabel?: string;
  viewAllLabelKey?: HomeSliderCtaKey;
  visibleCount?: number;
  surface?: "white" | "subtle";
  className?: string;
}

export function ProductSliderSection({
  title,
  titleKey,
  headerExtra,
  products,
  viewAllHref,
  viewAllLabel,
  viewAllLabelKey,
  visibleCount = 4,
  surface = "white",
  className,
}: ProductSliderSectionProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [offset, setOffset] = React.useState(0);

  const resolvedTitle = title ?? (titleKey ? t.home[titleKey] : "");
  const resolvedViewAll =
    viewAllLabel ?? (viewAllLabelKey ? t.home[viewAllLabelKey] : t.home.showAll);

  const maxOffset = Math.max(0, products.length - visibleCount);
  const safeOffset = Math.min(offset, maxOffset);
  const canSlide = maxOffset > 0;
  const displayed = products.slice(safeOffset, safeOffset + visibleCount);

  const handlePrev = () => {
    setOffset((prev) => (prev <= 0 ? maxOffset : prev - 1));
  };

  const handleNext = () => {
    setOffset((prev) => (prev >= maxOffset ? 0 : prev + 1));
  };

  return (
    <section
      className={cn(
        "w-full py-12 sm:py-14",
        surface === "subtle"
          ? "border-y border-black/5 bg-[#FAFAFA]"
          : "bg-background",
        className
      )}
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {resolvedTitle}
            </h2>
            {headerExtra}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              disabled={!canSlide}
              onClick={handlePrev}
              aria-label={t.shop.previous}
              className="size-9 rounded-full"
            >
              <FiArrowLeft className="rtl:rotate-180" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="default"
              size="icon-xs"
              disabled={!canSlide}
              onClick={handleNext}
              aria-label={t.shop.next}
              className="size-9 rounded-full"
            >
              <FiArrowRight className="rtl:rotate-180" aria-hidden="true" />
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="ms-1 h-9 rounded-full bg-white px-4 text-xs font-medium whitespace-nowrap sm:text-sm"
            >
              <Link href={viewAllHref}>
                {resolvedViewAll}
                <FiArrowRight
                  className="size-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {displayed.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
