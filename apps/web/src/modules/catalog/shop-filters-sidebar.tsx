"use client";

import * as React from "react";
import { FiChevronDown, FiChevronUp, FiMinus, FiPlus } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { formatPrice } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/cn";

export interface ShopFilterState {
  query: string;
  categorySlug: string;
  subcategorySlug: string;
  minPrice: number;
  maxPrice: number;
  color: string;
  size: string;
  inStockOnly: boolean;
  dealsOnly: boolean;
  sort: "latest" | "price-asc" | "price-desc" | "rating";
}

export const SHOP_MAX_PRICE = 2500;

const COLOR_OPTIONS = [
  { key: "Red", hex: "#E15353", label: { ar: "أحمر / وردي", en: "Red" } },
  { key: "Blue", hex: "#5553E1", label: { ar: "أزرق", en: "Blue" } },
  { key: "Orange", hex: "#E1A053", label: { ar: "برتقالي / بيج", en: "Orange" } },
  { key: "Black", hex: "#131118", label: { ar: "أسود", en: "Black" } },
  { key: "Green", hex: "#A3D139", label: { ar: "أخضر", en: "Green" } },
  { key: "Yellow", hex: "#E1D353", label: { ar: "أصفر", en: "Yellow" } },
];

const SIZE_OPTIONS = ["S", "M", "L", "XL", "XXL", "XXXL", "Regular"];

interface ShopFiltersSidebarProps {
  categories: Category[];
  products: Product[];
  filters: ShopFilterState;
  onChange: (patch: Partial<ShopFilterState>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

function FilterSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between py-1 text-start text-sm font-bold text-foreground"
        aria-expanded={open}
      >
        <span>{title}</span>
        {open ? (
          <FiChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
        ) : (
          <FiChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
        )}
      </button>
      {open ? <div className="flex flex-col gap-2.5">{children}</div> : null}
    </div>
  );
}

export function ShopFiltersSidebar({
  categories,
  products,
  filters,
  onChange,
  onReset,
  hasActiveFilters,
}: ShopFiltersSidebarProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [expandedCats, setExpandedCats] = React.useState<Record<string, boolean>>(() =>
    filters.subcategorySlug && filters.categorySlug !== "all"
      ? { [filters.categorySlug]: true }
      : {}
  );

  const colorCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of COLOR_OPTIONS) {
      map[c.key] = products.filter((p) =>
        p.variants.some((v) => v.color.toLowerCase() === c.key.toLowerCase())
      ).length;
    }
    return map;
  }, [products]);

  const sizeCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const size of SIZE_OPTIONS) {
      map[size] = products.filter((p) =>
        p.variants.some((v) => v.size.toLowerCase() === size.toLowerCase())
      ).length;
    }
    return map;
  }, [products]);

  return (
    <aside className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">
          {t.shop.filtersTitle}
        </h2>
        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {t.shop.clearFilters}
          </Button>
        ) : null}
      </div>

      <FilterSection title={t.shop.categoriesHeading}>
        <div className="flex flex-col gap-2">
          {categories.map((cat) => {
            const isSelected = filters.categorySlug === cat.slug;
            const isSubOpen =
              Boolean(expandedCats[cat.slug]) ||
              (isSelected && Boolean(filters.subcategorySlug));
            return (
              <div key={cat.id} className="flex flex-col gap-1.5">
                <div className="flex min-h-8 items-center justify-between gap-2">
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5 py-1 text-sm text-foreground">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) =>
                        onChange({
                          categorySlug: checked ? cat.slug : "all",
                          subcategorySlug: "",
                        })
                      }
                    />
                    <span className={cn(isSelected && "font-semibold")}>
                      {cat.name[locale]}
                    </span>
                  </label>
                  {cat.subcategories.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCats((prev) => ({
                          ...prev,
                          [cat.slug]: !prev[cat.slug],
                        }))
                      }
                      aria-label={cat.name[locale]}
                      className="flex size-6 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {isSubOpen ? (
                        <FiMinus className="size-3.5" aria-hidden="true" />
                      ) : (
                        <FiPlus className="size-3.5" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}
                </div>

                {isSubOpen && cat.subcategories.length > 0 ? (
                  <div className="flex flex-col gap-1 ps-6">
                    {cat.subcategories.map((sub) => {
                      const activeSub = filters.subcategorySlug === sub.slug;
                      return (
                        <button
                          key={sub.slug}
                          type="button"
                          onClick={() =>
                            onChange({
                              categorySlug: cat.slug,
                              subcategorySlug: activeSub ? "" : sub.slug,
                            })
                          }
                          className={cn(
                            "cursor-pointer py-0.5 text-start text-xs transition-colors hover:text-foreground",
                            activeSub
                              ? "font-semibold text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {sub.name[locale]}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </FilterSection>

      <Separator />

      <FilterSection title={t.shop.priceHeading}>
        <p className="text-xs font-medium text-muted-foreground">
          {formatPrice(filters.minPrice, locale)} –{" "}
          {formatPrice(filters.maxPrice, locale)}
        </p>
        <Slider
          min={0}
          max={SHOP_MAX_PRICE}
          step={25}
          value={[filters.minPrice, filters.maxPrice]}
          onValueChange={(values) => {
            if (Array.isArray(values) && values.length === 2) {
              onChange({ minPrice: values[0], maxPrice: values[1] });
            }
          }}
          aria-label={t.shop.priceHeading}
        />
      </FilterSection>

      <Separator />

      <FilterSection title={t.shop.colorHeading}>
        <div className="flex flex-col gap-2">
          {COLOR_OPTIONS.map((color) => {
            const active =
              filters.color.toLowerCase() === color.key.toLowerCase();
            return (
              <div
                key={color.key}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                  <Checkbox
                    checked={active}
                    onCheckedChange={(checked) =>
                      onChange({ color: checked ? color.key : "" })
                    }
                  />
                  <span
                    className="size-4 shrink-0 rounded-[4px] border border-black/10"
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <span className={cn(active && "font-semibold")}>
                    {color.label[locale]}
                  </span>
                </label>
                <span className="text-xs text-muted-foreground">
                  ({colorCounts[color.key] ?? 0})
                </span>
              </div>
            );
          })}
        </div>
      </FilterSection>

      <Separator />

      <FilterSection title={t.shop.sizeHeading}>
        <div className="flex flex-col gap-2">
          {SIZE_OPTIONS.map((size) => {
            const active = filters.size.toLowerCase() === size.toLowerCase();
            return (
              <div
                key={size}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                  <Checkbox
                    checked={active}
                    onCheckedChange={(checked) =>
                      onChange({ size: checked ? size : "" })
                    }
                  />
                  <span className={cn(active && "font-semibold")}>{size}</span>
                </label>
                <span className="text-xs text-muted-foreground">
                  ({sizeCounts[size] ?? 0})
                </span>
              </div>
            );
          })}
        </div>
      </FilterSection>

      <Separator />

      <FilterSection title={t.shop.availabilityHeading}>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="shop-in-stock-switch" className="cursor-pointer text-sm">
            {t.shop.inStockOnly}
          </Label>
          <Switch
            id="shop-in-stock-switch"
            checked={filters.inStockOnly}
            onCheckedChange={(checked) => onChange({ inStockOnly: checked })}
          />
        </div>
      </FilterSection>
    </aside>
  );
}
