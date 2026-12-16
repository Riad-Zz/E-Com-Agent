"use client";

import * as React from "react";
import { FiCheckCircle, FiClock, FiCreditCard, FiSearch, FiXCircle } from "react-icons/fi";
import type { Order, PaymentMethodType } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDictionary } from "@/dictionaries";
import {
  formatDate,
  formatPrice,
  getOrderCustomerName,
  getOrderPaymentLabel,
} from "@/lib/formatters";
import { ordersRepository } from "@/repositories/orders-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

export function TransactionsView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const globalQuery = useAdminStore((s) => s.searchQuery);
  const revision = useAdminStore((s) => s.revision);

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [methodFilter, setMethodFilter] = React.useState<"all" | PaymentMethodType>("all");
  const [localQuery, setLocalQuery] = React.useState("");

  React.useEffect(() => {
    void ordersRepository.listOrders().then(setOrders);
  }, [revision]);

  const metrics = React.useMemo(() => {
    let settled = 0;
    let pendingCod = 0;
    let refunded = 0;
    for (const o of orders) {
      if (o.status === "Canceled") {
        refunded += o.total;
      } else if (o.paymentMethod === "cod" && o.status !== "Delivered") {
        pendingCod += o.total;
      } else {
        settled += o.total;
      }
    }
    return { settled, pendingCod, refunded };
  }, [orders]);

  const combinedQuery = (localQuery || globalQuery).trim().toLowerCase();

  const filtered = React.useMemo(() => {
    return orders.filter((o) => {
      if (methodFilter !== "all" && o.paymentMethod !== methodFilter) {
        return false;
      }
      if (!combinedQuery) return true;
      return (
        o.reference.toLowerCase().includes(combinedQuery) ||
        o.customerName.toLowerCase().includes(combinedQuery) ||
        (o.customerNameLocalized?.en.toLowerCase().includes(combinedQuery) ??
          false) ||
        (o.customerNameLocalized?.ar.toLowerCase().includes(combinedQuery) ??
          false) ||
        o.paymentLabel.toLowerCase().includes(combinedQuery)
      );
    });
  }, [combinedQuery, methodFilter, orders]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {t.admin.transactions.title}
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.transactions.settledPayments}
            </CardTitle>
            <FiCheckCircle className="size-4 text-status-success-fg" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {formatPrice(metrics.settled, locale)}
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.transactions.pendingCod}
            </CardTitle>
            <FiClock className="size-4 text-status-process-fg" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {formatPrice(metrics.pendingCod, locale)}
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.transactions.refundedCanceled}
            </CardTitle>
            <FiXCircle className="size-4 text-[#b92b1d]" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {formatPrice(metrics.refunded, locale)}
          </CardContent>
        </Card>
      </div>

      <Card className="w-full min-w-0 border border-border bg-card shadow-none">
        <CardHeader className="flex w-full min-w-0 flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <InputGroup className="h-10 w-full rounded-xl bg-surface-tile sm:w-64">
            <InputGroupAddon align="inline-start">
              <FiSearch aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder={t.admin.orders.searchPlaceholder}
              aria-label={t.admin.orders.searchPlaceholder}
            />
          </InputGroup>

          <Select
            value={methodFilter}
            onValueChange={(v) =>
              setMethodFilter(v as "all" | PaymentMethodType)
            }
          >
            <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">
                  {t.admin.transactions.filterAllMethods}
                </SelectItem>
                <SelectItem value="card">
                  {t.checkout.cardMethodLabel}
                </SelectItem>
                <SelectItem value="apple_pay">
                  {t.checkout.applePayLabel}
                </SelectItem>
                <SelectItem value="google_pay">
                  {t.checkout.googlePayLabel}
                </SelectItem>
                <SelectItem value="cod">{t.checkout.codLabel}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <Empty className="min-h-52">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiCreditCard aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.admin.transactions.emptyTitle}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader className="bg-surface-tile">
                <TableRow>
                  <TableHead className="px-4">
                    {t.admin.transactions.txnIdCol}
                  </TableHead>
                  <TableHead>{t.admin.transactions.orderRefCol}</TableHead>
                  <TableHead>{t.admin.transactions.customerCol}</TableHead>
                  <TableHead>{t.admin.transactions.methodCol}</TableHead>
                  <TableHead>{t.admin.transactions.dateCol}</TableHead>
                  <TableHead>{t.admin.transactions.amountCol}</TableHead>
                  <TableHead className="px-4 text-end">
                    {t.admin.transactions.statusCol}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((order) => {
                  const txnId = order.reference.replace("#UND-", "TXN-");
                  const isCanceled = order.status === "Canceled";
                  const isPendingCod =
                    !isCanceled &&
                    order.paymentMethod === "cod" &&
                    order.status !== "Delivered";

                  return (
                    <TableRow key={order.id}>
                      <TableCell className="px-4 font-mono text-xs text-muted-foreground">
                        {txnId}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {order.reference}
                      </TableCell>
                      <TableCell>{getOrderCustomerName(order, locale)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {getOrderPaymentLabel(order, locale)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(order.createdAt, locale)}
                      </TableCell>
                      <TableCell className="font-bold tabular-nums">
                        {formatPrice(order.total, locale)}
                      </TableCell>
                      <TableCell className="px-4 text-end">
                        <Badge
                          className={
                            isCanceled
                              ? "bg-destructive/15 text-[#b92b1d]"
                              : isPendingCod
                                ? "bg-status-process-bg text-status-process-fg"
                                : "bg-status-success-bg text-status-success-fg"
                          }
                        >
                          {isCanceled
                            ? t.admin.transactions.statusRefunded
                            : isPendingCod
                              ? t.admin.transactions.statusPendingCod
                              : t.admin.transactions.statusPaid}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
