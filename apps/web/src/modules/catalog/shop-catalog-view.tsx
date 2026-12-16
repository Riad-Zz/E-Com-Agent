"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FiGrid, FiList, FiSearch, FiSliders, FiX } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import {
  applyProductFilters,
  catalogRepository,
} from "@/repositories/catalog-repository";
import { useLocaleStore } from "@/stores/use-locale-store";
import { formatPrice } from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ProductCard } from "@/modules/catalog/product-card";
import {
  SHOP_MAX_PRICE,
  ShopFiltersSidebar,
  type ShopFilterState,
} from "@/modules/catalog/shop-filters-sidebar";

interface ShopCatalogViewProps {
  initialProducts: Product[];
  categories: Category[];
}

const ITEMS_PER_PAGE = 9;

function parseFiltersFromSearchParams(params: {
  get(name: string): string | null;
}): ShopFilterState {
  const sortParam = params.get("sort");
  const sort: ShopFilterState["sort"] =
    sortParam === "price-asc" ||
    sortParam === "price-desc" ||
    sortParam === "rating" ||
    sortParam === "latest"
      ? sortParam
      : "latest";

  const minRaw = Number(params.get("minPrice"));
  const maxRaw = Number(params.get("maxPrice"));

  return {
    query: params.get("q") ?? "",
    categorySlug: params.get("category") ?? "all",
    subcategorySlug: params.get("subcategory") ?? params.get("sub") ?? "",
    minPrice: Number.isFinite(minRaw) && minRaw >= 0 ? minRaw : 0,
    maxPrice:
      Number.isFinite(maxRaw) && maxRaw > 0 && maxRaw <= SHOP_MAX_PRICE
        ? maxRaw
        : SHOP_MAX_PRICE,
    color: params.get("color") ?? "",
    size: params.get("size") ?? "",
    inStockOnly: params.get("inStock") === "1",
    dealsOnly: params.get("deals") === "true",
    sort,
  };
}

function buildSearchQueryString(
  nextFilters: ShopFilterState,
  nextPage: number,
  nextView: "grid" | "list"
): string {
  const next = new URLSearchParams();
  if (nextFilters.query.trim()) next.set("q", nextFilters.query.trim());
  if (nextFilters.categorySlug && nextFilters.categorySlug !== "all") {
    next.set("category", nextFilters.categorySlug);
  }
  if (nextFilters.subcategorySlug) {
    next.set("subcategory", nextFilters.subcategorySlug);
  }
  if (nextFilters.minPrice > 0) {
    next.set("minPrice", String(nextFilters.minPrice));
  }
  if (nextFilters.maxPrice < SHOP_MAX_PRICE) {
    next.set("maxPrice", String(nextFilters.maxPrice));
  }
  if (nextFilters.color) next.set("color", nextFilters.color);
  if (nextFilters.size) next.set("size", nextFilters.size);
  if (nextFilters.inStockOnly) next.set("inStock", "1");
  if (nextFilters.dealsOnly) next.set("deals", "true");
  if (nextFilters.sort !== "latest") next.set("sort", nextFilters.sort);
  if (nextView === "list") next.set("view", "list");
  if (nextPage > 1) next.set("page", String(nextPage));
  return next.toString();
}

export function ShopCatalogView({
  initialProducts,
  categories,
}: ShopCatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const locale = useLocaleStore((s) => s.locale);
  const dir = useLocaleStore((s) => s.dir);
  const t = getDictionary(locale);

  const [catalogProducts, setCatalogProducts] =
    React.useState<Product[]>(initialProducts);
  const searchString = searchParams.toString();

  const [overrideState, setOverrideState] = React.useState<{
    baseSearch: string;
    pushedSearches: string[];
    filters: ShopFilterState;
    page: number;
    viewMode: "grid" | "list";
  } | null>(null);

  const pushTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const urlParsed = React.useMemo(() => {
    const sp = new URLSearchParams(searchString);
    const p = Number(sp.get("page"));
    return {
      filters: parseFiltersFromSearchParams(sp),
      page: Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1,
      viewMode: (sp.get("view") === "list" ? "list" : "grid") as
        | "grid"
        | "list",
    };
  }, [searchString]);

  const useOverride =
    overrideState !== null &&
    (overrideState.baseSearch === searchString ||
      overrideState.pushedSearches.includes(searchString));

  const filters = useOverride ? overrideState.filters : urlParsed.filters;
  const page = useOverride ? overrideState.page : urlParsed.page;
  const viewMode = useOverride ? overrideState.viewMode : urlParsed.viewMode;

  React.useEffect(() => {
    let active = true;
    void catalogRepository.listProducts().then((live) => {
      if (active) setCatalogProducts(live);
    });
    return () => {
      active = false;
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    };
  }, []);

  const pushUrlImmediate = React.useCallback(
    (qs: string) => {
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  const schedulePushUrl = React.useCallback(
    (qs: string) => {
      if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
      pushTimerRef.current = setTimeout(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      }, 220);
    },
    [pathname, router]
  );

  const updateOverride = (
    nextFilters: ShopFilterState,
    nextPage: number,
    nextView: "grid" | "list",
    debounceUrl = false
  ) => {
    const nextQs = buildSearchQueryString(nextFilters, nextPage, nextView);
    setOverrideState((prev) => ({
      baseSearch: searchString,
      pushedSearches: [...(prev?.pushedSearches ?? []).slice(-7), nextQs],
      filters: nextFilters,
      page: nextPage,
      viewMode: nextView,
    }));
    if (debounceUrl) {
      schedulePushUrl(nextQs);
    } else {
      pushUrlImmediate(nextQs);
    }
  };

  const handleFilterChange = (
    patch: Partial<ShopFilterState>,
    options?: { debounceUrl?: boolean }
  ) => {
    updateOverride(
      { ...filters, ...patch },
      1,
      viewMode,
      Boolean(options?.debounceUrl)
    );
  };

  const handleReset = () => {
    const cleared: ShopFilterState = {
      query: "",
      categorySlug: "all",
      subcategorySlug: "",
      minPrice: 0,
      maxPrice: SHOP_MAX_PRICE,
      color: "",
      size: "",
      inStockOnly: false,
      dealsOnly: false,
      sort: "latest",
    };
    updateOverride(cleared, 1, viewMode, false);
  };

  const handleViewChange = (nextView: "grid" | "list") => {
    updateOverride(filters, page, nextView, false);
  };

  const hasCustomPrice =
    filters.minPrice > 0 || filters.maxPrice < SHOP_MAX_PRICE;
  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    (filters.categorySlug !== "all" && Boolean(filters.categorySlug)) ||
    Boolean(filters.subcategorySlug) ||
    hasCustomPrice ||
    Boolean(filters.color) ||
    Boolean(filters.size) ||
    filters.inStockOnly ||
    filters.dealsOnly;

  const filteredProducts = React.useMemo(
    () =>
      applyProductFilters(catalogProducts, {
        query: filters.query,
        categorySlug: filters.categorySlug,
        subcategorySlug: filters.subcategorySlug,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        color: filters.color,
        size: filters.size,
        inStockOnly: filters.inStockOnly,
        isDeal: filters.dealsOnly ? true : undefined,
        sort: filters.sort,
      }),
    [catalogProducts, filters]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (targetPage: number) => {
    const bounded = Math.max(1, Math.min(totalPages, targetPage));
    updateOverride(filters, bounded, viewMode, false);
  };

  const activeCategoryObj = categories.find(
    (c) => c.slug === filters.categorySlug
  );
  const activeSubcategoryObj = activeCategoryObj?.subcategories.find(
    (s) => s.slug === filters.subcategorySlug
  );

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:py-10">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">{t.shop.breadcrumbHome}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {activeCategoryObj ? (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/shop">{t.shop.breadcrumbShop}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>
                  {activeCategoryObj.name[locale]}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <BreadcrumbPage>{t.shop.allProductsTitle}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden lg:block">
          <ShopFiltersSidebar
            categories={categories}
            products={catalogProducts}
            filters={filters}
            onChange={(patch) => handleFilterChange(patch)}
            onReset={handleReset}
            hasActiveFilters={hasActiveFilters}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="lg:hidden"
                  >
                    <FiSliders data-icon="inline-start" aria-hidden="true" />
                    {t.shop.filtersTitle}
                  </Button>
                </SheetTrigger>
                <SheetContent side={dir === "rtl" ? "right" : "left"}>
                  <SheetHeader>
                    <SheetTitle>{t.shop.filtersTitle}</SheetTitle>
                  </SheetHeader>
                  <div className="mt-4 overflow-y-auto px-1 pb-6">
                    <ShopFiltersSidebar
                      categories={categories}
                      products={catalogProducts}
                      filters={filters}
                      onChange={(patch) => handleFilterChange(patch)}
                      onReset={handleReset}
                      hasActiveFilters={hasActiveFilters}
                    />
                  </div>
                </SheetContent>
              </Sheet>

              <ToggleGroup
                type="single"
                value={viewMode}
                spacing={0}
                onValueChange={(value) => {
                  if (value === "grid" || value === "list") {
                    handleViewChange(value);
                  }
                }}
              >
                <ToggleGroupItem
                  value="grid"
                  variant="outline"
                  size="sm"
                  aria-label={t.shop.gridView}
                >
                  <FiGrid aria-hidden="true" />
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="list"
                  variant="outline"
                  size="sm"
                  aria-label={t.shop.listView}
                >
                  <FiList aria-hidden="true" />
                </ToggleGroupItem>
              </ToggleGroup>

              <p className="text-sm text-muted-foreground">
                {t.shop.showingResults
                  .replace("{count}", String(paginatedProducts.length))
                  .replace("{total}", String(filteredProducts.length))}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <InputGroup className="w-full sm:w-64">
                <InputGroupAddon align="inline-start">
                  <FiSearch aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  value={filters.query}
                  onChange={(e) =>
                    handleFilterChange(
                      { query: e.target.value },
                      { debounceUrl: true }
                    )
                  }
                  placeholder={t.shop.searchPlaceholder}
                  aria-label={t.shop.searchPlaceholder}
                />
                {filters.query ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-sm"
                      onClick={() => handleFilterChange({ query: "" })}
                      aria-label={t.common.close}
                    >
                      <FiX aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>

              <Select
                value={filters.sort}
                onValueChange={(value) =>
                  handleFilterChange({
                    sort: value as ShopFilterState["sort"],
                  })
                }
              >
                <SelectTrigger size="sm" className="h-10 w-full rounded-xl pe-8 sm:w-48" aria-label={t.shop.sortBy}>
                  <SelectValue placeholder={t.shop.sortBy} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">{t.shop.sortLatest}</SelectItem>
                  <SelectItem value="price-asc">
                    {t.shop.sortPriceAsc}
                  </SelectItem>
                  <SelectItem value="price-desc">
                    {t.shop.sortPriceDesc}
                  </SelectItem>
                  <SelectItem value="rating">{t.shop.sortRating}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-2">
              {filters.query.trim() ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  &ldquo;{filters.query.trim()}&rdquo;
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ query: "" })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {activeCategoryObj ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {activeCategoryObj.name[locale]}
                  <button
                    type="button"
                    onClick={() =>
                      handleFilterChange({
                        categorySlug: "all",
                        subcategorySlug: "",
                      })
                    }
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {filters.subcategorySlug ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {activeSubcategoryObj
                    ? activeSubcategoryObj.name[locale]
                    : filters.subcategorySlug}
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ subcategorySlug: "" })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {filters.dealsOnly ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {t.home.dealsTitle}
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ dealsOnly: false })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {hasCustomPrice ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {formatPrice(filters.minPrice, locale)} –{" "}
                  {formatPrice(filters.maxPrice, locale)}
                  <button
                    type="button"
                    onClick={() =>
                      handleFilterChange({
                        minPrice: 0,
                        maxPrice: SHOP_MAX_PRICE,
                      })
                    }
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {filters.color ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {filters.color}
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ color: "" })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {filters.size ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {filters.size}
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ size: "" })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
              {filters.inStockOnly ? (
                <Badge variant="secondary" className="gap-1.5 pe-1.5">
                  {t.shop.inStockOnly}
                  <button
                    type="button"
                    onClick={() => handleFilterChange({ inStockOnly: false })}
                    className="cursor-pointer rounded-full p-0.5 hover:bg-background"
                    aria-label={t.common.close}
                  >
                    <FiX className="size-3" aria-hidden="true" />
                  </button>
                </Badge>
              ) : null}
            </div>
          ) : null}

          {paginatedProducts.length === 0 ? (
            <Empty className="min-h-80 border border-dashed border-border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiSearch aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.shop.emptyTitle}</EmptyTitle>
                <EmptyDescription>{t.shop.emptyDescription}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={handleReset}>
                  {t.shop.clearFilters}
                </Button>
              </EmptyContent>
            </Empty>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} layout="grid" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} layout="list" />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <Pagination className="mt-4">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    text={t.shop.previous}
                    aria-disabled={currentPage <= 1}
                    className={
                      currentPage <= 1
                        ? "pointer-events-none opacity-40"
                        : undefined
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      handlePageChange(currentPage - 1);
                    }}
                  />
                </PaginationItem>

                {Array.from({ length: totalPages }, (_, index) => {
                  const p = index + 1;
                  return (
                    <PaginationItem key={p}>
                      <PaginationLink
                        href="#"
                        isActive={p === currentPage}
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(p);
                        }}
                      >
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    text={t.shop.next}
                    aria-disabled={currentPage >= totalPages}
                    className={
                      currentPage >= totalPages
                        ? "pointer-events-none opacity-40"
                        : undefined
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      handlePageChange(currentPage + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          ) : null}
        </div>
      </div>
    </section>
  );
}
