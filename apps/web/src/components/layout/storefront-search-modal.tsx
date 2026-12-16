"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowRight, FiSearch } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice } from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { SearchCommandShell } from "@/components/ui/search-command-shell";

interface StorefrontSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StorefrontSearchModal({
  open,
  onOpenChange,
}: StorefrontSearchModalProps) {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Product[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(false);

  const trimmed = query.trim();

  React.useEffect(() => {
    if (!open || categories.length > 0) return;
    let active = true;
    void catalogRepository
      .listCategories()
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, categories.length]);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!trimmed) {
        setResults([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      void catalogRepository.listProducts({ query: trimmed }).then((list) => {
        if (!active) return;
        setResults(list.slice(0, 6));
        setLoading(false);
      });
    }, 80);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, trimmed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenChange(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  const navigateAndClose = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <SearchCommandShell
      open={open}
      onOpenChange={onOpenChange}
      query={query}
      onQueryChange={setQuery}
      placeholder={t.nav.searchPlaceholder}
      titleLabel={t.nav.searchLabel}
      onSubmit={handleSubmit}
      footer={
        trimmed ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {t.shop.showingResults
                .replace("{count}", String(results.length))
                .replace("{total}", String(results.length))}
            </span>
            <Link
              href={`/shop?q=${encodeURIComponent(trimmed)}`}
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:underline"
            >
              <span>{t.nav.searchViewAllResults}</span>
              <FiArrowRight
                className="size-3.5 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : undefined
      }
    >
      {!trimmed ? (
        <div className="flex flex-col gap-4">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t.nav.popularSearches}
          </p>
          <div className="flex flex-wrap gap-2">
            {categories.slice(0, 8).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigateAndClose(`/shop?category=${cat.slug}`)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-tile px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-neutral-100"
              >
                <FiSearch
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>{cat.name[locale]}</span>
              </button>
            ))}
          </div>
          <p className="pt-1 text-xs text-muted-foreground">
            {t.nav.searchHint}
          </p>
        </div>
      ) : loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t.common.loading}
        </p>
      ) : results.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t.nav.searchNoResults}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {results.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              onClick={() => onOpenChange(false)}
              className="flex items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-border hover:bg-surface-tile"
            >
              <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#FBFBFA] p-1.5">
                <img
                  src={resolveAssetUrl(product.images[0])}
                  alt=""
                  className="size-full object-contain"
                />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  {product.brand}
                </span>
                <span className="truncate text-sm font-semibold text-foreground">
                  {product.name[locale]}
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                {formatPrice(product.price, locale)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </SearchCommandShell>
  );
}
