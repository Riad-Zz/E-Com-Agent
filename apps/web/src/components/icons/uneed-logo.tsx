import * as React from "react";
import { cn } from "@/lib/cn";

interface UNeedLogoProps {
  variant?: "dark" | "light";
  showArabicSubtitle?: boolean;
  className?: string;
}

export function UNeedLogo({
  variant = "dark",
  showArabicSubtitle = false,
  className,
}: UNeedLogoProps) {
  const inkClass = variant === "light" ? "text-white" : "text-[#131118]";

  return (
    <span
      dir="ltr"
      translate="no"
      className={cn(
        "inline-flex items-center gap-2.5 select-none",
        inkClass,
        className
      )}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="size-7 shrink-0 sm:size-8"
      >
        <path
          d="M4 6H10.5V20.5C10.5 24.6421 13.8579 28 18 28C22.1421 28 25.5 24.6421 25.5 20.5V6H32V20.5C32 28.232 25.732 34.5 18 34.5C10.268 34.5 4 28.232 4 20.5V6Z"
          fill="currentColor"
        />
        <rect x="14.5" y="6" width="7" height="12" rx="1.5" fill="currentColor" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-xl font-bold tracking-tight sm:text-[1.45rem]">UNeed</span>
        {showArabicSubtitle ? (
          <span className="text-[10px] font-medium opacity-70" dir="rtl">
            يو نيد
          </span>
        ) : null}
      </span>
    </span>
  );
}
