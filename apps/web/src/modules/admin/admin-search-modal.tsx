"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FiPackage, FiShoppingBag, FiUsers } from "react-icons/fi";
import type { Order, Product, User } from "@/types/domain";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatPrice,
  getOrderCustomerName,
  getProductTotalStock,
  getUserFullName,
} from "@/lib/formatters";
import { catalogRepository } from "@/repositories/catalog-repository";
import { ordersRepository } from "@/repositories/orders-repository";
import { usersRepository } from "@/repositories/users-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { SearchCommandShell } from "@/components/ui/search-command-shell";

interface AdminSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AdminSearchModal({ open, onOpenChange }: AdminSearchModalProps) {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const searchQuery = useAdminStore((s) => s.searchQuery);
  const setSearchQuery = useAdminStore((s) => s.setSearchQuery);

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    const raf = window.requestAnimationFrame(() => setLoading(true));
    void Promise.all([
      ordersRepository.listOrders(),
      catalogRepository.listProducts(),
      usersRepository.listUsers(),
    ]).then(([orderList, productList, userList]) => {
      if (!active) return;
      setOrders(orderList);
      setProducts(productList);
      setUsers(userList);
      setLoading(false);
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
    };
  }, [open]);

  const q = searchQuery.trim().toLowerCase();

  const matchingOrders = React.useMemo(() => {
    if (!q) return orders.slice(0, 3);
    return orders
      .filter(
        (o) =>
          o.reference.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          (o.customerNameLocalized?.en.toLowerCase().includes(q) ?? false) ||
          (o.customerNameLocalized?.ar.toLowerCase().includes(q) ?? false) ||
          o.customerEmail.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [orders, q]);

  const matchingProducts = React.useMemo(() => {
    if (!q) return products.slice(0, 3);
    return products
      .filter(
        (p) =>
          p.name.en.toLowerCase().includes(q) ||
          p.name.ar.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [products, q]);

  const matchingUsers = React.useMemo(() => {
    if (!q) return users.slice(0, 3);
    return users
      .filter(
        (u) =>
          getUserFullName(u, "en").toLowerCase().includes(q) ||
          getUserFullName(u, "ar").toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [users, q]);

  const jumpTo = (href: string, nextQuery?: string) => {
    if (typeof nextQuery === "string") {
      setSearchQuery(nextQuery);
    }
    onOpenChange(false);
    router.push(href);
  };

  const hasMatches =
    matchingOrders.length > 0 ||
    matchingProducts.length > 0 ||
    matchingUsers.length > 0;

  return (
    <SearchCommandShell
      open={open}
      onOpenChange={onOpenChange}
      query={searchQuery}
      onQueryChange={setSearchQuery}
      placeholder={t.admin.topbar.searchPlaceholder}
      titleLabel={t.admin.topbar.searchOpenLabel}
    >
      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t.common.loading}
        </p>
      ) : !hasMatches ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t.admin.topbar.noSearchResults}
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          {!q ? (
            <p className="text-xs text-muted-foreground">
              {t.admin.topbar.searchHint}
            </p>
          ) : null}

          {matchingOrders.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <FiShoppingBag className="size-3.5" aria-hidden="true" />
                <span>{t.admin.topbar.ordersSection}</span>
              </p>
              {matchingOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => jumpTo("/admin/orders", order.reference)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-start transition-colors hover:bg-surface-tile"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {order.reference} · {getOrderCustomerName(order, locale)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t.account.orders.statusLabels[order.status]}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                    {formatPrice(order.total, locale)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {matchingProducts.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <FiPackage className="size-3.5" aria-hidden="true" />
                <span>{t.admin.topbar.productsSection}</span>
              </p>
              {matchingProducts.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => jumpTo("/admin/inventory", product.name[locale])}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-start transition-colors hover:bg-surface-tile"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-tile p-1">
                    <img
                      src={resolveAssetUrl(product.images[0])}
                      alt=""
                      className="size-full object-contain"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {product.name[locale]}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      #{product.id.toUpperCase()} ·{" "}
                      {getProductTotalStock(product)}{" "}
                      {t.admin.inventory.unitsSuffix}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                    {formatPrice(product.price, locale)}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {matchingUsers.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <FiUsers className="size-3.5" aria-hidden="true" />
                <span>{t.admin.topbar.usersSection}</span>
              </p>
              {matchingUsers.map((usr) => (
                <button
                  key={usr.id}
                  type="button"
                  onClick={() => jumpTo("/admin/users", usr.email)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-start transition-colors hover:bg-surface-tile"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {getUserFullName(usr, locale)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {usr.email}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-surface-neutral px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                    {usr.role}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </SearchCommandShell>
  );
}
