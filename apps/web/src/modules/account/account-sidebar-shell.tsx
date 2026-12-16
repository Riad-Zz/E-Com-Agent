"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBell,
  FiCreditCard,
  FiHeart,
  FiMapPin,
  FiPackage,
  FiSettings,
  FiUser,
} from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { resolveAssetUrl } from "@/lib/assets";
import { getDictionary } from "@/dictionaries";
import {
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";

interface AccountSidebarShellProps {
  children: React.ReactNode;
}

export function AccountSidebarShell({ children }: AccountSidebarShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);

  React.useEffect(() => {
    if (hydrated && !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/account")}`);
    }
  }, [hydrated, pathname, router, user]);

  if (!hydrated || !user) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-14 text-sm text-muted-foreground sm:px-6">
        {t.common.loading}
      </div>
    );
  }

  const navItems = [
    { href: "/account", label: t.account.nav.profile, Icon: FiUser },
    { href: "/account/orders", label: t.account.nav.orders, Icon: FiPackage },
    {
      href: "/account/wishlist",
      label: t.account.nav.wishlists,
      Icon: FiHeart,
    },
    {
      href: "/account/addresses",
      label: t.account.nav.addresses,
      Icon: FiMapPin,
    },
    {
      href: "/account/cards",
      label: t.account.nav.cards,
      Icon: FiCreditCard,
    },
    {
      href: "/account/notifications",
      label: t.account.nav.notifications,
      Icon: FiBell,
    },
    {
      href: "/account/settings",
      label: t.account.nav.settings,
      Icon: FiSettings,
    },
  ];

  const firstName = getUserFirstName(user, locale);
  const lastName = getUserLastName(user, locale);
  const fullName = getUserFullName(user, locale);
  const initials = `${firstName.slice(0, 1)}${lastName.slice(0, 1)}`;

  return (
    <section className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-foreground sm:mb-8 sm:text-4xl">
        {t.account.pageTitle}
      </h1>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8">
        <aside className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="flex items-center gap-3 border-b border-border p-3.5 sm:p-4">
            <Avatar className="size-10 shrink-0 sm:size-12">
              {user.avatar ? (
                <AvatarImage
                  src={resolveAssetUrl(user.avatar)}
                  alt={fullName}
                />
              ) : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {t.account.greeting}
              </p>
              <p className="truncate text-sm font-bold text-foreground">
                {fullName}
              </p>
            </div>
          </div>

          <nav
            aria-label={t.account.pageTitle}
            className="flex gap-1.5 overflow-x-auto overscroll-x-contain p-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0 lg:py-2"
          >
            {navItems.map(({ href, label, Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm lg:gap-3 lg:rounded-none lg:px-4 lg:py-3",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-surface-tile"
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
