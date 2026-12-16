"use client";

import * as React from "react";
import { FiSearch, FiX } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { cn } from "@/lib/cn";

interface SearchCommandShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (q: string) => void;
  placeholder: string;
  titleLabel: string;
  onSubmit?: (e: React.FormEvent) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared accessible search command overlay used by both Storefront and Admin headers.
 */
export function SearchCommandShell({
  open,
  onOpenChange,
  query,
  onQueryChange,
  placeholder,
  titleLabel,
  onSubmit,
  children,
  footer,
}: SearchCommandShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const dir = useLocaleStore((s) => s.dir);
  const t = getDictionary(locale);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titleLabel}
      dir={dir}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-24"
      onClick={() => onOpenChange(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_24px_64px_rgba(0,0,0,0.18)]"
      >
        <form
          onSubmit={(e) => {
            if (onSubmit) {
              onSubmit(e);
            } else {
              e.preventDefault();
            }
          }}
          className="flex items-center gap-2 border-b border-border/70 px-3 py-2.5 sm:px-4"
        >
          <FiSearch
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            data-lpignore="true"
            autoComplete="off"
            className={cn(
              "h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:text-base",
              "[&::-webkit-search-cancel-button]:hidden"
            )}
          />
          {query.trim().length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              aria-label={t.nav.clearSearch}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-neutral-100 hover:text-foreground"
            >
              <FiX className="size-4" aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={t.common.close}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-neutral-100 hover:text-foreground"
          >
            <span className="hidden sm:inline">Esc</span>
            <FiX className="size-4 sm:hidden" aria-hidden="true" />
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">{children}</div>

        {footer ? (
          <div className="border-t border-border/70 bg-surface-tile px-4 py-2.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
