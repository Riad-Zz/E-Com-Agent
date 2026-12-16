"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiPackage,
  FiSearch,
} from "react-icons/fi";
import type { Order, OrderStatus } from "@/types/domain";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatColorLabel,
  formatDate,
  formatPrice,
  formatSaudiCity,
  getOrderCustomerName,
  getOrderPaymentLabel,
} from "@/lib/formatters";
import {
  downloadCsv,
  ORDER_STATUS_BADGE_MAP,
} from "@/modules/admin/admin-helpers";
import { AdminOrderModal } from "@/modules/admin/admin-order-modal";
import { ordersRepository } from "@/repositories/orders-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

type OrderTab = "active" | "all" | OrderStatus;
type OrderSort = "newest" | "oldest" | "highest";

const PAGE_SIZE = 8;

export function OrdersManagementView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const globalQuery = useAdminStore((s) => s.searchQuery);
  const revision = useAdminStore((s) => s.revision);

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [tab, setTab] = React.useState<OrderTab>("active");
  const [localQuery, setLocalQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<OrderSort>("newest");
  const [page, setPage] = React.useState(1);
  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);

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

  const combinedQuery = (localQuery || globalQuery).trim().toLowerCase();

  const filteredOrders = React.useMemo(() => {
    let list = orders.filter((o) => {
      if (tab === "active") {
        if (
          o.status !== "Pending" &&
          o.status !== "Processing" &&
          o.status !== "Shipping"
        ) {
          return false;
        }
      } else if (tab !== "all" && o.status !== tab) {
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
        o.customerEmail.toLowerCase().includes(combinedQuery) ||
        o.items.some(
          (i) =>
            i.productName.en.toLowerCase().includes(combinedQuery) ||
            i.productName.ar.toLowerCase().includes(combinedQuery)
        )
      );
    });

    list = [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      }
      if (sortBy === "highest") {
        return b.total - a.total;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  }, [combinedQuery, orders, sortBy, tab]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleExport = () => {
    downloadCsv(
      "uneed-orders.csv",
      [
        t.admin.orders.orderIdCol,
        t.admin.orders.customerCol,
        t.admin.orders.dateCol,
        t.admin.orders.paymentCol,
        t.admin.orders.statusCol,
        t.admin.orders.totalCol,
      ],
      filteredOrders.map((o) => [
        o.reference,
        getOrderCustomerName(o, locale),
        o.createdAt,
        getOrderPaymentLabel(o, locale),
        o.status,
        o.total.toFixed(2),
      ])
    );
    toast.success(t.admin.overview.exportedToast);
  };

  const tabItems: Array<{ value: OrderTab; label: string }> = [
    { value: "active", label: t.admin.orders.tabs.active },
    { value: "all", label: t.admin.orders.tabs.all },
    { value: "Pending", label: t.admin.orders.tabs.Pending },
    { value: "Processing", label: t.admin.orders.tabs.Processing },
    { value: "Shipping", label: t.admin.orders.tabs.Shipping },
    { value: "Delivered", label: t.admin.orders.tabs.Delivered },
    { value: "Canceled", label: t.admin.orders.tabs.Canceled },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.admin.orders.title}
        </h1>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExport}
          className="h-10 self-start rounded-xl px-4 text-xs font-medium whitespace-nowrap sm:self-auto sm:text-sm"
        >
          <FiDownload data-icon="inline-start" aria-hidden="true" />
          <span>{t.admin.orders.exportCsv}</span>
        </Button>
      </div>

      <Card className="w-full min-w-0 border border-border bg-card shadow-none">
        <CardHeader className="flex w-full min-w-0 flex-col gap-4 border-b border-border/70 pb-4">
          <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(v as OrderTab);
                setPage(1);
              }}
              className="w-full min-w-0 xl:w-auto xl:max-w-full"
            >
              <div className="no-scrollbar w-full max-w-full min-w-0 overflow-x-auto rounded-xl bg-neutral-100 xl:w-auto">
                <TabsList className="flex h-auto w-max min-w-full flex-nowrap justify-start gap-1 bg-transparent p-1">
                  {tabItems.map((item) => (
                    <TabsTrigger
                      key={item.value}
                      value={item.value}
                      className="flex-none shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[state=inactive]:hover:bg-background/80 data-[state=inactive]:hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs data-[state=active]:hover:bg-[#2b292f] data-[state=active]:hover:text-primary-foreground"
                    >
                      {item.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </Tabs>

            <div className="flex w-full min-w-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center xl:w-auto">
              <InputGroup className="h-10 w-full rounded-xl bg-surface-tile sm:w-64">
                <InputGroupAddon align="inline-start">
                  <FiSearch aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  value={localQuery}
                  onChange={(e) => {
                    setLocalQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t.admin.orders.searchPlaceholder}
                  aria-label={t.admin.orders.searchPlaceholder}
                />
              </InputGroup>

              <Select
                value={sortBy}
                onValueChange={(v) => {
                  setSortBy(v as OrderSort);
                  setPage(1);
                }}
              >
                <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="newest">
                      {t.admin.orders.sortNewest}
                    </SelectItem>
                    <SelectItem value="oldest">
                      {t.admin.orders.sortOldest}
                    </SelectItem>
                    <SelectItem value="highest">
                      {t.admin.orders.sortHighest}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginatedOrders.length === 0 ? (
            <Empty className="min-h-60">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiPackage aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.admin.orders.emptyTitle}</EmptyTitle>
                <EmptyDescription>{t.admin.orders.emptyDesc}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader className="bg-surface-tile">
                <TableRow>
                  <TableHead className="px-4">
                    {t.admin.orders.orderIdCol}
                  </TableHead>
                  <TableHead>{t.admin.orders.customerCol}</TableHead>
                  <TableHead>{t.admin.orders.itemsCol}</TableHead>
                  <TableHead>{t.admin.orders.dateCol}</TableHead>
                  <TableHead>{t.admin.orders.paymentCol}</TableHead>
                  <TableHead>{t.admin.orders.totalCol}</TableHead>
                  <TableHead>{t.admin.orders.statusCol}</TableHead>
                  <TableHead className="px-4 text-end">
                    {t.admin.orders.actionCol}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedOrders.map((order) => {
                  const firstItem = order.items[0];
                  const customerDisplay = getOrderCustomerName(order, locale);
                  const initials = customerDisplay
                    .split(" ")
                    .map((p) => p.slice(0, 1))
                    .join("")
                    .slice(0, 2);

                  return (
                    <TableRow key={order.id}>
                      <TableCell className="px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="cursor-pointer font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {order.reference}
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm">
                            <AvatarFallback>{initials}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {customerDisplay}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {formatSaudiCity(
                                order.shippingAddress.city,
                                locale
                              )}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {firstItem ? (
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="flex max-w-[240px] cursor-pointer items-center gap-2.5 text-start hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-tile p-1">
                              <img
                                src={resolveAssetUrl(firstItem.image)}
                                alt={firstItem.productName[locale]}
                                width={32}
                                height={32}
                                className="size-full object-contain"
                              />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-semibold text-foreground">
                                {firstItem.productName[locale]}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                {formatColorLabel(firstItem.color, locale)} /{" "}
                                {firstItem.size} × {firstItem.quantity}
                                {order.items.length > 1
                                  ? ` · +${order.items.length - 1} ${t.admin.orders.moreItemsSuffix}`
                                  : ""}
                              </span>
                            </span>
                          </button>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(order.createdAt, locale)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {getOrderPaymentLabel(order, locale)}
                      </TableCell>
                      <TableCell className="font-bold tabular-nums">
                        {formatPrice(order.total, locale)}
                      </TableCell>
                      <TableCell>
                        <Badge className={ORDER_STATUS_BADGE_MAP[order.status]}>
                          {t.account.orders.statusLabels[order.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 text-end">
                        <Button
                          type="button"
                          variant="outline"
                          className="h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap"
                          onClick={() => setSelectedOrder(order)}
                        >
                          {t.admin.orders.viewManage}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label={t.shop.previous}
          >
            <FiChevronLeft className="rtl:rotate-180" aria-hidden="true" />
          </Button>
          <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums">
            {currentPage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label={t.shop.next}
          >
            <FiChevronRight className="rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      <AdminOrderModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdated={(updated) => {
          setSelectedOrder(updated);
          void loadOrders();
        }}
      />
    </div>
  );
}
