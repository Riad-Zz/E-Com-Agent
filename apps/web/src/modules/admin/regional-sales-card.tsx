"use client";

import * as React from "react";
import { FiMapPin } from "react-icons/fi";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDictionary } from "@/dictionaries";
import { SaudiDottedMap } from "@/modules/admin/saudi-dotted-map";
import { useLocaleStore } from "@/stores/use-locale-store";

export interface RegionalSalesItem {
  city: string;
  revenue: number;
  orders: number;
}

interface RegionalSalesCardProps {
  regionalSales: RegionalSalesItem[];
}

const DEFAULT_SAUDI_CITIES = ["Riyadh", "Jeddah", "Makkah", "Dammam"];

export function RegionalSalesCard({ regionalSales }: RegionalSalesCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const mergedCities = React.useMemo(() => {
    const map = new Map<string, RegionalSalesItem>();
    for (const city of DEFAULT_SAUDI_CITIES) {
      map.set(city, { city, revenue: 0, orders: 0 });
    }
    for (const item of regionalSales) {
      map.set(item.city, item);
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [regionalSales]);

  return (
    <Card className="flex h-full flex-col border border-border bg-card shadow-none">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/70 pb-4 sm:min-h-[82px]">
        <CardTitle className="text-base font-bold text-foreground">
          {t.admin.overview.regionalTitle}
        </CardTitle>
        <span className="flex size-8 items-center justify-center rounded-lg bg-surface-tile text-foreground">
          <FiMapPin className="size-4" aria-hidden="true" />
        </span>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col pt-5">
        <SaudiDottedMap
          cities={mergedCities}
          ordersSuffix={t.admin.overview.ordersSuffix}
          singularOrderLabel="order"
          fillHeight
        />
      </CardContent>
    </Card>
  );
}
