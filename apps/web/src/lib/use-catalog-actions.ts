"use client";

import * as React from "react";
import { toast } from "sonner";
import type { Product, ProductVariant } from "@/types/domain";
import { getDefaultInStockVariant } from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { getDictionary } from "@/dictionaries";

/**
 * Shared quick-add and wishlist toggle actions with localized feedback toasts.
 */
export function useCatalogActions() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const addItem = useCartStore((s) => s.addItem);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const quickAdd = React.useCallback(
    async (product: Product, explicitVariant?: ProductVariant) => {
      const variant = explicitVariant ?? getDefaultInStockVariant(product);
      if (!variant || variant.stock <= 0) {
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
        if (res.reason === "capped") {
          toast.info(
            t.product.variantStockCapped.replace(
              "{count}",
              String(variant.stock)
            )
          );
        } else {
          toast.success(t.home.addedToCart);
        }
      } else {
        toast.error(t.common.outOfStock);
      }
    },
    [addItem, t]
  );

  const toggleSave = React.useCallback(
    async (productId: string) => {
      const res = await toggleWishlist(productId);
      toast.success(
        res.saved ? t.home.addedToWishlist : t.home.removedFromWishlist
      );
    },
    [toggleWishlist, t]
  );

  return { quickAdd, toggleSave };
}
