"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  FiBriefcase,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiCoffee,
  FiGlobe,
  FiGrid,
  FiHeadphones,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSearch,
  FiShield,
  FiShoppingBag,
  FiSmile,
  FiStar,
  FiUser,
  FiWatch,
  FiWind,
} from "react-icons/fi";
import type { Category } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { UNeedLogo } from "@/components/icons/uneed-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ShopMegaMenu } from "@/components/layout/shop-mega-menu";
import { StorefrontSearchModal } from "@/components/layout/storefront-search-modal";
import { resolveAssetUrl } from "@/lib/assets";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { getDictionary } from "@/dictionaries";
import {
  formatUserRole,
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { cn } from "@/lib/cn";

const CATEGORY_ICON_MAP = {
  men: FiUser,
  women: FiHeart,
  kids: FiSmile,
  bags: FiShoppingBag,
  watches: FiWatch,
  "electronics-gadgets": FiHeadphones,
  "home-appliances": FiCoffee,
  belts: FiStar,
  wallets: FiBriefcase,
  accessories: FiStar,
  "winter-wear": FiWind,
} as const;

export function SiteHeader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = useLocaleStore((s) => s.locale);
  const toggleLocale = useLocaleStore((s) => s.toggleLocale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const cartItems = useCartStore((s) => s.items);
  const wishlistIds = useWishlistStore((s) => s.productIds);

  const [megaOpen, setMegaOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [pillPos, setPillPos] = React.useState<{
    left: number;
    width: number;
  } | null>(null);
  const stripRef = React.useRef<HTMLDivElement | null>(null);
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const itemRefs = React.useRef<Record<string, HTMLAnchorElement | null>>({});

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    const raf = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const [categories, setCategories] = React.useState<Category[]>([]);
  const activeCategorySlug =
    pathname === "/shop" ? searchParams.get("category") ?? "all" : "";
  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  React.useEffect(() => {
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
  }, []);

  const measurePill = React.useCallback(() => {
    if (!activeCategorySlug) {
      setPillPos(null);
      return;
    }
    const targetEl = itemRefs.current[activeCategorySlug];
    const trackEl = trackRef.current;
    if (!targetEl || !trackEl) {
      setPillPos(null);
      return;
    }
    const tRect = trackEl.getBoundingClientRect();
    const eRect = targetEl.getBoundingClientRect();
    setPillPos({
      left: eRect.left - tRect.left,
      width: eRect.width,
    });
  }, [activeCategorySlug]);

  React.useEffect(() => {
    const raf = window.requestAnimationFrame(measurePill);
    window.addEventListener("resize", measurePill);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", measurePill);
    };
  }, [measurePill, locale, categories]);

  const scrollCategoryStrip = (direction: "prev" | "next") => {
    const el = stripRef.current;
    if (!el) return;
    const step = 240;
    const sign =
      locale === "ar"
        ? direction === "next"
          ? -1
          : 1
        : direction === "next"
          ? 1
          : -1;
    el.scrollBy({ left: sign * step, behavior: "smooth" });
  };

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/contact", label: t.nav.contactUs },
  ];

  const userInitials = user
    ? `${getUserFirstName(user, locale).slice(0, 1)}${getUserLastName(user, locale).slice(0, 1)}`
    : "UN";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 [transition-timing-function:var(--ease-out)]",
          scrolled
            ? "border-black/5 bg-white/80 shadow-[0_4px_24px_rgba(0,0,0,0.03)] backdrop-blur-lg"
            : "border-border/60 bg-background/95 backdrop-blur-sm"
        )}
      >
        <div
          className={cn(
            "mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-2 px-3 transition-[padding] duration-300 [transition-timing-function:var(--ease-out)] sm:px-6 lg:h-auto",
            scrolled ? "lg:py-2.5" : "lg:py-3.5"
          )}
        >
          {/* Start Side: Hamburger + Brand Logo */}
          <div className="flex shrink-0 items-center gap-2.5">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 shrink-0 rounded-xl lg:hidden"
                  aria-label={t.nav.accountMenu}
                >
                  <FiMenu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side={locale === "ar" ? "right" : "left"}
                className="flex w-[310px] flex-col justify-between p-0 sm:w-[340px]"
              >
                <div className="flex flex-col gap-5 overflow-y-auto p-4 pt-5">
                  <SheetHeader className="px-1 text-start">
                    <SheetTitle className="sr-only">
                      {t.common.brandName}
                    </SheetTitle>
                    <UNeedLogo showArabicSubtitle={locale === "ar"} />
                  </SheetHeader>

                  {/* Mobile Drawer Profile Header Card */}
                  {user ? (
                    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-tile p-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-11 shrink-0 border border-black/10">
                          {user.avatar ? (
                            <AvatarImage
                              src={resolveAssetUrl(user.avatar)}
                              alt={getUserFullName(user, locale)}
                            />
                          ) : null}
                          <AvatarFallback className="font-semibold">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold text-foreground">
                              {getUserFullName(user, locale)}
                            </p>
                            <Badge
                              variant="secondary"
                              className="shrink-0 text-[10px] font-semibold"
                            >
                              {user.role === "Admin"
                                ? t.admin.topbar.adminBadge
                                : t.nav.customerRole}
                            </Badge>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <Link
                          href="/account"
                          onClick={() => setMobileOpen(false)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <FiUser
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{t.nav.myProfile}</span>
                        </Link>
                        <Link
                          href="/account/orders"
                          onClick={() => setMobileOpen(false)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <FiPackage
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{t.nav.myOrders}</span>
                        </Link>
                        <Link
                          href="/wishlist"
                          onClick={() => setMobileOpen(false)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          <FiHeart
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{t.nav.wishlistLabel}</span>
                        </Link>
                        {user.role === "Admin" ? (
                          <Link
                            href="/admin"
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-primary/15 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-primary/10"
                          >
                            <FiShield
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {t.common.adminDashboard}
                            </span>
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-tile p-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
                          <FiUser className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            {t.common.brandName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t.nav.signedOutSubtitle}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          asChild
                          size="sm"
                          className="h-10 rounded-xl px-3 text-xs font-semibold"
                        >
                          <Link
                            href="/login"
                            onClick={() => setMobileOpen(false)}
                          >
                            {t.nav.login}
                          </Link>
                        </Button>
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-10 rounded-xl px-3 text-xs font-semibold"
                        >
                          <Link
                            href="/signup"
                            onClick={() => setMobileOpen(false)}
                          >
                            {t.nav.createAccount}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Navigation Links */}
                  <nav
                    aria-label="Mobile Primary"
                    className="flex flex-col gap-1"
                  >
                    <Link
                      href="/"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary",
                        pathname === "/" ? "bg-surface-neutral font-semibold" : ""
                      )}
                    >
                      {t.nav.home}
                    </Link>
                    <Link
                      href="/shop"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary",
                        pathname.startsWith("/shop")
                          ? "bg-surface-neutral font-semibold"
                          : ""
                      )}
                    >
                      {t.nav.shop}
                    </Link>
                    <Link
                      href="/contact"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-secondary",
                        pathname === "/contact"
                          ? "bg-surface-neutral font-semibold"
                          : ""
                      )}
                    >
                      {t.nav.contactUs}
                    </Link>
                  </nav>
                </div>

                {/* Drawer Footer Actions */}
                <div className="flex flex-col gap-2.5 border-t border-border p-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={toggleLocale}
                    className="h-10 w-full justify-center gap-2 rounded-xl text-xs font-medium sm:text-sm"
                  >
                    <FiGlobe className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.common.languageToggleLabel}</span>
                  </Button>
                  {user ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setMobileOpen(false);
                        void logout();
                      }}
                      className="h-10 w-full justify-center gap-2 rounded-xl text-xs font-semibold text-[#b92b1d] hover:bg-destructive/10 hover:text-[#b92b1d]"
                    >
                      <FiLogOut className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t.common.logout}</span>
                    </Button>
                  ) : null}
                </div>
              </SheetContent>
            </Sheet>

            <Link
              href="/"
              aria-label={t.common.brandName}
              className="shrink-0"
            >
              <UNeedLogo />
            </Link>
          </div>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 lg:flex"
          >
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={cn(
                "text-sm font-medium transition-colors duration-150 hover:text-foreground",
                pathname === "/"
                  ? "text-foreground underline underline-offset-8"
                  : "text-[#575360]"
              )}
            >
              {t.nav.home}
            </Link>

            <Popover open={megaOpen} onOpenChange={setMegaOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-expanded={megaOpen}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 text-sm font-medium transition-colors duration-150 hover:text-foreground",
                    pathname.startsWith("/shop")
                      ? "text-foreground"
                      : "text-[#575360]"
                  )}
                >
                  <span>{t.nav.shop}</span>
                  <FiChevronDown
                    className={cn(
                      "size-4 transition-transform duration-150",
                      megaOpen ? "rotate-180" : ""
                    )}
                    aria-hidden="true"
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                sideOffset={14}
                className="w-[min(92vw,860px)] rounded-xl border border-border bg-background p-0 shadow-lg"
              >
                <ShopMegaMenu t={t} onNavigate={() => setMegaOpen(false)} />
              </PopoverContent>
            </Popover>

            {navLinks.slice(1).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className={cn(
                  "text-sm font-medium transition-colors duration-150 hover:text-foreground",
                  pathname === item.href
                    ? "text-foreground underline underline-offset-8"
                    : "text-[#575360]"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* End Side Utility Icons + Desktop Only Profile */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.searchLabel}
              className="size-10 shrink-0 rounded-xl"
            >
              <FiSearch aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleLocale}
              aria-label={t.common.languageToggleLabel}
              className="size-9 shrink-0 rounded-xl border border-border sm:h-9 sm:w-auto sm:gap-1.5 sm:px-2.5"
            >
              <FiGlobe className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden text-xs font-medium sm:inline">
                {t.common.languageToggleLabel}
              </span>
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative size-9 shrink-0 rounded-xl"
            >
              <Link href="/wishlist" aria-label={t.nav.wishlistLabel}>
                <FiHeart aria-hidden="true" />
                {wishlistIds.length > 0 ? (
                  <span className="absolute -top-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground ring-2 ring-white tabular-nums">
                    {wishlistIds.length}
                  </span>
                ) : null}
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative size-9 shrink-0 rounded-xl"
            >
              <Link href="/cart" aria-label={t.nav.cartLabel}>
                <FiShoppingBag aria-hidden="true" />
                {totalBagCount > 0 ? (
                  <span className="absolute -top-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground ring-2 ring-white tabular-nums">
                    {totalBagCount}
                  </span>
                ) : null}
              </Link>
            </Button>

            {/* Desktop Only User Account / Login */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    className="hidden h-9 shrink-0 px-3 lg:inline-flex"
                  >
                    <FiUser data-icon="inline-start" aria-hidden="true" />
                    <span className="max-w-[96px] truncate">
                      {getUserFirstName(user, locale)}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="flex flex-col gap-0.5">
                    <span className="font-semibold text-foreground">
                      {getUserFullName(user, locale)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatUserRole(user.role, locale)} · {user.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href="/account">
                        <FiUser aria-hidden="true" />
                        {t.common.myAccount}
                      </Link>
                    </DropdownMenuItem>
                    {user.role === "Admin" ? (
                      <DropdownMenuItem asChild>
                        <Link href="/admin">
                          <FiShield aria-hidden="true" />
                          {t.common.adminDashboard}
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem onClick={() => void logout()}>
                      <FiLogOut aria-hidden="true" />
                      {t.common.logout}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                variant="default"
                size="sm"
                className="hidden h-9 shrink-0 px-3.5 text-sm lg:inline-flex"
              >
                <Link href="/login">{t.nav.login}</Link>
              </Button>
            )}
          </div>
        </div>

        {/* Horizontal sliding category quick-nav strip */}
        <div
          className={cn(
            "border-t transition-colors duration-300",
            scrolled
              ? "border-black/5 bg-transparent"
              : "border-border/50 bg-background"
          )}
        >
          <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-3 py-1.5 sm:px-6">
            <div
              ref={stripRef}
              className="flex-1 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div
                ref={trackRef}
                className="relative flex w-max items-center gap-1 py-0.5"
              >
                {pillPos ? (
                  <span
                    aria-hidden="true"
                    style={{
                      width: `${pillPos.width}px`,
                      transform: `translate3d(${pillPos.left}px, 0, 0)`,
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-black/[0.06] transition-[transform,width] duration-300 [transition-timing-function:var(--ease-out)]"
                  />
                ) : null}

                <Link
                  ref={(el) => {
                    itemRefs.current.all = el;
                  }}
                  href="/shop"
                  className={cn(
                    "relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200",
                    activeCategorySlug === "all"
                      ? "font-semibold text-foreground"
                      : "text-[#575360] hover:text-foreground"
                  )}
                >
                  <FiGrid className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.nav.allCategories}</span>
                </Link>

                {categories.map((cat) => {
                  const Icon =
                    CATEGORY_ICON_MAP[
                      cat.slug as keyof typeof CATEGORY_ICON_MAP
                    ] ?? FiStar;
                  const active = activeCategorySlug === cat.slug;
                  return (
                    <Link
                      key={cat.id}
                      ref={(el) => {
                        itemRefs.current[cat.slug] = el;
                      }}
                      href={`/shop?category=${cat.slug}`}
                      className={cn(
                        "relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200",
                        active
                          ? "font-semibold text-foreground"
                          : "text-[#575360] hover:text-foreground"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{cat.name[locale]}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="hidden shrink-0 items-center gap-1 md:flex">
              <button
                type="button"
                onClick={() => scrollCategoryStrip("prev")}
                aria-label={t.shop.previous}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground transition-colors duration-150 hover:bg-surface-tile hover:text-foreground"
              >
                <FiChevronLeft
                  className="size-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={() => scrollCategoryStrip("next")}
                aria-label={t.shop.next}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-border/70 bg-background text-muted-foreground transition-colors duration-150 hover:bg-surface-tile hover:text-foreground"
              >
                <FiChevronRight
                  className="size-3.5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      <StorefrontSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
