"use client";

import * as React from "react";
import { toast } from "sonner";
import type { Locale, StoreConfig } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { getDictionary } from "@/dictionaries";
import { formatPrice } from "@/lib/formatters";
import { usersRepository } from "@/repositories/users-repository";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";

const EMPTY_STORE_CONFIG: StoreConfig = {
  currency: "SAR",
  deliveryCharge: 0,
  freeShippingThreshold: 0,
  coupons: [],
  dealBannerEndsAt: "",
};

export function AdminSettingsView() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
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

  const user = useAuthStore((s) => s.user);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  const handleLanguageChange = async (nextLocale: Locale) => {
    setLocale(nextLocale);
    if (user) {
      await usersRepository.updateSettings(user.id, { language: nextLocale });
      await refreshUser();
    }
    toast.success(t.admin.settings.savedToast);
  };

  const handleToggle = async (
    key: "twoFactorEnabled" | "emailNotifications",
    value: boolean
  ) => {
    if (!user) return;
    await usersRepository.updateSettings(user.id, { [key]: value });
    await refreshUser();
    toast.success(t.admin.settings.savedToast);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {t.admin.settings.title}
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="text-base font-bold">
              {t.admin.settings.storeProfileTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {t.admin.settings.storeNameLabel}
              </span>
              <span className="font-semibold text-foreground">
                {t.common.brandName}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {t.admin.settings.supportEmailLabel}
              </span>
              <span className="font-semibold text-foreground">
                {t.footer.email}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {t.admin.settings.currencyLabel}
              </span>
              <Badge variant="outline">{config.currency}</Badge>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {t.admin.settings.deliveryFeeLabel}
              </span>
              <span className="font-bold tabular-nums">
                {formatPrice(config.deliveryCharge, locale)}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                {t.admin.settings.freeThresholdLabel}
              </span>
              <span className="font-bold tabular-nums">
                {formatPrice(config.freeShippingThreshold, locale)}
              </span>
            </div>
            <Separator />
            <div className="flex flex-col gap-2">
              <span className="text-muted-foreground">
                {t.admin.settings.promoCodesTitle}
              </span>
              <div className="flex flex-wrap gap-2">
                {config.coupons.map((coupon) => (
                  <Badge key={coupon.code} variant="secondary" className="gap-1.5">
                    <span className="font-mono font-bold">{coupon.code}</span>
                    <span className="text-muted-foreground">
                      ({coupon.type === "fixed"
                        ? formatPrice(coupon.value, locale)
                        : `${coupon.value}%`})
                    </span>
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="text-base font-bold">
              {t.admin.settings.adminPrefsTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t.admin.settings.languageTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.admin.settings.languageDesc}
                </p>
              </div>
              <Select
                value={locale}
                onValueChange={(v) => void handleLanguageChange(v as Locale)}
              >
                <SelectTrigger size="sm" className="h-10 w-full rounded-xl border-border pe-8 text-sm sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ar">العربية (RTL)</SelectItem>
                    <SelectItem value="en">English (LTR)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t.admin.settings.twoFactorTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.admin.settings.twoFactorDesc}
                </p>
              </div>
              <Switch
                checked={Boolean(user?.settings.twoFactorEnabled)}
                onCheckedChange={(checked) =>
                  void handleToggle("twoFactorEnabled", checked)
                }
                aria-label={t.admin.settings.twoFactorTitle}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t.admin.settings.emailAlertsTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.admin.settings.emailAlertsDesc}
                </p>
              </div>
              <Switch
                checked={Boolean(user?.settings.emailNotifications)}
                onCheckedChange={(checked) =>
                  void handleToggle("emailNotifications", checked)
                }
                aria-label={t.admin.settings.emailAlertsTitle}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
