"use client";

import * as React from "react";
import type { Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { ProductCard } from "@/modules/catalog/product-card";

interface RelatedProductsProps {
  products: Product[];
}

export function RelatedProducts({ products }: RelatedProductsProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  if (products.length === 0) return null;

  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="mb-8 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {t.product.relatedProducts}
      </h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {products.map((item) => (
          <ProductCard key={item.id} product={item} layout="grid" />
        ))}
      </div>
    </section>
  );
}
