"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiDownload } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/dictionaries";
import { downloadCsv } from "@/modules/admin/admin-helpers";
import {
  OrderStatusChart,
  type SalesSeriesPoint,
} from "@/modules/admin/order-status-chart";
import { OverviewKpis } from "@/modules/admin/overview-kpis";
import {
  RegionalSalesCard,
  type RegionalSalesItem,
} from "@/modules/admin/regional-sales-card";
import {
  TopSellingProductsCard,
  type TopSellingProductRow,
} from "@/modules/admin/top-selling-products-card";
import { catalogRepository } from "@/repositories/catalog-repository";
import { ordersRepository } from "@/repositories/orders-repository";
import { usersRepository } from "@/repositories/users-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

export default function AdminOverviewPage() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const timeframe = useAdminStore((s) => s.timeframe);
  const setTimeframe = useAdminStore((s) => s.setTimeframe);
  const searchQuery = useAdminStore((s) => s.searchQuery);
  const revision = useAdminStore((s) => s.revision);

  const [products, setProducts] = React.useState<Product[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [customersCount, setCustomersCount] = React.useState(0);
  const [series, setSeries] = React.useState<SalesSeriesPoint[]>([]);
  const [regionalSales, setRegionalSales] = React.useState<RegionalSalesItem[]>(
    []
  );
  const [topProducts, setTopProducts] = React.useState<TopSellingProductRow[]>(
    []
  );
  const [kpis, setKpis] = React.useState({
    totalRevenue: 0,
    totalOrders: 0,
    unitsSold: 0,
  });

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      ordersRepository.getSalesMetrics(),
      ordersRepository.getSalesTimeSeries(timeframe, locale),
      catalogRepository.listProducts(),
      catalogRepository.listCategories(),
      usersRepository.listUsers(),
    ]).then(([metrics, chartSeries, productList, categoryList, userList]) => {
      if (!active) return;
      setKpis({
        totalRevenue: metrics.totalRevenue,
        totalOrders: metrics.totalOrders,
        unitsSold: metrics.unitsSold,
      });
      setRegionalSales(metrics.regionalSales);
      setTopProducts(metrics.topProducts);
      setSeries(chartSeries);
      setProducts(productList);
      setCategories(categoryList);
      setCustomersCount(userList.length);
    });
    return () => {
      active = false;
    };
  }, [locale, revision, timeframe]);

  const productMap = React.useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );
  const categoryBySlug = React.useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const handleExport = () => {
    downloadCsv(
      "uneed-top-selling-products.csv",
      [
        t.admin.overview.productIdCol,
        t.admin.overview.productCol,
        t.admin.overview.categoryCol,
        t.admin.overview.unitsCol,
        t.admin.overview.revenueCol,
      ],
      topProducts.map((row) => {
        const prod = productMap.get(row.productId);
        const cat = prod ? categoryBySlug.get(prod.categoryId) : undefined;
        return [
          row.productId,
          row.name[locale],
          cat ? cat.name[locale] : prod?.categoryId ?? "",
          row.unitsSold,
          row.revenue.toFixed(2),
        ];
      })
    );
    toast.success(t.admin.overview.exportedToast);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.admin.overview.title}
        </h1>
        <div className="flex items-center gap-2.5">
          <Badge variant="outline" className="h-9 rounded-lg border-border px-3">
            {t.admin.overview.periodBadge}
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExport}
          >
            <FiDownload data-icon="inline-start" aria-hidden="true" />
            <span>{t.admin.overview.exportCsv}</span>
          </Button>
        </div>
      </div>

      <OverviewKpis
        totalRevenue={kpis.totalRevenue}
        totalOrders={kpis.totalOrders}
        unitsSold={kpis.unitsSold}
        customersCount={customersCount}
      />

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <OrderStatusChart
            data={series}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
          />
        </div>
        <div className="xl:col-span-5">
          <RegionalSalesCard regionalSales={regionalSales} />
        </div>
      </div>

      <TopSellingProductsCard
        topProducts={topProducts}
        products={products}
        categories={categories}
        searchQuery={searchQuery}
      />
    </div>
  );
}
