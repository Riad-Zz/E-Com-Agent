"use client";

import * as React from "react";
import type { Order } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import {
  formatColorLabel,
  formatDate,
  formatPrice,
  formatSaudiCity,
  formatSaudiRegion,
  getOrderPaymentLabel,
  getOrderRejectionReason,
} from "@/lib/formatters";
import { resolveAssetUrl } from "@/lib/assets";
import { getDictionary } from "@/dictionaries";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface OrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <Dialog
      open={Boolean(order)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {order?.reference} — {t.account.orders.viewOrder}
          </DialogTitle>
          {order ? (
            <DialogDescription>
              {formatDate(order.createdAt, locale)} ·{" "}
              {getOrderPaymentLabel(order, locale)}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {order ? (
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary">
                {t.account.orders.statusLabels[order.status]}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatSaudiCity(order.shippingAddress.city, locale)},{" "}
                {formatSaudiRegion(order.shippingAddress.region, locale)}
              </span>
            </div>

            {order.rejectionReason || order.rejectionReasonLocalized ? (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-[#b92b1d]">
                {getOrderRejectionReason(order, locale)}
              </p>
            ) : null}

            <div className="flex max-h-56 flex-col gap-3 overflow-y-auto">
              {order.items.map((item) => (
                <div
                  key={`${item.productId}::${item.variantId}`}
                  className="flex items-center gap-3 rounded-lg border border-border p-2.5"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded bg-surface-tile p-1">
                    <img
                      src={resolveAssetUrl(item.image)}
                      alt={item.productName[locale]}
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">
                      {item.productName[locale]}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatColorLabel(item.color, locale)} / {item.size} ×{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold tabular-nums">
                    {formatPrice(item.lineTotal, locale)}
                  </span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t.cart.subtotalLabel}
                </span>
                <span className="tabular-nums">
                  {formatPrice(order.subtotal, locale)}
                </span>
              </div>
              {order.discountAmount > 0 ? (
                <div className="flex justify-between text-status-success-fg">
                  <span>
                    {t.cart.discountLabel} ({order.discountCode})
                  </span>
                  <span className="tabular-nums">
                    -{formatPrice(order.discountAmount, locale)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {t.cart.deliveryLabel}
                </span>
                <span className="tabular-nums">
                  {order.deliveryCharge === 0
                    ? t.cart.freeDelivery
                    : formatPrice(order.deliveryCharge, locale)}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-sm font-bold text-foreground">
                <span>{t.cart.grandTotalLabel}</span>
                <span className="tabular-nums">
                  {formatPrice(order.total, locale)}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
