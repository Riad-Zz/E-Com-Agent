"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import type { HydratedCartItem } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice } from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Badge } from "@/components/ui/badge";

interface CartItemRowProps {
  item: HydratedCartItem;
}

export function CartItemRow({ item }: CartItemRowProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  const title = item.product.name[locale];

  const handleQty = async (nextQty: number) => {
    if (nextQty > item.maxAvailable) {
      toast.info(
        t.product.variantStockCapped.replace(
          "{count}",
          String(item.maxAvailable)
        )
      );
      return;
    }
    const res = await updateQuantity(item.productId, item.variantId, nextQty);
    if (res.capped) {
      toast.info(
        t.product.variantStockCapped.replace(
          "{count}",
          String(item.maxAvailable)
        )
      );
    }
  };

  return (
    <div className="grid grid-cols-1 items-center gap-3.5 border-b border-border py-4 sm:gap-4 sm:py-5 md:grid-cols-[minmax(0,2.2fr)_1fr_1.1fr_1fr_auto]">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Link
          href={`/products/${item.product.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-tile p-2"
        >
          <img
            src={resolveAssetUrl(item.product.images[0])}
            alt=""
            className="size-full object-contain"
          />
        </Link>
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            href={`/products/${item.product.slug}`}
            className="truncate text-sm font-bold text-foreground hover:underline"
          >
            {title}
          </Link>
          <span className="text-xs text-muted-foreground">
            {t.product.colorLabel}: {item.variant.colorName[locale]} ·{" "}
            {t.product.sizeLabel}: {item.size}
          </span>
          {!item.inStock || item.maxAvailable <= 0 ? (
            <Badge className="w-fit bg-destructive/15 text-[#b92b1d]">
              {t.common.outOfStock}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm font-medium text-foreground tabular-nums md:block">
        <span className="text-xs text-muted-foreground md:hidden">
          {t.cart.priceCol}
        </span>
        <span>{formatPrice(item.product.price, locale)}</span>
      </div>

      <div className="flex items-center justify-between md:block">
        <span className="text-xs text-muted-foreground md:hidden">
          {t.cart.quantityCol}
        </span>
        <div className="inline-flex h-10 items-center rounded-lg border border-border bg-background">
          <button
            type="button"
            onClick={() => void handleQty(item.quantity - 1)}
            aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
            className="flex size-9 cursor-pointer items-center justify-center text-foreground hover:text-muted-foreground"
          >
            <FiMinus className="size-3.5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-7 text-center text-sm font-semibold tabular-nums"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            disabled={item.quantity >= item.maxAvailable}
            onClick={() => void handleQty(item.quantity + 1)}
            aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
            className="flex size-9 cursor-pointer items-center justify-center text-foreground hover:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FiPlus className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm font-bold text-foreground tabular-nums md:block">
        <span className="text-xs font-normal text-muted-foreground md:hidden">
          {t.cart.subtotalCol}
        </span>
        <span>{formatPrice(item.lineTotal, locale)}</span>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void removeItem(item.productId, item.variantId)}
          aria-label={t.cart.removeItemLabel}
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <FiTrash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
