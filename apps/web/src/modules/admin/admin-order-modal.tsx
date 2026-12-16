"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  FiCheck,
  FiMapPin,
  FiPackage,
  FiTruck,
  FiUser,
  FiXCircle,
} from "react-icons/fi";
import type { Order, OrderStatus } from "@/types/domain";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatColorLabel,
  formatDate,
  formatPrice,
  formatSaudiCity,
  formatSaudiRegion,
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
  getOrderCustomerName,
  getOrderPaymentLabel,
  getOrderRejectionReason,
} from "@/lib/formatters";
import { ORDER_STATUS_BADGE_MAP } from "@/modules/admin/admin-helpers";
import { ordersRepository } from "@/repositories/orders-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

interface AdminOrderModalProps {
  order: Order | null;
  onClose: () => void;
  onUpdated: (updated: Order) => void;
}

export function AdminOrderModal({
  order,
  onClose,
  onUpdated,
}: AdminOrderModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const bumpRevision = useAdminStore((s) => s.bumpRevision);
  const reasonId = React.useId();

  const [reasonByOrderId, setReasonByOrderId] = React.useState<
    Record<string, string>
  >({});
  const [submitting, setSubmitting] = React.useState(false);

  const rejectionReason = order
    ? (reasonByOrderId[order.id] ?? getOrderRejectionReason(order, locale))
    : "";

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!order) return;
    setSubmitting(true);
    try {
      const res = await ordersRepository.updateOrderStatus(
        order.id,
        nextStatus,
        nextStatus === "Canceled"
          ? rejectionReason.trim() ||
              (locale === "ar"
                ? "تم الإلغاء من قبل الإدارة قبل الشحن"
                : "Rejected/canceled by Admin before shipping")
          : undefined
      );
      if (!res.ok) {
        toast.error(t.admin.orders.cancelBlockedNotice);
        return;
      }
      toast.success(
        nextStatus === "Canceled"
          ? t.admin.orders.rejectedToast
          : t.admin.orders.statusUpdatedToast
      );
      bumpRevision();
      onUpdated(res.order);
    } finally {
      setSubmitting(false);
    }
  };

  const canCancel =
    order?.status === "Pending" || order?.status === "Processing";

  return (
    <Dialog
      open={Boolean(order)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5 pe-8">
            <DialogTitle className="text-lg font-bold">
              {order?.reference} — {t.admin.orders.modalTitle}
            </DialogTitle>
            {order ? (
              <Badge className={ORDER_STATUS_BADGE_MAP[order.status]}>
                {t.account.orders.statusLabels[order.status]}
              </Badge>
            ) : null}
          </div>
          {order ? (
            <DialogDescription>
              {formatDate(order.createdAt, locale)} ·{" "}
              {getOrderPaymentLabel(order, locale)}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {order ? (
          <div className="flex flex-col gap-5 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-tile p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <FiUser className="size-3.5" aria-hidden="true" />
                  <span>{t.admin.orders.customerInfoHeading}</span>
                </p>
                <p className="font-semibold text-foreground">
                  {getOrderCustomerName(order, locale)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {order.customerEmail}
                </p>
                <p className="text-xs text-muted-foreground" dir="ltr">
                  {order.customerPhone}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-tile p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <FiMapPin className="size-3.5" aria-hidden="true" />
                  <span>{t.admin.orders.deliveryAddressHeading}</span>
                </p>
                <p className="font-semibold text-foreground">
                  {getAddressFullName(order.shippingAddress, locale)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {getAddressBuilding(order.shippingAddress, locale)},{" "}
                  {getAddressStreet(order.shippingAddress, locale)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatSaudiCity(order.shippingAddress.city, locale)},{" "}
                  {formatSaudiRegion(order.shippingAddress.region, locale)}{" "}
                  {order.shippingAddress.postalCode}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <FiPackage className="size-3.5" aria-hidden="true" />
                <span>{t.admin.orders.lineItemsHeading}</span>
              </p>

              <div className="flex flex-col divide-y divide-border rounded-xl border border-border">
                {order.items.map((item) => (
                  <div
                    key={`${item.productId}::${item.variantId}`}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-surface-tile p-1">
                        <img
                          src={resolveAssetUrl(item.image)}
                          alt={item.productName[locale]}
                          width={40}
                          height={40}
                          className="size-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {item.productName[locale]}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.brand} · {formatColorLabel(item.color, locale)}{" "}
                          / {item.size} · {t.admin.orders.unitPriceCol}:{" "}
                          {formatPrice(item.unitPrice, locale)} ×{" "}
                          {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-foreground tabular-nums">
                      {formatPrice(item.lineTotal, locale)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-tile p-3.5 text-xs">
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
                    {t.cart.discountLabel}
                    {order.discountCode ? ` (${order.discountCode})` : ""}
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
              <Separator className="my-1" />
              <div className="flex justify-between text-sm font-bold text-foreground">
                <span>{t.cart.grandTotalLabel}</span>
                <span className="tabular-nums">
                  {formatPrice(order.total, locale)}
                </span>
              </div>
            </div>

            {canCancel ? (
              <Field>
                <FieldLabel htmlFor={reasonId}>
                  {t.admin.orders.rejectionReasonLabel}
                </FieldLabel>
                <Input
                  id={reasonId}
                  name="rejectionReason"
                  autoComplete="off"
                  value={rejectionReason}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReasonByOrderId((prev) => ({
                      ...prev,
                      [order.id]: val,
                    }));
                  }}
                  placeholder={t.admin.orders.rejectionPlaceholder}
                />
              </Field>
            ) : order.rejectionReason || order.rejectionReasonLocalized ? (
              <Alert variant="destructive">
                <AlertDescription>
                  {getOrderRejectionReason(order, locale)}
                </AlertDescription>
              </Alert>
            ) : null}

            {!canCancel && order.status !== "Canceled" ? (
              <Alert>
                <AlertDescription>
                  {t.admin.orders.cancelBlockedNotice}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>
        ) : null}

        {order ? (
          <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {order.status === "Pending" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleStatusChange("Processing")}
                  >
                    {submitting ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <FiCheck data-icon="inline-start" aria-hidden="true" />
                    )}
                    {t.admin.orders.acceptOrder}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleStatusChange("Canceled")}
                  >
                    <FiXCircle data-icon="inline-start" aria-hidden="true" />
                    {t.admin.orders.rejectOrder}
                  </Button>
                </>
              ) : null}

              {order.status === "Processing" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleStatusChange("Shipping")}
                  >
                    <FiTruck data-icon="inline-start" aria-hidden="true" />
                    {t.admin.orders.markShipping}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleStatusChange("Canceled")}
                  >
                    <FiXCircle data-icon="inline-start" aria-hidden="true" />
                    {t.admin.orders.cancelOrder}
                  </Button>
                </>
              ) : null}

              {order.status === "Shipping" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={submitting}
                    onClick={() => void handleStatusChange("Delivered")}
                  >
                    <FiCheck data-icon="inline-start" aria-hidden="true" />
                    {t.admin.orders.markDelivered}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled
                    title={t.admin.orders.cancelBlockedNotice}
                  >
                    <FiXCircle data-icon="inline-start" aria-hidden="true" />
                    {t.admin.orders.cancelOrder}
                  </Button>
                </>
              ) : null}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.close}
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
