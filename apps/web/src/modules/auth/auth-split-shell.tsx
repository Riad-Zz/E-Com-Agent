"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowLeft, FiGlobe } from "react-icons/fi";
import { UNeedLogo } from "@/components/icons/uneed-logo";
import { Button } from "@/components/ui/button";
import { resolveAssetUrl } from "@/lib/assets";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";

interface AuthSplitShellProps {
  imagePath: string;
  imageAlt: string;
  backHref?: string;
  children: React.ReactNode;
}

export function AuthSplitShell({
  imagePath,
  imageAlt,
  backHref,
  children,
}: AuthSplitShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const toggleLocale = useLocaleStore((s) => s.toggleLocale);
  const t = getDictionary(locale);

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-12">
      <div className="relative hidden bg-surface-neutral lg:col-span-7 lg:block">
        <img
          src={resolveAssetUrl(imagePath)}
          alt={imageAlt}
          fetchPriority="high"
          className="h-full max-h-dvh w-full object-cover object-top"
        />
        <Link
          href="/"
          aria-label={t.common.brandName}
          className="absolute top-8 start-10 rounded-lg bg-white/80 px-3 py-1.5 backdrop-blur-sm"
        >
          <UNeedLogo />
        </Link>
      </div>

      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-5 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden">
              <UNeedLogo />
            </Link>
            {backHref ? (
              <Button asChild variant="ghost" size="sm">
                <Link href={backHref}>
                  <FiArrowLeft
                    data-icon="inline-start"
                    className="rtl:rotate-180"
                    aria-hidden="true"
                  />
                  {t.common.back}
                </Link>
              </Button>
            ) : null}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLocale}
            className="h-9 rounded-xl border border-border px-3.5 text-xs font-medium whitespace-nowrap"
          >
            <FiGlobe data-icon="inline-start" aria-hidden="true" />
            <span>{t.common.languageToggleLabel}</span>
          </Button>
        </div>

        <div className="mx-auto my-auto w-full max-w-[420px] py-8">
          {children}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {t.footer.copyright}
        </p>
      </div>
    </div>
  );
}
