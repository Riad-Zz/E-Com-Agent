import * as React from "react";
import { catalogRepository } from "@/repositories/catalog-repository";
import { ShopCatalogView } from "@/modules/catalog/shop-catalog-view";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    catalogRepository.listProducts(),
    catalogRepository.listCategories(),
  ]);

  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-[1240px] px-4 py-12 text-sm text-muted-foreground sm:px-6">
          …
        </div>
      }
    >
      <ShopCatalogView initialProducts={products} categories={categories} />
    </React.Suspense>
  );
}
