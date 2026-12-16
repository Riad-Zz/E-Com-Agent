"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiCheck, FiMapPin, FiPackage, FiTruck } from "react-icons/fi";
import type { Order, StoreConfig } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDictionary } from "@/dictionaries";
import {
  formatPrice,
  formatSaudiCity,
  formatSaudiRegion,
  getOrderCustomerName,
} from "@/lib/formatters";
import { ORDER_STATUS_BADGE_MAP } from "@/modules/admin/admin-helpers";
import {
  SaudiDottedMap,
  type SaudiCityDatum,
} from "@/modules/admin/saudi-dotted-map";
import { ordersRepository } from "@/repositories/orders-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

const DEFAULT_SHIPPING_CITIES = ["Riyadh", "Jeddah", "Makkah", "Dammam"];
const EMPTY_STORE_CONFIG: StoreConfig = {
  currency: "SAR",
  deliveryCharge: 0,
  freeShippingThreshold: 0,
  coupons: [],
  dealBannerEndsAt: "",
};

export function ShippingView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [config, setConfig] = React.useState<StoreConfig>(EMPTY_STORE_CONFIG);

  React.useEffect(() => {
    let active = true;
    void catalogRepository
      .getStoreConfig()
      .then((next) => {
        if (active) setConfig(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const revision = useAdminStore((s) => s.revision);
  const bumpRevision = useAdminStore((s) => s.bumpRevision);
  const [orders, setOrders] = React.useState<Order[]>([]);

  const loadOrders = React.useCallback(async () => {
    const list = await ordersRepository.listOrders();
    setOrders(list);
  }, []);

  React.useEffect(() => {
    let active = true;
    void ordersRepository.listOrders().then((list) => {
      if (active) setOrders(list);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const shippingQueue = React.useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "Processing" ||
          o.status === "Shipping" ||
          o.status === "Delivered"
      ),
    [orders]
  );

  const readyCount = orders.filter((o) => o.status === "Processing").length;
  const transitCount = orders.filter((o) => o.status === "Shipping").length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;

  const cityMapData: SaudiCityDatum[] = React.useMemo(() => {
    const map = new Map<
      string,
      {
        city: string;
        orders: number;
        revenue: number;
        ready: number;
        transit: number;
        delivered: number;
      }
    >();
    for (const city of DEFAULT_SHIPPING_CITIES) {
      map.set(city, {
        city,
        orders: 0,
        revenue: 0,
        ready: 0,
        transit: 0,
        delivered: 0,
      });
    }
    for (const ord of shippingQueue) {
      const city = ord.shippingAddress.city || "Riyadh";
      const existing = map.get(city) ?? {
        city,
        orders: 0,
        revenue: 0,
        ready: 0,
        transit: 0,
        delivered: 0,
      };
      existing.orders += 1;
      existing.revenue += ord.total;
      if (ord.status === "Processing") existing.ready += 1;
      if (ord.status === "Shipping") existing.transit += 1;
      if (ord.status === "Delivered") existing.delivered += 1;
      map.set(city, existing);
    }

    return Array.from(map.values()).map((entry) => {
      const statusBits: string[] = [];
      if (entry.ready > 0) {
        statusBits.push(
          `${entry.ready} ${t.admin.shipping.readyShort}`
        );
      }
      if (entry.transit > 0) {
        statusBits.push(
          `${entry.transit} ${t.admin.shipping.transitShort}`
        );
      }
      if (entry.delivered > 0) {
        statusBits.push(
          `${entry.delivered} ${t.admin.shipping.deliveredShort}`
        );
      }
      const unitLabel =
        locale === "en" && entry.orders === 1
          ? "shipment"
          : t.admin.shipping.shipmentsSuffix;
      const detailLine =
        entry.orders > 0
          ? `${entry.orders} ${unitLabel}${statusBits.length > 0 ? ` · ${statusBits.join(", ")}` : ""} · ${formatPrice(entry.revenue, locale)}`
          : `0 ${t.admin.shipping.shipmentsSuffix} · ${formatPrice(0, locale)}`;

      return {
        city: entry.city,
        orders: entry.orders,
        revenue: entry.revenue,
        detailLine,
      };
    });
  }, [locale, shippingQueue, t.admin.shipping]);

  const handleAdvance = async (
    orderId: string,
    nextStatus: "Shipping" | "Delivered"
  ) => {
    const res = await ordersRepository.updateOrderStatus(orderId, nextStatus);
    if (res.ok) {
      toast.success(t.admin.shipping.updatedToast);
      bumpRevision();
      await loadOrders();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {t.admin.shipping.title}
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="w-full min-w-0 border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.shipping.readyToShip}
            </CardTitle>
            <FiPackage className="size-4 text-status-process-fg" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {readyCount}
          </CardContent>
        </Card>

        <Card className="w-full min-w-0 border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.shipping.inTransit}
            </CardTitle>
            <FiTruck className="size-4 text-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {transitCount}
          </CardContent>
        </Card>

        <Card className="w-full min-w-0 border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.shipping.deliveredCount}
            </CardTitle>
            <FiCheck className="size-4 text-status-success-fg" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {deliveredCount}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
        <Card className="flex h-full flex-col border border-border bg-card shadow-none xl:col-span-7">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <FiMapPin className="size-4" aria-hidden="true" />
              <span>{t.admin.shipping.regionalHubsTitle}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col pt-4">
            <SaudiDottedMap
              cities={cityMapData}
              ordersSuffix={t.admin.shipping.shipmentsSuffix}
              singularOrderLabel="shipment"
              fillHeight
            />
          </CardContent>
        </Card>

        <Card className="flex h-full flex-col border border-border bg-card shadow-none xl:col-span-5">
          <CardHeader className="border-b border-border/70 pb-3">
            <CardTitle className="text-base font-bold">
              {t.admin.shipping.deliveryRulesTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid flex-1 grid-cols-1 content-center gap-4 pt-4 text-sm sm:grid-cols-2 xl:grid-cols-1">
            <div className="rounded-lg bg-surface-tile p-4">
              <p className="text-xs text-muted-foreground">
                {t.admin.shipping.standardFeeLabel}
              </p>
              <p className="mt-1.5 text-lg font-bold text-foreground tabular-nums">
                {formatPrice(config.deliveryCharge, locale)}
              </p>
            </div>
            <div className="rounded-lg bg-surface-tile p-4">
              <p className="text-xs text-muted-foreground">
                {t.admin.shipping.freeThresholdLabel}
              </p>
              <p className="mt-1.5 text-lg font-bold text-foreground tabular-nums">
                {formatPrice(config.freeShippingThreshold, locale)}
              </p>
            </div>
            <div className="rounded-lg bg-surface-tile p-4 sm:col-span-2 xl:col-span-1">
              <p className="text-xs text-muted-foreground">
                {t.admin.shipping.activeQueueTotalLabel}
              </p>
              <p className="mt-1.5 text-lg font-bold text-foreground tabular-nums">
                {shippingQueue.length} {t.admin.shipping.shipmentsSuffix}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="w-full min-w-0 border border-border bg-card shadow-none">
        <CardContent className="p-0">
          {shippingQueue.length === 0 ? (
            <Empty className="min-h-52">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiTruck aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.admin.shipping.emptyTitle}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader className="bg-surface-tile">
                <TableRow>
                  <TableHead className="px-4">
                    {t.admin.shipping.orderCol}
                  </TableHead>
                  <TableHead>{t.admin.shipping.customerCol}</TableHead>
                  <TableHead>{t.admin.shipping.destinationCol}</TableHead>
                  <TableHead>{t.admin.shipping.statusCol}</TableHead>
                  <TableHead className="px-4 text-end">
                    {t.admin.shipping.actionCol}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shippingQueue.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="px-4 font-semibold">
                      {order.reference}
                    </TableCell>
                    <TableCell>{getOrderCustomerName(order, locale)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatSaudiCity(order.shippingAddress.city, locale)},{" "}
                      {formatSaudiRegion(order.shippingAddress.region, locale)}
                    </TableCell>
                    <TableCell>
                      <Badge className={ORDER_STATUS_BADGE_MAP[order.status]}>
                        {t.account.orders.statusLabels[order.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-end">
                      {order.status === "Processing" ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            void handleAdvance(order.id, "Shipping")
                          }
                          className="h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap"
                        >
                          {t.admin.shipping.dispatchAction}
                        </Button>
                      ) : order.status === "Shipping" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void handleAdvance(order.id, "Delivered")
                          }
                          className="h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap"
                        >
                          {t.admin.shipping.deliverAction}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {t.account.orders.statusLabels.Delivered}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
