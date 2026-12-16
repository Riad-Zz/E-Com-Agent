"use client";

import * as React from "react";
import { toast } from "sonner";
import type { Locale, UserSettings } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { usersRepository } from "@/repositories/users-repository";
import { getDictionary } from "@/dictionaries";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export function SettingsPanel() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  if (!user) return null;

  const updateSetting = async <K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K],
    toastLocale?: Locale
  ) => {
    await usersRepository.updateSettings(user.id, { [key]: value });
    await refreshUser();
    const resolvedT = toastLocale ? getDictionary(toastLocale) : t;
    toast.success(resolvedT.account.settings.savedToast);
  };

  return (
    <div className="flex flex-col divide-y divide-border">
      <div className="flex items-center justify-between gap-4 py-5 first:pt-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.appearanceTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.appearanceDesc}
          </span>
        </div>
        <Select value="light" disabled>
          <SelectTrigger size="sm" className="h-10 w-32 shrink-0 rounded-xl pe-8 sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="light">
              {t.account.settings.appearanceLight}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.languageTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.languageDesc}
          </span>
        </div>
        <Select
          value={locale}
          onValueChange={(val) => {
            const next = val as Locale;
            setLocale(next);
            void updateSetting("language", next, next);
          }}
        >
          <SelectTrigger size="sm" className="h-10 w-36 shrink-0 rounded-xl pe-8 sm:w-44" aria-label={t.account.settings.languageTitle}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ar">العربية (السعودية)</SelectItem>
            <SelectItem value="en">English</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.twoFactorTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.twoFactorDesc}
          </span>
        </div>
        <Switch
          checked={user.settings.twoFactorEnabled}
          onCheckedChange={(checked) =>
            void updateSetting("twoFactorEnabled", checked)
          }
          aria-label={t.account.settings.twoFactorTitle}
        />
      </div>

      <div className="flex items-center justify-between gap-4 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.pushTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.pushDesc}
          </span>
        </div>
        <Switch
          checked={user.settings.pushNotifications}
          onCheckedChange={(checked) =>
            void updateSetting("pushNotifications", checked)
          }
          aria-label={t.account.settings.pushTitle}
        />
      </div>

      <div className="flex items-center justify-between gap-4 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.desktopTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.desktopDesc}
          </span>
        </div>
        <Switch
          checked={user.settings.desktopNotifications}
          onCheckedChange={(checked) =>
            void updateSetting("desktopNotifications", checked)
          }
          aria-label={t.account.settings.desktopTitle}
        />
      </div>

      <div className="flex items-center justify-between gap-4 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">
            {t.account.settings.emailTitle}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.account.settings.emailDesc}
          </span>
        </div>
        <Switch
          checked={user.settings.emailNotifications}
          onCheckedChange={(checked) =>
            void updateSetting("emailNotifications", checked)
          }
          aria-label={t.account.settings.emailTitle}
        />
      </div>
    </div>
  );
}
