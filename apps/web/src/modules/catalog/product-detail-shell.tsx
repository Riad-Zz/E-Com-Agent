"use client";

import * as React from "react";
import Link from "next/link";
import type { Product, Review } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ProductGallery } from "@/modules/catalog/product-gallery";
import { ProductPurchasePanel } from "@/modules/catalog/product-purchase-panel";
import { ProductDetailsTabs } from "@/modules/catalog/product-details-tabs";
import { RelatedProducts } from "@/modules/catalog/related-products";

interface ProductDetailShellProps {
  product: Product;
  reviews: Review[];
  relatedProducts: Product[];
}

export function ProductDetailShell({
  product,
  reviews,
  relatedProducts,
}: ProductDetailShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [addedReviewsCount, setAddedReviewsCount] = React.useState(0);

  return (
    <article className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:py-10">
      <Breadcrumb className="mb-6 sm:mb-8">
        <BreadcrumbList className="flex-wrap">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">{t.shop.breadcrumbHome}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/shop">{t.shop.breadcrumbShop}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{product.name[locale]}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <ProductGallery images={product.images} title={product.name[locale]} />
        <ProductPurchasePanel
          product={product}
          extraReviewCount={addedReviewsCount}
        />
      </div>

      <ProductDetailsTabs
        product={product}
        initialReviews={reviews}
        onReviewAdded={() => setAddedReviewsCount((c) => c + 1)}
      />
      <RelatedProducts products={relatedProducts} />
    </article>
  );
}
