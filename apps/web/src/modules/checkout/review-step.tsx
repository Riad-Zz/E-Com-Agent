"use client";

import * as React from "react";
import { FiEdit } from "react-icons/fi";
import type { Address, HydratedCartItem } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import {
  formatDate,
  formatPrice,
  formatSaudiCity,
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
} from "@/lib/formatters";
import { resolveAssetUrl } from "@/lib/assets";
import { getDictionary } from "@/dictionaries";
import { Separator } from "@/components/ui/separator";

interface ReviewStepProps {
  items: HydratedCartItem[];
  address: Address;
  paymentLabel: string;
  estimatedDateIso: string;
  onEditAddress: () => void;
  onEditPayment: () => void;
}

export function ReviewStep({
  items,
  address,
  paymentLabel,
  estimatedDateIso,
  onEditAddress,
  onEditPayment,
}: ReviewStepProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-base font-bold text-foreground">
        {t.checkout.estimatedDelivery} {formatDate(estimatedDateIso, locale)}
      </h2>

      <div className="flex flex-col divide-y divide-border">
        {items.map((item) => (
          <div
            key={`${item.productId}::${item.variantId}`}
            className="flex items-center gap-4 py-4"
          >
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-tile p-1.5">
              <img
                src={resolveAssetUrl(item.product.images[0])}
                alt={item.product.name[locale]}
                className="size-full object-contain"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              <span className="truncate font-bold text-foreground">
                {item.product.name[locale]}
              </span>
              <span className="font-medium text-foreground tabular-nums">
                {formatPrice(item.product.price, locale)} × {item.quantity}
              </span>
              <span className="text-xs text-muted-foreground">
                {t.product.colorLabel}: {item.variant.colorName[locale]} ·{" "}
                {t.product.sizeLabel}: {item.size}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-bold text-foreground">
            {t.checkout.shippingAddressHeading}
          </h3>
          <p className="text-sm font-semibold text-foreground">
            {getAddressFullName(address, locale)}
          </p>
          <p className="text-xs/relaxed text-muted-foreground">
            {getAddressBuilding(address, locale)},{" "}
            {getAddressStreet(address, locale)},{" "}
            {formatSaudiCity(address.city, locale)} {address.postalCode}
          </p>
        </div>
        <button
          type="button"
          onClick={onEditAddress}
          aria-label={`${t.checkout.editCta} ${t.checkout.shippingAddressHeading}`}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-surface-neutral text-foreground hover:bg-muted"
        >
          <FiEdit className="size-4" aria-hidden="true" />
        </button>
      </div>

      <Separator />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-bold text-foreground">
            {t.checkout.paymentMethodHeading}
          </h3>
          <p className="text-sm font-medium text-foreground">{paymentLabel}</p>
        </div>
        <button
          type="button"
          onClick={onEditPayment}
          aria-label={`${t.checkout.editCta} ${t.checkout.paymentMethodHeading}`}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-surface-neutral text-foreground hover:bg-muted"
        >
          <FiEdit className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
