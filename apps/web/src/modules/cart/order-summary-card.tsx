"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiX } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useCartStore } from "@/stores/use-cart-store";
import { computeOrderTotals, formatPrice } from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface OrderSummaryCardProps {
  ctaLabel?: string;
  onCtaClick?: () => void;
  ctaDisabled?: boolean;
  ctaLoading?: boolean;
}

export function OrderSummaryCard({
  ctaLabel,
  onCtaClick,
  ctaDisabled = false,
  ctaLoading = false,
}: OrderSummaryCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const subtotal = useCartStore((s) => s.subtotal);
  const discountCode = useCartStore((s) => s.discountCode);
  const setDiscountCode = useCartStore((s) => s.setDiscountCode);

  const [draftPromo, setDraftPromo] = React.useState<string | null>(null);
  const promoValue = draftPromo ?? discountCode;

  const totals = computeOrderTotals(subtotal, discountCode);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promoValue.trim().toUpperCase();
    if (!trimmed) {
      setDraftPromo(null);
      setDiscountCode("");
      return;
    }
    const check = computeOrderTotals(subtotal, trimmed);
    if (check.couponError === "invalid") {
      toast.error(t.cart.promoInvalid);
      return;
    }
    if (check.couponError === "min_subtotal") {
      toast.error(t.cart.promoMinSubtotal);
      return;
    }
    setDiscountCode(trimmed);
    setDraftPromo(null);
    toast.success(t.cart.promoApplied.replace("{code}", trimmed));
  };

  return (
    <aside className="rounded-xl border border-border bg-background p-4 sm:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-foreground">
            {t.cart.subtotalLabel}
          </span>
          <span className="font-bold text-foreground tabular-nums">
            {formatPrice(totals.subtotal, locale)}
          </span>
        </div>

        <Separator />

        <form onSubmit={handleApplyPromo} className="flex flex-col gap-2">
          <Label
            htmlFor="checkout-promo-code"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.cart.promoLabel}
          </Label>
          <div className="flex items-stretch">
            <Input
              id="checkout-promo-code"
              value={promoValue}
              onChange={(e) => setDraftPromo(e.target.value)}
              placeholder={t.cart.promoPlaceholder}
              className="h-12 min-w-0 flex-1 rounded-e-none border-e-0"
            />
            <Button
              type="submit"
              className="h-12 shrink-0 rounded-s-none px-4 sm:px-5"
            >
              {t.cart.applyCta}
            </Button>
          </div>
          {totals.appliedCode ? (
            <div className="flex items-center justify-between pt-1 text-xs text-status-success-fg">
              <span>
                {t.cart.discountLabel} ({totals.appliedCode}):{" "}
                <strong className="tabular-nums">
                  -{formatPrice(totals.discountAmount, locale)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setDraftPromo(null);
                  setDiscountCode("");
                }}
                aria-label={t.cart.removePromo}
                className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <FiX className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : discountCode && totals.couponError === "min_subtotal" ? (
            <div className="flex items-center justify-between pt-1 text-xs text-destructive">
              <span>{t.cart.promoMinSubtotal}</span>
              <button
                type="button"
                onClick={() => {
                  setDraftPromo(null);
                  setDiscountCode("");
                }}
                aria-label={t.cart.removePromo}
                className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-foreground"
              >
                <FiX className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </form>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t.cart.deliveryLabel}</span>
          <span className="font-semibold text-foreground tabular-nums">
            {totals.deliveryCharge === 0
              ? t.cart.freeDelivery
              : formatPrice(totals.deliveryCharge, locale)}
          </span>
        </div>

        <Separator />

        <div className="flex items-center justify-between text-base">
          <span className="font-bold text-foreground">
            {t.cart.grandTotalLabel}
          </span>
          <span className="text-lg font-bold text-foreground tabular-nums">
            {formatPrice(totals.grandTotal, locale)}
          </span>
        </div>

        {ctaLabel && onCtaClick ? (
          <Button
            type="button"
            size="lg"
            disabled={ctaDisabled || ctaLoading}
            onClick={onCtaClick}
            className="mt-2 h-12 w-full"
          >
            {ctaLoading ? t.common.loading : ctaLabel}
          </Button>
        ) : null}
      </div>
    </aside>
  );
}
