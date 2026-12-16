"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBell,
  FiChevronDown,
  FiCreditCard,
  FiExternalLink,
  FiGlobe,
  FiGrid,
  FiHelpCircle,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSearch,
  FiSettings,
  FiShoppingBag,
  FiTruck,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { UNeedLogo } from "@/components/icons/uneed-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { cn } from "@/lib/cn";
import { AdminSearchModal } from "@/modules/admin/admin-search-modal";
import { useAdminStore } from "@/stores/use-admin-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";

interface AdminShellProps {
  children: React.ReactNode;
}

interface SidebarNavContentProps {
  onNavigate?: () => void;
  isMobileDrawer?: boolean;
}

function SidebarNavContent({
  onNavigate,
  isMobileDrawer = false,
}: SidebarNavContentProps) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const pendingOrdersCount = useAdminStore((s) => s.pendingOrdersCount);
  const lowStockVariantsCount = useAdminStore((s) => s.lowStockVariantsCount);

  const adminFirstName = user ? getUserFirstName(user, locale) : "";
  const adminLastName = user ? getUserLastName(user, locale) : "";
  const adminFullName = user ? getUserFullName(user, locale) : "";
  const initials = user
    ? `${adminFirstName.slice(0, 1)}${adminLastName.slice(0, 1)}`
    : "AD";

  const primaryItems = [
    { href: "/admin", label: t.admin.nav.overview, Icon: FiGrid, badge: 0 },
    {
      href: "/admin/orders",
      label: t.admin.nav.orders,
      Icon: FiShoppingBag,
      badge: pendingOrdersCount,
    },
    {
      href: "/admin/inventory",
      label: t.admin.nav.inventory,
      Icon: FiPackage,
      badge: lowStockVariantsCount,
    },
    {
      href: "/admin/transactions",
      label: t.admin.nav.transactions,
      Icon: FiCreditCard,
      badge: 0,
    },
    { href: "/admin/shipping", label: t.admin.nav.shipping, Icon: FiTruck, badge: 0 },
    { href: "/admin/users", label: t.admin.nav.users, Icon: FiUsers, badge: 0 },
  ];

  const secondaryItems = [
    { href: "/admin/help", label: t.admin.nav.help, Icon: FiHelpCircle },
    { href: "/admin/settings", label: t.admin.nav.settings, Icon: FiSettings },
  ];

  const handleLogout = async () => {
    onNavigate?.();
    await logout();
    router.push("/login");
  };

  return (
    <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto px-4 py-5">
      <div className="flex flex-col gap-5">
        <div
          className={cn(
            "flex items-center justify-between gap-2 px-1",
            isMobileDrawer && "pe-10"
          )}
        >
          <Link
            href="/admin"
            onClick={onNavigate}
            aria-label={t.common.brandName}
            className="shrink-0"
          >
            <UNeedLogo showArabicSubtitle={locale === "ar"} />
          </Link>
          {!isMobileDrawer ? (
            <Badge variant="secondary" className="text-[11px] font-semibold">
              {t.admin.topbar.adminBadge}
            </Badge>
          ) : null}
        </div>

        {/* Mobile Drawer Profile Card */}
        {isMobileDrawer && user ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-tile p-3.5">
            <div className="flex items-center gap-3">
              <Avatar className="size-10 shrink-0 border border-black/10">
                {user.avatar ? (
                  <AvatarImage
                    src={resolveAssetUrl(user.avatar)}
                    alt={adminFullName}
                  />
                ) : null}
                <AvatarFallback className="font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-foreground">
                    {adminFullName}
                  </p>
                  <Badge variant="secondary" className="shrink-0 text-[10px]">
                    {t.admin.topbar.adminBadge}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href="/account"
                onClick={onNavigate}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
              >
                <FiUser className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.common.myAccount}</span>
              </Link>
              <Link
                href="/"
                onClick={onNavigate}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
              >
                <FiExternalLink
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{t.admin.nav.storefront}</span>
              </Link>
            </div>
          </div>
        ) : null}

        <nav aria-label={t.admin.nav.menuLabel} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t.admin.nav.dashboardsGroup}
            </p>
            <div className="flex flex-col gap-1">
              {primaryItems.map(({ href, label, Icon, badge }) => {
                const active =
                  href === "/admin"
                    ? pathname === "/admin"
                    : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-[#575360] hover:bg-surface-tile hover:text-foreground"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge > 0 ? (
                      <span
                        className={cn(
                          "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                          active
                            ? "bg-white/15 text-primary-foreground"
                            : "bg-surface-neutral text-foreground"
                        )}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t.admin.nav.moreGroup}
            </p>
            <div className="flex flex-col gap-1">
              {secondaryItems.map(({ href, label, Icon }) => {
                const active = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-[#575360] hover:bg-surface-tile hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}

              <Link
                href="/"
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#575360] transition-colors duration-150 hover:bg-surface-tile hover:text-foreground"
              >
                <FiExternalLink className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.admin.nav.storefront}</span>
              </Link>
            </div>
          </div>
        </nav>
      </div>

      <button
        type="button"
        onClick={() => void handleLogout()}
        className="flex min-h-[40px] w-full shrink-0 cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#b92b1d] transition-colors duration-150 hover:bg-destructive/10"
      >
        <FiLogOut className="size-4 shrink-0" aria-hidden="true" />
        <span>{t.admin.nav.logout}</span>
      </button>
    </div>
  );
}

export function AdminShell({ children }: AdminShellProps) {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const toggleLocale = useLocaleStore((s) => s.toggleLocale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const searchQuery = useAdminStore((s) => s.searchQuery);
  const setSearchQuery = useAdminStore((s) => s.setSearchQuery);
  const revision = useAdminStore((s) => s.revision);
  const pendingOrdersCount = useAdminStore((s) => s.pendingOrdersCount);
  const lowStockVariantsCount = useAdminStore((s) => s.lowStockVariantsCount);
  const refreshIndicators = useAdminStore((s) => s.refreshIndicators);

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchModalOpen, setSearchModalOpen] = React.useState(false);

  React.useEffect(() => {
    void refreshIndicators();
  }, [refreshIndicators, revision]);

  const totalAlerts = pendingOrdersCount + lowStockVariantsCount;
  const adminFirstName = user ? getUserFirstName(user, locale) : "";
  const adminLastName = user ? getUserLastName(user, locale) : "";
  const adminFullName = user ? getUserFullName(user, locale) : "";
  const initials = user
    ? `${adminFirstName.slice(0, 1)}${adminLastName.slice(0, 1)}`
    : "AD";

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <>
      <div className="flex min-h-dvh overflow-x-clip bg-surface-tile">
        <a
          href="#admin-main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>

        {/* Desktop Start-Side Sidebar */}
        <aside className="hidden w-64 shrink-0 border-e border-border bg-background lg:block">
          <div className="sticky top-0 h-dvh overflow-y-auto">
            <SidebarNavContent />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background px-3 sm:h-[72px] sm:gap-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 rounded-xl lg:hidden"
                    aria-label={t.admin.nav.menuLabel}
                  >
                    <FiMenu aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side={locale === "ar" ? "right" : "left"}
                  className="w-[300px] p-0"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>{t.admin.nav.menuLabel}</SheetTitle>
                  </SheetHeader>
                  <SidebarNavContent
                    isMobileDrawer
                    onNavigate={() => setMobileOpen(false)}
                  />
                </SheetContent>
              </Sheet>

              {/* Mobile Compact Brand Badge */}
              <Link
                href="/admin"
                aria-label={t.common.brandName}
                className="flex shrink-0 items-center gap-1.5 lg:hidden"
              >
                <UNeedLogo />
                <Badge
                  variant="secondary"
                  className="hidden text-[10px] font-semibold xs:inline-flex sm:inline-flex"
                >
                  {t.admin.topbar.adminBadge}
                </Badge>
              </Link>

              {/* Desktop Inline Search Bar */}
              <InputGroup className="hidden h-10 max-w-md border-border bg-surface-neutral md:flex">
                <InputGroupAddon align="inline-start">
                  <FiSearch aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  name="admin-search"
                  autoComplete="off"
                  data-lpignore="true"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.admin.topbar.searchPlaceholder}
                  aria-label={t.admin.topbar.searchPlaceholder}
                />
              </InputGroup>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              {/* Mobile/Small Search Overlay Icon Trigger */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setSearchModalOpen(true)}
                aria-label={t.admin.topbar.searchOpenLabel}
                className="size-10 shrink-0 rounded-xl border-border md:hidden"
              >
                <FiSearch aria-hidden="true" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleLocale}
                aria-label={t.common.languageToggleLabel}
                className="size-9 shrink-0 rounded-xl sm:h-9 sm:w-auto sm:gap-1.5 sm:px-3"
              >
                <FiGlobe className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden text-xs font-medium sm:inline">
                  {t.common.languageToggleLabel}
                </span>
              </Button>

              <Button
                asChild
                variant="ghost"
                size="xs"
                className="hidden h-9 rounded-xl px-3 sm:inline-flex"
              >
                <Link href="/">
                  <FiExternalLink data-icon="inline-start" aria-hidden="true" />
                  <span>{t.admin.nav.storefront}</span>
                </Link>
              </Button>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="relative size-9 shrink-0 rounded-xl border-border sm:size-10"
                    aria-label={t.admin.topbar.notificationsTitle}
                  >
                    <FiBell aria-hidden="true" />
                    {totalAlerts > 0 ? (
                      <span className="absolute top-1.5 end-1.5 size-2 rounded-full bg-accent-magenta" />
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-3">
                  <PopoverHeader className="pb-2">
                    <PopoverTitle className="text-sm font-semibold">
                      {t.admin.topbar.notificationsTitle}
                    </PopoverTitle>
                  </PopoverHeader>
                  <Separator />
                  {totalAlerts === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      {t.admin.topbar.noAlerts}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2.5 pt-2">
                      {pendingOrdersCount > 0 ? (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-status-process-bg px-3 py-2 text-xs text-status-process-fg">
                          <span>
                            {t.admin.topbar.pendingOrdersAlert.replace(
                              "{count}",
                              String(pendingOrdersCount)
                            )}
                          </span>
                          <Link
                            href="/admin/orders"
                            className="shrink-0 font-semibold underline"
                          >
                            {t.admin.topbar.viewOrders}
                          </Link>
                        </div>
                      ) : null}
                      {lowStockVariantsCount > 0 ? (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-tile px-3 py-2 text-xs text-foreground">
                          <span>
                            {t.admin.topbar.lowStockAlert.replace(
                              "{count}",
                              String(lowStockVariantsCount)
                            )}
                          </span>
                          <Link
                            href="/admin/inventory"
                            className="shrink-0 font-semibold underline"
                          >
                            {t.admin.topbar.viewInventory}
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  )}
                </PopoverContent>
              </Popover>

              {/* Desktop Only User Profile Dropdown */}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="hidden cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-1.5 text-start transition-colors duration-150 hover:bg-surface-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex"
                    >
                      <Avatar className="size-8 shrink-0">
                        {user.avatar ? (
                          <AvatarImage
                            src={resolveAssetUrl(user.avatar)}
                            alt={adminFullName}
                          />
                        ) : null}
                        <AvatarFallback>{initials}</AvatarFallback>
                      </Avatar>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {adminFullName}
                        </span>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {user.email}
                        </span>
                      </span>
                      <FiChevronDown
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="flex flex-col gap-0.5">
                      <span className="font-semibold text-foreground">
                        {adminFullName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {user.email}
                      </span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem asChild>
                        <Link href="/">
                          <FiExternalLink aria-hidden="true" />
                          {t.admin.nav.storefront}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/account">
                          <FiUser aria-hidden="true" />
                          {t.common.myAccount}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/settings">
                          <FiSettings aria-hidden="true" />
                          {t.admin.nav.settings}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void handleLogout()}>
                        <FiLogOut aria-hidden="true" />
                        {t.admin.nav.logout}
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </header>

          <main
            id="admin-main-content"
            className="min-w-0 flex-1 p-4 sm:p-6 lg:p-7"
          >
            <div className="mx-auto flex w-full min-w-0 max-w-[1280px] flex-col gap-6">
              {children}
            </div>
          </main>
        </div>
      </div>

      <AdminSearchModal
        open={searchModalOpen}
        onOpenChange={setSearchModalOpen}
      />
    </>
  );
}
