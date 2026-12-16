"use client";

import * as React from "react";
import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";
import type { Order } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OrderConfirmedModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderConfirmedModal({
  order,
  onClose,
}: OrderConfirmedModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <Dialog
      open={Boolean(order)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto text-center sm:max-w-md">
        <DialogHeader className="items-center text-center">
          {/* Concentric badge matching 18 Order Place Successfully.png */}
          <div className="mb-3 flex size-24 items-center justify-center rounded-full bg-surface-neutral">
            <div className="flex size-16 items-center justify-center rounded-full bg-[#e7e7e8]">
              <div className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <FiShoppingBag className="size-5" aria-hidden="true" />
              </div>
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold">
            {t.checkout.confirmedTitle}
          </DialogTitle>
          <DialogDescription className="text-sm/relaxed">
            {t.checkout.confirmedDesc}
          </DialogDescription>
        </DialogHeader>

        {order ? (
          <div className="flex flex-col gap-5 pt-2">
            <div className="rounded-lg bg-surface-tile px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">
                {t.checkout.orderReferenceLabel}:{" "}
              </span>
              <strong className="font-bold text-foreground">
                {order.reference}
              </strong>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button asChild size="lg" className="h-12 w-full">
                <Link href="/account/orders">{t.checkout.viewOrderCta}</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 w-full"
              >
                <Link href="/">{t.checkout.backHomeCta}</Link>
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
