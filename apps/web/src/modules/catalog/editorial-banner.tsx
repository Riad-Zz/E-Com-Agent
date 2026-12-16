"use client";

import * as React from "react";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { resolveAssetUrl } from "@/lib/assets";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { cn } from "@/lib/cn";

export function EditorialBanner() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <section
      aria-label={t.home.editorialRightTitle}
      className="w-full overflow-hidden rounded-none"
    >
      <div className="grid grid-cols-1 gap-0 md:grid-cols-2">
        {/* Left Panel (Start side in RTL): Street Fashion Outerwear */}
        <div className="group relative h-[230px] overflow-hidden sm:h-[260px] lg:h-[300px]">
          <img
            src={resolveAssetUrl("editorial/editorial-winter-edit.jpg")}
            alt={t.home.editorialKicker}
            loading="lazy"
            className="absolute inset-0 size-full object-cover object-[65%_25%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0",
              locale === "ar"
                ? "bg-gradient-to-l from-black/70 via-black/40 to-transparent"
                : "bg-gradient-to-r from-black/70 via-black/40 to-transparent"
            )}
          />

          <div className="relative z-10 ms-auto flex h-full w-full max-w-[720px] flex-col items-start justify-center gap-1.5 px-6 py-4 text-white sm:gap-2 sm:px-10 lg:px-12">
            <span className="text-[10px] font-semibold tracking-[0.2em] text-white/80 uppercase sm:text-[11px]">
              {t.home.editorialKicker}
            </span>
            <h2 className="max-w-xs text-base font-semibold leading-snug text-white sm:max-w-sm sm:text-xl lg:text-2xl">
              {t.home.editorialTitle}
            </h2>
            <p className="text-xs font-medium text-white/85">
              {t.home.editorialDesc}
            </p>
            <Link
              href="/shop?category=winter-wear"
              className="group/btn mt-1.5 inline-flex h-9 items-center gap-2 rounded-full bg-black/75 px-4 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition-[background-color,transform] duration-200 hover:bg-black active:scale-[0.98]"
            >
              <span>{t.home.editorialCta}</span>
              <FiArrowRight
                className="size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1 rtl:rotate-180 rtl:group-hover/btn:-translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Right Panel (End side in RTL): Atelier Interior Quality */}
        <div className="group relative h-[230px] overflow-hidden sm:h-[260px] lg:h-[300px]">
          <img
            src={resolveAssetUrl("editorial/editorial-atelier-quality.jpg")}
            alt={t.home.editorialRightTitle}
            loading="lazy"
            className="absolute inset-0 size-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-black/40"
          />
          <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1.5 px-6 text-center text-white">
            <h3 className="text-lg font-semibold tracking-tight text-white sm:text-xl lg:text-2xl">
              {t.home.editorialRightTitle}
            </h3>
            <p className="text-xs font-medium text-white/85 sm:text-sm">
              {t.home.editorialRightSubtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
