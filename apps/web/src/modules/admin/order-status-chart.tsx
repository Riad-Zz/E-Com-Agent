"use client";

import * as React from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardAction,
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { getDictionary } from "@/dictionaries";
import { formatPrice } from "@/lib/formatters";
import { type AdminTimeframe } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

export interface SalesSeriesPoint {
  key: string;
  label: string;
  totalRevenue: number;
  deliveredRevenue: number;
  ordersCount: number;
  unitsSold: number;
}

interface OrderStatusChartProps {
  data: SalesSeriesPoint[];
  timeframe: AdminTimeframe;
  onTimeframeChange: (next: AdminTimeframe) => void;
  title?: string;
}

export function OrderStatusChart({
  data,
  timeframe,
  onTimeframeChange,
  title,
}: OrderStatusChartProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const gradientPrefix = React.useId().replace(/:/g, "");

  const chartConfig: ChartConfig = {
    totalRevenue: {
      label: t.admin.overview.seriesTotalRevenue,
      color: "#131118",
    },
    deliveredRevenue: {
      label: t.admin.overview.seriesDeliveredRevenue,
      color: "#A3D139",
    },
  };

  return (
    <Card className="flex h-full flex-col border border-border bg-card shadow-none">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:min-h-[82px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-base font-bold text-foreground">
            {title ?? t.admin.overview.chartTitle}
          </CardTitle>
          <div className="mt-1 flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <span className="size-2 rounded-full bg-[#131118]" />
              {t.admin.overview.seriesTotalRevenue}
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-[#A3D139]" />
              {t.admin.overview.seriesDeliveredRevenue}
            </span>
          </div>
        </div>

        <CardAction className="self-start sm:self-center">
          <ToggleGroup
            type="single"
            value={timeframe}
            onValueChange={(val) => {
              if (val === "daily" || val === "weekly" || val === "monthly") {
                onTimeframeChange(val);
              }
            }}
            variant="outline"
            size="sm"
            aria-label={t.admin.overview.chartTitle}
            className="flex-wrap rounded-lg bg-surface-tile p-0.5"
          >
            <ToggleGroupItem
              value="daily"
              className="cursor-pointer px-3 text-xs hover:bg-background hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-[#2b292f] data-[state=on]:hover:text-primary-foreground"
            >
              {t.admin.overview.timeframeDaily}
            </ToggleGroupItem>
            <ToggleGroupItem
              value="weekly"
              className="cursor-pointer px-3 text-xs hover:bg-background hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-[#2b292f] data-[state=on]:hover:text-primary-foreground"
            >
              {t.admin.overview.timeframeWeekly}
            </ToggleGroupItem>
            <ToggleGroupItem
              value="monthly"
              className="cursor-pointer px-3 text-xs hover:bg-background hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-[#2b292f] data-[state=on]:hover:text-primary-foreground"
            >
              {t.admin.overview.timeframeMonthly}
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center pt-5">
        {data.length === 0 ? (
          <div className="flex h-[270px] items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
            {t.admin.overview.emptySalesTitle}
          </div>
        ) : (
          <div dir="ltr" className="w-full">
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[220px] w-full sm:h-[280px]"
            >
              <AreaChart
                data={data}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id={`${gradientPrefix}-total`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#131118" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#131118" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient
                    id={`${gradientPrefix}-delivered`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#A3D139" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#A3D139" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={44}
                  tickFormatter={(value) => `${Number(value)}`}
                />
                <ChartTooltip
                  cursor={{ stroke: "#D0CFD1", strokeDasharray: "4 4" }}
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      formatter={(value, name) => (
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">
                            {name === "totalRevenue"
                              ? t.admin.overview.seriesTotalRevenue
                              : t.admin.overview.seriesDeliveredRevenue}
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatPrice(Number(value), locale)}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="deliveredRevenue"
                  stroke="var(--color-deliveredRevenue)"
                  strokeWidth={2}
                  fill={`url(#${gradientPrefix}-delivered)`}
                />
                <Area
                  type="monotone"
                  dataKey="totalRevenue"
                  stroke="var(--color-totalRevenue)"
                  strokeWidth={2.5}
                  fill={`url(#${gradientPrefix}-total)`}
                />
              </AreaChart>
            </ChartContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
