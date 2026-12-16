"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiPackage, FiSearch, FiSliders } from "react-icons/fi";
import type { Order, OrderItem, OrderStatus } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { ordersRepository } from "@/repositories/orders-repository";
import { formatPrice } from "@/lib/formatters";
import { resolveAssetUrl } from "@/lib/assets";
import { getDictionary } from "@/dictionaries";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OrderDetailModal } from "@/modules/account/order-detail-modal";
import { WriteReviewModal } from "@/modules/account/write-review-modal";

const STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  Pending: "bg-status-process-bg text-status-process-fg",
  Processing: "bg-status-process-bg text-status-process-fg",
  Shipping: "bg-surface-neutral text-foreground",
  Delivered: "bg-status-success-bg text-status-success-fg",
  Canceled: "bg-destructive/15 text-[#b92b1d]",
};

export function OrdersList() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<OrderStatus | "all">(
    "all"
  );
  const [detailOrder, setDetailOrder] = React.useState<Order | null>(null);
  const [reviewItem, setReviewItem] = React.useState<OrderItem | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<Order | null>(null);

  const loadOrders = React.useCallback(async () => {
    if (!user) return;
    const list = await ordersRepository.listOrders({
      userId: user.id,
      status: statusFilter,
      query,
    });
    setOrders(list);
  }, [query, statusFilter, user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    void ordersRepository
      .listOrders({ userId: user.id, status: statusFilter, query })
      .then((list) => {
        if (active) setOrders(list);
      });
    return () => {
      active = false;
    };
  }, [query, statusFilter, user]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !user) return;
    const res = await ordersRepository.cancelCustomerOrder(
      cancelTarget.id,
      user.id
    );
    setCancelTarget(null);
    if (!res.ok) {
      toast.error(t.account.orders.cancelBlockedHint);
      return;
    }
    toast.success(t.account.orders.canceledToast);
    await loadOrders();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="sm:max-w-sm">
          <InputGroupAddon align="inline-start">
            <FiSearch aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.account.orders.searchPlaceholder}
            aria-label={t.account.orders.searchPlaceholder}
          />
        </InputGroup>

        <Select
          value={statusFilter}
          onValueChange={(val) =>
            setStatusFilter(val as OrderStatus | "all")
          }
        >
          <SelectTrigger className="h-10 w-full rounded-xl bg-primary pe-8 text-primary-foreground sm:w-44">
            <FiSliders data-icon="inline-start" aria-hidden="true" />
            <SelectValue placeholder={t.account.orders.filterLabel} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              {t.account.orders.allStatuses}
            </SelectItem>
            <SelectItem value="Pending">
              {t.account.orders.statusLabels.Pending}
            </SelectItem>
            <SelectItem value="Processing">
              {t.account.orders.statusLabels.Processing}
            </SelectItem>
            <SelectItem value="Shipping">
              {t.account.orders.statusLabels.Shipping}
            </SelectItem>
            <SelectItem value="Delivered">
              {t.account.orders.statusLabels.Delivered}
            </SelectItem>
            <SelectItem value="Canceled">
              {t.account.orders.statusLabels.Canceled}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {orders.length === 0 ? (
        <Empty className="min-h-72 border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiPackage aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t.account.orders.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.account.orders.emptyDesc}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {orders.map((order) => {
            const firstItem = order.items[0];
            const canCancel =
              order.status === "Pending" || order.status === "Processing";

            return (
              <article
                key={order.id}
                className="flex flex-col gap-4 py-6 first:pt-2"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    {firstItem ? (
                      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-tile p-1.5">
                        <img
                          src={resolveAssetUrl(firstItem.image)}
                          alt={firstItem.productName[locale]}
                          className="size-full object-contain"
                        />
                      </div>
                    ) : null}
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">
                          {firstItem?.productName[locale] ?? order.reference}
                        </span>
                        {order.items.length > 1 ? (
                          <Badge variant="outline" className="text-[11px]">
                            +{order.items.length - 1}
                          </Badge>
                        ) : null}
                      </div>
                      {firstItem ? (
                        <p className="text-xs text-muted-foreground">
                          {t.product.sizeLabel}: {firstItem.size} ·{" "}
                          {t.account.orders.qtyLabel}: {firstItem.quantity} ·{" "}
                          {order.reference}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 sm:justify-end">
                    <span className="text-sm font-bold text-foreground tabular-nums">
                      {formatPrice(order.total, locale)}
                    </span>

                    <div className="flex min-w-32 flex-col gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailOrder(order)}
                      >
                        {t.account.orders.viewOrder}
                      </Button>

                      {order.status === "Delivered" && firstItem ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setReviewItem(firstItem)}
                        >
                          {t.account.orders.writeReview}
                        </Button>
                      ) : canCancel ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setCancelTarget(order)}
                          className="bg-[var(--status-danger)] text-white hover:opacity-90"
                        >
                          {t.account.orders.cancelOrder}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <Badge className={STATUS_BADGE_MAP[order.status]}>
                    {t.account.orders.statusLabels[order.status]}
                  </Badge>
                  <span className="text-muted-foreground">
                    {t.account.orders.statusMessages[order.status]}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <OrderDetailModal
        order={detailOrder}
        onClose={() => setDetailOrder(null)}
      />

      <WriteReviewModal
        item={reviewItem}
        onClose={() => setReviewItem(null)}
      />

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.account.orders.cancelDialogTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.account.orders.cancelDialogDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmCancel()}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t.account.orders.confirmCancel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
