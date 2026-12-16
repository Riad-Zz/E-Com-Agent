"use client";

import * as React from "react";
import { FiShield } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { formatPrice } from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface MockPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paymentLabel: string;
  amount: number;
  submitting: boolean;
  onApprove: () => Promise<void>;
}

export function MockPaymentModal({
  open,
  onOpenChange,
  paymentLabel,
  amount,
  submitting,
  onApprove,
}: MockPaymentModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [failedMessage, setFailedMessage] = React.useState("");

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setFailedMessage("");
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-surface-tile text-foreground">
            <FiShield className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle>{t.checkout.gatewayTitle}</DialogTitle>
          <DialogDescription>{t.checkout.gatewayDesc}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 pt-2">
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-tile p-4 text-sm">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t.checkout.paymentMethodHeading}
              </span>
              <span className="font-semibold text-foreground">
                {paymentLabel}
              </span>
            </div>
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t.checkout.gatewayAmountLabel}
              </span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {formatPrice(amount, locale)}
              </span>
            </div>
          </div>

          {failedMessage ? (
            <Alert variant="destructive">
              <AlertDescription>{failedMessage}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setFailedMessage(t.checkout.gatewayFailedError)}
              className="flex-1"
            >
              {t.checkout.gatewaySimulateFail}
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={() => {
                setFailedMessage("");
                void onApprove();
              }}
              className="flex-1"
            >
              {submitting ? t.common.loading : t.checkout.gatewayApprove}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
