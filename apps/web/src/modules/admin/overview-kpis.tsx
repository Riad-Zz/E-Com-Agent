"use client";

import * as React from "react";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import {
  FiArrowUpRight,
  FiDollarSign,
  FiPackage,
  FiShoppingBag,
  FiUsers,
} from "react-icons/fi";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDictionary } from "@/dictionaries";
import { useLocaleStore } from "@/stores/use-locale-store";

interface OverviewKpisProps {
  totalRevenue: number;
  totalOrders: number;
  unitsSold: number;
  customersCount: number;
}

export function OverviewKpis({
  totalRevenue,
  totalOrders,
  unitsSold,
  customersCount,
}: OverviewKpisProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const intlLocale = locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA";

  const cards = [
    {
      id: "revenue",
      title: t.admin.overview.kpis.totalRevenue,
      value: totalRevenue,
      isCurrency: true,
      badge: "+12.4%",
      badgeClass: "bg-status-success-bg text-status-success-fg",
      href: "/admin/transactions",
      Icon: FiDollarSign,
    },
    {
      id: "orders",
      title: t.admin.overview.kpis.totalOrders,
      value: totalOrders,
      isCurrency: false,
      badge: t.admin.overview.periodBadge,
      badgeClass: "bg-surface-neutral text-foreground",
      href: "/admin/orders",
      Icon: FiShoppingBag,
    },
    {
      id: "units",
      title: t.admin.overview.kpis.unitsSold,
      value: unitsSold,
      isCurrency: false,
      badge: "+8.2%",
      badgeClass: "bg-status-success-bg text-status-success-fg",
      href: "/admin/inventory",
      Icon: FiPackage,
    },
    {
      id: "customers",
      title: t.admin.overview.kpis.customers,
      value: customersCount,
      isCurrency: false,
      badge: "SA",
      badgeClass: "bg-[#edf6d7] text-[#35530e]",
      href: "/admin/users",
      Icon: FiUsers,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ id, title, value, isCurrency, badge, badgeClass, href, Icon }) => (
        <Card
          key={id}
          className="border border-border bg-card shadow-none uneed-hover-card"
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-1">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-md bg-surface-tile text-foreground">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span>{title}</span>
            </CardTitle>
            <Link
              href={href}
              aria-label={title}
              className="flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-150 hover:bg-surface-tile hover:text-foreground"
            >
              <FiArrowUpRight className="size-3.5 rtl:rotate-270" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[1.65rem]">
                <NumberFlow
                  value={value}
                  locales={intlLocale}
                  respectMotionPreference
                  format={
                    isCurrency
                      ? {
                          style: "currency",
                          currency: "SAR",
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }
                      : undefined
                  }
                />
              </span>
              <Badge className={badgeClass}>{badge}</Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
