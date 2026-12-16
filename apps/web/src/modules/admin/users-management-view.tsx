"use client";

import * as React from "react";
import { FiSearch, FiShield, FiSlash, FiUsers } from "react-icons/fi";
import type { Order, User } from "@/types/domain";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatPrice,
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { UserDetailModal } from "@/modules/admin/user-detail-modal";
import { ordersRepository } from "@/repositories/orders-repository";
import { usersRepository } from "@/repositories/users-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";

type UserFilterTab = "all" | "User" | "Admin" | "Restricted";

export function UsersManagementView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const currentAdmin = useAuthStore((s) => s.user);
  const globalQuery = useAdminStore((s) => s.searchQuery);
  const revision = useAdminStore((s) => s.revision);

  const [users, setUsers] = React.useState<User[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [tab, setTab] = React.useState<UserFilterTab>("all");
  const [localQuery, setLocalQuery] = React.useState("");
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);

  const loadData = React.useCallback(async () => {
    const [userList, orderList] = await Promise.all([
      usersRepository.listUsers(),
      ordersRepository.listOrders(),
    ]);
    setUsers(userList);
    setOrders(orderList);
  }, []);

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      usersRepository.listUsers(),
      ordersRepository.listOrders(),
    ]).then(([userList, orderList]) => {
      if (!active) return;
      setUsers(userList);
      setOrders(orderList);
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const orderStatsByUser = React.useMemo(() => {
    const map = new Map<string, { count: number; spent: number }>();
    for (const o of orders) {
      if (o.status === "Canceled") continue;
      const prev = map.get(o.userId) ?? { count: 0, spent: 0 };
      prev.count += 1;
      prev.spent += o.total;
      map.set(o.userId, prev);
    }
    return map;
  }, [orders]);

  const combinedQuery = (localQuery || globalQuery).trim().toLowerCase();

  const filteredUsers = React.useMemo(() => {
    return users.filter((u) => {
      if (tab === "User" && u.role !== "User") return false;
      if (tab === "Admin" && u.role !== "Admin") return false;
      if (tab === "Restricted" && !u.restricted) return false;

      if (!combinedQuery) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      const fullNameAr = getUserFullName(u, "ar").toLowerCase();
      const fullNameEn = getUserFullName(u, "en").toLowerCase();
      return (
        fullName.includes(combinedQuery) ||
        fullNameAr.includes(combinedQuery) ||
        fullNameEn.includes(combinedQuery) ||
        u.email.toLowerCase().includes(combinedQuery) ||
        u.phone.toLowerCase().includes(combinedQuery)
      );
    });
  }, [combinedQuery, tab, users]);

  const adminCount = users.filter((u) => u.role === "Admin").length;
  const restrictedCount = users.filter((u) => u.restricted).length;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {t.admin.users.title}
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.users.totalUsers}
            </CardTitle>
            <FiUsers className="size-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {users.length}
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.users.adminUsers}
            </CardTitle>
            <FiShield className="size-4 text-muted-foreground" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {adminCount}
          </CardContent>
        </Card>

        <Card className="border border-border bg-card shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t.admin.users.restrictedUsers}
            </CardTitle>
            <FiSlash className="size-4 text-[#b92b1d]" aria-hidden="true" />
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {restrictedCount}
          </CardContent>
        </Card>
      </div>

      <Card className="w-full min-w-0 border border-border bg-card shadow-none">
        <CardHeader className="flex w-full min-w-0 flex-col gap-3 border-b border-border/70 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as UserFilterTab)}
            className="w-full min-w-0 lg:w-auto lg:max-w-full"
          >
            <div className="no-scrollbar w-full max-w-full min-w-0 overflow-x-auto rounded-xl bg-neutral-100 lg:w-auto">
              <TabsList className="flex h-auto w-max min-w-full flex-nowrap justify-start gap-1 bg-transparent p-1">
                <TabsTrigger
                  value="all"
                  className="flex-none shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[state=inactive]:hover:bg-background/80 data-[state=inactive]:hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs data-[state=active]:hover:bg-[#2b292f] data-[state=active]:hover:text-primary-foreground"
                >
                  {t.admin.users.tabs.all}
                </TabsTrigger>
                <TabsTrigger
                  value="User"
                  className="flex-none shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[state=inactive]:hover:bg-background/80 data-[state=inactive]:hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs data-[state=active]:hover:bg-[#2b292f] data-[state=active]:hover:text-primary-foreground"
                >
                  {t.admin.users.tabs.User}
                </TabsTrigger>
                <TabsTrigger
                  value="Admin"
                  className="flex-none shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[state=inactive]:hover:bg-background/80 data-[state=inactive]:hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs data-[state=active]:hover:bg-[#2b292f] data-[state=active]:hover:text-primary-foreground"
                >
                  {t.admin.users.tabs.Admin}
                </TabsTrigger>
                <TabsTrigger
                  value="Restricted"
                  className="flex-none shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors data-[state=inactive]:hover:bg-background/80 data-[state=inactive]:hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-xs data-[state=active]:hover:bg-[#2b292f] data-[state=active]:hover:text-primary-foreground"
                >
                  {t.admin.users.tabs.Restricted}
                </TabsTrigger>
              </TabsList>
            </div>
          </Tabs>

          <InputGroup className="h-10 w-full rounded-xl bg-surface-tile sm:w-64">
            <InputGroupAddon align="inline-start">
              <FiSearch aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder={t.admin.users.searchPlaceholder}
              aria-label={t.admin.users.searchPlaceholder}
            />
          </InputGroup>
        </CardHeader>

        <CardContent className="p-0">
          {filteredUsers.length === 0 ? (
            <Empty className="min-h-56">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FiUsers aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>{t.admin.users.emptyTitle}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader className="bg-surface-tile">
                <TableRow>
                  <TableHead className="px-4">{t.admin.users.userCol}</TableHead>
                  <TableHead>{t.admin.users.emailCol}</TableHead>
                  <TableHead>{t.admin.users.phoneCol}</TableHead>
                  <TableHead>{t.admin.users.roleCol}</TableHead>
                  <TableHead>{t.admin.users.statusCol}</TableHead>
                  <TableHead>{t.admin.users.ordersCol}</TableHead>
                  <TableHead>{t.admin.users.spentCol}</TableHead>
                  <TableHead className="px-4 text-end">
                    {t.admin.users.actionCol}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const stats = orderStatsByUser.get(user.id) ?? {
                    count: 0,
                    spent: 0,
                  };
                  const firstName = getUserFirstName(user, locale);
                  const lastName = getUserLastName(user, locale);
                  const fullName = getUserFullName(user, locale);
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm">
                            {user.avatar ? (
                              <AvatarImage
                                src={resolveAssetUrl(user.avatar)}
                                alt={fullName}
                              />
                            ) : null}
                            <AvatarFallback>
                              {firstName.slice(0, 1)}
                              {lastName.slice(0, 1)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-semibold text-foreground">
                            {fullName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {user.email}
                      </TableCell>
                      <TableCell
                        className="text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {user.phone}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            user.role === "Admin" ? "default" : "secondary"
                          }
                        >
                          {user.role === "Admin"
                            ? t.admin.users.roleAdmin
                            : t.admin.users.roleUser}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            user.restricted
                              ? "bg-destructive/15 text-[#b92b1d]"
                              : "bg-status-success-bg text-status-success-fg"
                          }
                        >
                          {user.restricted
                            ? t.admin.users.restrictedBadge
                            : t.admin.users.activeBadge}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {stats.count}
                      </TableCell>
                      <TableCell className="font-bold tabular-nums">
                        {formatPrice(stats.spent, locale)}
                      </TableCell>
                      <TableCell className="px-4 text-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedUser(user)}
                          className="h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap"
                        >
                          {t.admin.users.viewDetails}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <UserDetailModal
        user={selectedUser}
        orders={orders}
        currentAdminId={currentAdmin?.id ?? ""}
        onClose={() => setSelectedUser(null)}
        onUpdated={(updated) => {
          setSelectedUser(updated);
          void loadData();
        }}
      />
    </div>
  );
}
