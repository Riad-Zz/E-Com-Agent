"use client";

import * as React from "react";
import Link from "next/link";
import { FiPackage } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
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
import { formatPrice, getProductTotalStock } from "@/lib/formatters";
import { getStockStatusBadge } from "@/modules/admin/admin-helpers";
import { useLocaleStore } from "@/stores/use-locale-store";

export interface TopSellingProductRow {
  productId: string;
  name: { ar: string; en: string };
  brand: string;
  image: string;
  unitsSold: number;
  revenue: number;
}

interface TopSellingProductsCardProps {
  topProducts: TopSellingProductRow[];
  products: Product[];
  categories: Category[];
  searchQuery: string;
}

export function TopSellingProductsCard({
  topProducts,
  products,
  categories,
  searchQuery,
}: TopSellingProductsCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");

  const productMap = React.useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );
  const categoryBySlug = React.useMemo(
    () => new Map(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const filteredTopProducts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topProducts.filter((item) => {
      const prod = productMap.get(item.productId);
      if (categoryFilter !== "all" && prod?.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.ar.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.productId.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, productMap, searchQuery, topProducts]);

  return (
    <Card className="border border-border bg-card shadow-none">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-bold text-foreground">
          {t.admin.overview.topProductsTitle}
        </CardTitle>
        <CardAction>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-48">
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
        </CardAction>
      </CardHeader>

      <CardContent className="p-0">
        {filteredTopProducts.length === 0 ? (
          <Empty className="min-h-48">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FiPackage aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{t.admin.overview.emptySalesTitle}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader className="bg-surface-tile">
              <TableRow>
                <TableHead className="px-4">
                  {t.admin.overview.productIdCol}
                </TableHead>
                <TableHead>{t.admin.overview.productCol}</TableHead>
                <TableHead>{t.admin.overview.categoryCol}</TableHead>
                <TableHead>{t.admin.overview.unitsCol}</TableHead>
                <TableHead>{t.admin.overview.statusCol}</TableHead>
                <TableHead className="px-4 text-end">
                  {t.admin.overview.revenueCol}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTopProducts.map((row) => {
                const prod = productMap.get(row.productId);
                const cat = prod
                  ? categoryBySlug.get(prod.categoryId)
                  : undefined;
                const totalStock = prod ? getProductTotalStock(prod) : 0;
                const stockBadge = getStockStatusBadge(totalStock, t);

                return (
                  <TableRow key={row.productId}>
                    <TableCell className="px-4 font-mono text-xs text-muted-foreground">
                      #{row.productId.toUpperCase()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-tile p-1">
                          <img
                            src={resolveAssetUrl(row.image)}
                            alt={row.name[locale]}
                            width={32}
                            height={32}
                            className="size-full object-contain"
                          />
                        </span>
                        <div className="min-w-0">
                          {prod ? (
                            <Link
                              href={`/products/${prod.slug}`}
                              className="block truncate text-sm font-semibold text-foreground hover:underline"
                            >
                              {row.name[locale]}
                            </Link>
                          ) : (
                            <span className="block truncate text-sm font-semibold text-foreground">
                              {row.name[locale]}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {row.brand}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {cat ? cat.name[locale] : prod?.categoryId ?? "—"}
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {row.unitsSold}
                    </TableCell>
                    <TableCell>
                      <Badge className={stockBadge.className}>
                        {stockBadge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 text-end font-bold tabular-nums">
                      {formatPrice(row.revenue, locale)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
