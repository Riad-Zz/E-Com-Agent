"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import type { Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/modules/catalog/product-card";

interface BestsellersGridProps {
  products: Product[];
}

export function BestsellersGrid({ products }: BestsellersGridProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <section className="w-full border-t border-black/5 bg-[#FAFAFA] py-14 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t.home.bestsellerTitle}
          </h2>
          <Button asChild variant="outline" size="sm" className="h-9 rounded-full bg-white px-4 text-xs font-medium whitespace-nowrap sm:text-sm">
            <Link href="/shop">
              {t.home.viewAll}
              <FiArrowRight
                className="size-3.5 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
