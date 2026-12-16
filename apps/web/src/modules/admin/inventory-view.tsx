"use client";

import * as React from "react";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import { Cell, Pie, PieChart } from "recharts";
import { toast } from "sonner";
import {
  FiAlertTriangle,
  FiChevronDown,
  FiChevronRight,
  FiDownload,
  FiEdit2,
  FiPackage,
  FiPlus,
  FiSearch,
} from "react-icons/fi";
import type { Category, Product, ProductVariant } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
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
import { resolveAssetUrl } from "@/lib/assets";
import { getProductTotalStock } from "@/lib/formatters";
import { AddProductDialog } from "@/modules/admin/add-product-dialog";
import {
  downloadCsv,
  getStockStatusBadge,
} from "@/modules/admin/admin-helpers";
import { VariantStockEditorDialog } from "@/modules/admin/variant-stock-editor-dialog";
import { catalogRepository } from "@/repositories/catalog-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { cn } from "@/lib/cn";

const DONUT_COLORS = ["#131118", "#A3D139", "#575360", "#B21589", "#A29FA9"];

export function InventoryView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";

  const globalQuery = useAdminStore((s) => s.searchQuery);
  const revision = useAdminStore((s) => s.revision);

  const [products, setProducts] = React.useState<Product[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [localQuery, setLocalQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [stockFilter, setStockFilter] = React.useState("all");
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(
    null
  );
  const [addOpen, setAddOpen] = React.useState(false);

  const loadInventory = React.useCallback(async () => {
    const [prodList, catList] = await Promise.all([
      catalogRepository.listProducts(),
      catalogRepository.listCategories(),
    ]);
    setProducts(prodList);
    setCategories(catList);
  }, []);

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      catalogRepository.listProducts(),
      catalogRepository.listCategories(),
    ]).then(([prodList, catList]) => {
      if (!active) return;
      setProducts(prodList);
      setCategories(catList);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const categoryMap = React.useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const inventoryMetrics = React.useMemo(() => {
    let totalStock = 0;
    let totalVariants = 0;
    let criticalCount = 0;
    let lowCount = 0;
    const categoryTotals = new Map<string, number>();
    const alertRows: Array<{
      product: Product;
      variant: ProductVariant;
    }> = [];

    for (const prod of products) {
      const prodStock = getProductTotalStock(prod);
      totalStock += prodStock;
      totalVariants += prod.variants.length;
      categoryTotals.set(
        prod.categoryId,
        (categoryTotals.get(prod.categoryId) ?? 0) + prodStock
      );

      for (const variant of prod.variants) {
        if (variant.stock <= 0) {
          criticalCount += 1;
          alertRows.push({ product: prod, variant });
        } else if (variant.stock <= 5) {
          lowCount += 1;
          alertRows.push({ product: prod, variant });
        }
      }
    }

    alertRows.sort((a, b) => a.variant.stock - b.variant.stock);

    const topCategories = Array.from(categoryTotals.entries())
      .map(([slug, stock], idx) => ({
        slug,
        name: categoryMap.get(slug)?.name[locale] ?? slug,
        stock,
        fill: DONUT_COLORS[idx % DONUT_COLORS.length],
      }))
      .sort((a, b) => b.stock - a.stock)
      .slice(0, 4);

    const topShare =
      totalStock > 0 && topCategories.length > 0
        ? Math.round(
            (topCategories.reduce((s, c) => s + c.stock, 0) / totalStock) * 100
          )
        : 0;

    return {
      totalStock,
      totalVariants,
      criticalCount,
      lowCount,
      topCategories,
      topShare,
      alertRows: alertRows.slice(0, 4),
      urgentItem: alertRows[0] ?? null,
    };
  }, [categoryMap, locale, products]);

  const combinedQuery = (localQuery || globalQuery).trim().toLowerCase();

  const filteredProducts = React.useMemo(() => {
    return products.filter((prod) => {
      if (categoryFilter !== "all" && prod.categoryId !== categoryFilter) {
        return false;
      }
      const totalStock = getProductTotalStock(prod);
      if (stockFilter === "in_stock" && totalStock <= 5) return false;
      if (stockFilter === "low_stock" && (totalStock === 0 || totalStock > 5)) {
        return false;
      }
      if (stockFilter === "out_of_stock" && totalStock > 0) return false;

      if (!combinedQuery) return true;
      return (
        prod.name.en.toLowerCase().includes(combinedQuery) ||
        prod.name.ar.toLowerCase().includes(combinedQuery) ||
        prod.brand.toLowerCase().includes(combinedQuery) ||
        prod.id.toLowerCase().includes(combinedQuery)
      );
    });
  }, [categoryFilter, combinedQuery, products, stockFilter]);

  const toggleExpand = (productId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleExport = () => {
    downloadCsv(
      "uneed-inventory-variants.csv",
      [
        t.admin.inventory.productIdCol,
        t.admin.inventory.productCol,
        t.admin.inventory.categoryCol,
        t.admin.inventory.colorCol,
        t.admin.inventory.sizeCol,
        t.admin.inventory.stockCol,
      ],
      filteredProducts.flatMap((prod) =>
        prod.variants.map((v) => [
          prod.id,
          prod.name[locale],
          categoryMap.get(prod.categoryId)?.name[locale] ?? prod.categoryId,
          v.colorName[locale],
          v.size,
          v.stock,
        ])
      )
    );
    toast.success(t.admin.overview.exportedToast);
  };

  const donutConfig: ChartConfig = Object.fromEntries(
    inventoryMetrics.topCategories.map((c) => [
      c.slug,
      { label: c.name, color: c.fill },
    ])
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.admin.inventory.title}
        </h1>

        <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button
            type="button"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-10 w-full justify-center rounded-xl px-4 text-xs font-medium whitespace-nowrap sm:w-auto sm:text-sm"
          >
            <FiPlus data-icon="inline-start" aria-hidden="true" />
            <span>{t.admin.inventory.addProductCta}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="h-10 w-full justify-center rounded-xl px-4 text-xs font-medium whitespace-nowrap sm:w-auto sm:text-sm"
          >
            <FiDownload data-icon="inline-start" aria-hidden="true" />
            <span>{t.admin.inventory.exportCsv}</span>
          </Button>
        </div>
      </div>

      {/* Top 2 Summary Cards matching Inventory Management.png re-themed */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="border border-border bg-card shadow-none">
          <CardContent className="grid grid-cols-1 items-center gap-6 pt-5 sm:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-foreground">
                {t.admin.inventory.stockHistoryTitle}
              </p>
              <div className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                <NumberFlow
                  value={inventoryMetrics.totalStock}
                  locales={intlLocale}
                  respectMotionPreference
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0">
              <div className="relative flex size-28 shrink-0 items-center justify-center">
                <ChartContainer
                  config={donutConfig}
                  className="aspect-square size-28"
                >
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Pie
                      data={inventoryMetrics.topCategories}
                      dataKey="stock"
                      nameKey="name"
                      innerRadius={32}
                      outerRadius={48}
                      strokeWidth={2}
                    >
                      {inventoryMetrics.topCategories.map((entry) => (
                        <Cell key={entry.slug} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <span className="pointer-events-none absolute text-xs font-bold text-foreground tabular-nums">
                  {inventoryMetrics.topShare}%
                </span>
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs">
                <p className="font-semibold text-foreground">
                  {t.admin.inventory.topCategoriesTitle}
                </p>
                {inventoryMetrics.topCategories.map((cat) => (
                  <div
                    key={cat.slug}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.fill }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {cat.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardContent className="grid grid-cols-1 gap-6 pt-5 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-3">
              <p className="text-sm font-semibold text-foreground">
                {t.admin.inventory.lowStockAlertsTitle}
              </p>

              {inventoryMetrics.urgentItem ? (
                <div className="flex items-center gap-3 rounded-lg bg-surface-tile p-2.5">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded bg-background p-1">
                    <img
                      src={resolveAssetUrl(
                        inventoryMetrics.urgentItem.product.images[0] ?? ""
                      )}
                      alt={inventoryMetrics.urgentItem.product.name[locale]}
                      width={36}
                      height={36}
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {inventoryMetrics.urgentItem.product.name[locale]}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {inventoryMetrics.urgentItem.variant.colorName[locale]} ·{" "}
                      {inventoryMetrics.urgentItem.variant.size}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[#b92b1d]">
                    <FiAlertTriangle className="size-3.5" aria-hidden="true" />
                    <span>{t.admin.inventory.criticalLabel}</span>
                  </span>
                  <span className="font-bold text-foreground tabular-nums">
                    {inventoryMetrics.criticalCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-status-process-fg">
                    {t.admin.inventory.lowLabel}
                  </span>
                  <span className="font-bold text-foreground tabular-nums">
                    {inventoryMetrics.lowCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-border pt-4 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0">
              <p className="text-xs font-semibold text-muted-foreground">
                {t.admin.inventory.belowSafeTitle}
              </p>
              <div className="flex flex-col gap-2 text-xs">
                {inventoryMetrics.alertRows.length === 0 ? (
                  <p className="text-muted-foreground">
                    {t.admin.topbar.noAlerts}
                  </p>
                ) : (
                  inventoryMetrics.alertRows.map(({ product, variant }) => (
                    <div
                      key={`${product.id}::${variant.id}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-foreground">
                        {product.name[locale]} ({variant.size})
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#b92b1d]">
                        {variant.stock} {t.admin.inventory.unitsSuffix}
                      </span>
                    </div>
                  ))
                )}
              </div>
              {inventoryMetrics.urgentItem ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    setEditingProduct(inventoryMetrics.urgentItem!.product)
                  }
                  className="h-10 w-full justify-center rounded-xl px-4 text-xs font-medium whitespace-nowrap"
                >
                  <FiEdit2 data-icon="inline-start" aria-hidden="true" />
                  <span>{t.admin.inventory.restockNow}</span>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table with expandable per-(color, size) variant rows */}
      <Card className="w-full min-w-0 border border-border bg-card shadow-none">
        <CardHeader className="flex w-full min-w-0 flex-col gap-3 border-b border-border/70 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <CardTitle className="text-base font-bold text-foreground">
            {t.admin.inventory.title}
          </CardTitle>

          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <InputGroup className="h-10 w-full rounded-xl bg-surface-tile sm:w-64">
              <InputGroupAddon align="inline-start">
                <FiSearch aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder={t.admin.inventory.searchPlaceholder}
                aria-label={t.admin.inventory.searchPlaceholder}
              />
            </InputGroup>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-40">
                  <SelectValue placeholder={t.admin.overview.filterAllCategories} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">
                      {t.admin.overview.filterAllCategories}
                    </SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.slug}>
                        {cat.name[locale]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select value={stockFilter} onValueChange={setStockFilter}>
                <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-36">
                  <SelectValue placeholder={t.admin.inventory.filterAll} />
                </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">
                    {t.admin.inventory.filterAll}
                  </SelectItem>
                  <SelectItem value="in_stock">{t.common.inStock}</SelectItem>
                  <SelectItem value="low_stock">{t.common.lowStock}</SelectItem>
                  <SelectItem value="out_of_stock">
                    {t.common.outOfStock}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredProducts.length === 0 ? (
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiPackage aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.admin.inventory.emptyTitle}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader className="bg-surface-tile">
                <TableRow>
                  <TableHead className="w-10 px-3" />
                  <TableHead>{t.admin.inventory.productIdCol}</TableHead>
                  <TableHead>{t.admin.inventory.productCol}</TableHead>
                  <TableHead>{t.admin.inventory.categoryCol}</TableHead>
                  <TableHead>{t.admin.inventory.stockCol}</TableHead>
                  <TableHead>{t.admin.inventory.statusCol}</TableHead>
                  <TableHead className="px-4 text-end">
                    {t.admin.inventory.actionsCol}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => {
                  const totalStock = getProductTotalStock(product);
                  const badge = getStockStatusBadge(totalStock, t);
                  const expanded = expandedIds.has(product.id);
                  const catName =
                    categoryMap.get(product.categoryId)?.name[locale] ??
                    product.categoryId;

                  return (
                    <React.Fragment key={product.id}>
                      <TableRow>
                        <TableCell className="px-3">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-expanded={expanded}
                            aria-label={
                              expanded
                                ? t.admin.inventory.collapseVariants
                                : t.admin.inventory.expandVariants
                            }
                            onClick={() => toggleExpand(product.id)}
                          >
                            {expanded ? (
                              <FiChevronDown aria-hidden="true" />
                            ) : (
                              <FiChevronRight
                                className="rtl:rotate-180"
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          #{product.id.toUpperCase()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-tile p-1">
                              <img
                                src={resolveAssetUrl(product.images[0] ?? "")}
                                alt={product.name[locale]}
                                width={36}
                                height={36}
                                className="size-full object-contain"
                              />
                            </span>
                            <div className="min-w-0">
                              <Link
                                href={`/products/${product.slug}`}
                                className="block max-w-[220px] truncate text-sm font-semibold text-foreground hover:underline"
                              >
                                {product.name[locale]}
                              </Link>
                              <span className="text-xs text-muted-foreground">
                                {product.brand} · {product.variants.length}{" "}
                                {t.admin.inventory.skuVariantsLabel}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {catName}
                        </TableCell>
                        <TableCell className="font-bold tabular-nums">
                          {totalStock}
                        </TableCell>
                        <TableCell>
                          <Badge className={badge.className}>{badge.label}</Badge>
                        </TableCell>
                        <TableCell className="px-4 text-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingProduct(product)}
                            className="h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap"
                          >
                            <FiEdit2 data-icon="inline-start" aria-hidden="true" />
                            <span>{t.admin.inventory.editStock}</span>
                          </Button>
                        </TableCell>
                      </TableRow>

                      {expanded ? (
                        <TableRow className="bg-surface-tile/60 hover:bg-surface-tile/60">
                          <TableCell colSpan={7} className="px-6 py-4">
                            <div className="flex flex-col gap-2">
                              <p className="text-xs font-semibold text-muted-foreground">
                                {t.admin.inventory.variantsHeading}
                              </p>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {product.variants.map((variant) => {
                                  const vBadge = getStockStatusBadge(
                                    variant.stock,
                                    t
                                  );
                                  return (
                                    <div
                                      key={variant.id}
                                      className={cn(
                                        "flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                                      )}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span
                                          className="size-3.5 rounded-full border border-black/15"
                                          style={{
                                            backgroundColor: variant.colorHex,
                                          }}
                                          aria-hidden="true"
                                        />
                                        <span className="font-medium text-foreground">
                                          {variant.colorName[locale]} ·{" "}
                                          {variant.size}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold tabular-nums">
                                          {variant.stock}
                                        </span>
                                        <Badge className={vBadge.className}>
                                          {vBadge.label}
                                        </Badge>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <VariantStockEditorDialog
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSaved={() => {
          setEditingProduct(null);
          void loadInventory();
        }}
      />

      <AddProductDialog
        open={addOpen}
        categories={categories}
        onClose={() => setAddOpen(false)}
        onCreated={() => {
          setAddOpen(false);
          void loadInventory();
        }}
      />
    </div>
  );
}
