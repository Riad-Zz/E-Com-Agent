"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiShield, FiSlash, FiUserCheck } from "react-icons/fi";
import type { Order, User, UserRole } from "@/types/domain";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatDate,
  formatPrice,
  getUserAddressSummary,
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { ORDER_STATUS_BADGE_MAP } from "@/modules/admin/admin-helpers";
import { usersRepository } from "@/repositories/users-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

interface UserDetailModalProps {
  user: User | null;
  orders: Order[];
  currentAdminId: string;
  onClose: () => void;
  onUpdated: (updated: User) => void;
}

export function UserDetailModal({
  user,
  orders,
  currentAdminId,
  onClose,
  onUpdated,
}: UserDetailModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const bumpRevision = useAdminStore((s) => s.bumpRevision);
  const [busy, setBusy] = React.useState(false);

  const userOrders = React.useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.userId === user.id);
  }, [orders, user]);

  const activeOrders = React.useMemo(
    () => userOrders.filter((o) => o.status !== "Canceled"),
    [userOrders]
  );

  const totalSpent = React.useMemo(
    () => activeOrders.reduce((s, o) => s + o.total, 0),
    [activeOrders]
  );

  const isSelf = Boolean(user && user.id === currentAdminId);
  const firstName = user ? getUserFirstName(user, locale) : "";
  const lastName = user ? getUserLastName(user, locale) : "";
  const fullName = user ? getUserFullName(user, locale) : "";
  const addressSummary = user ? getUserAddressSummary(user, locale) : "";

  const handleRoleChange = async (nextRole: UserRole) => {
    if (!user || nextRole === user.role) return;
    setBusy(true);
    try {
      const res = await usersRepository.updateUserRole(
        currentAdminId,
        user.id,
        nextRole
      );
      if (!res.ok) {
        toast.error(t.admin.users.selfProtectionNotice);
        return;
      }
      toast.success(t.admin.users.roleUpdatedToast);
      bumpRevision();
      onUpdated(res.user);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRestricted = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const res = await usersRepository.toggleUserRestricted(
        currentAdminId,
        user.id
      );
      if (!res.ok) {
        toast.error(t.admin.users.selfProtectionNotice);
        return;
      }
      toast.success(t.admin.users.accessUpdatedToast);
      bumpRevision();
      onUpdated(res.user);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={Boolean(user)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {t.admin.users.modalTitle}
          </DialogTitle>
          {user ? (
            <DialogDescription>
              {user.email} · {t.admin.users.joinedLabel}{" "}
              {formatDate(user.createdAt, locale)}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {user ? (
          <div className="flex flex-col gap-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-tile p-4">
              <div className="flex items-center gap-3">
                <Avatar size="lg">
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
                <div className="min-w-0">
                  <p className="font-bold text-foreground">
                    {fullName}
                  </p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {user.phone}
                  </p>
                  {addressSummary ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {addressSummary}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  variant={user.role === "Admin" ? "default" : "secondary"}
                >
                  {user.role === "Admin"
                    ? t.admin.users.roleAdmin
                    : t.admin.users.roleUser}
                </Badge>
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
              </div>
            </div>

            {isSelf ? (
              <Alert>
                <AlertDescription>
                  {t.admin.users.selfProtectionNotice}
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t.admin.users.roleControlLabel}
                </span>
                <ToggleGroup
                  type="single"
                  value={user.role}
                  onValueChange={(val) => {
                    if (val === "User" || val === "Admin") {
                      void handleRoleChange(val);
                    }
                  }}
                  variant="outline"
                  size="sm"
                  aria-label={t.admin.users.roleControlLabel}
                  className="flex-wrap"
                >
                  <ToggleGroupItem
                    value="User"
                    disabled={busy || isSelf}
                    className="px-4 text-xs"
                  >
                    {t.admin.users.roleUser}
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="Admin"
                    disabled={busy}
                    className="px-4 text-xs"
                  >
                    <FiShield className="size-3.5" aria-hidden="true" />
                    <span>{t.admin.users.roleAdmin}</span>
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t.admin.users.accessControlLabel}
                </span>
                <div>
                  <Button
                    type="button"
                    size="sm"
                    variant={user.restricted ? "outline" : "destructive"}
                    disabled={busy || isSelf}
                    onClick={() => void handleToggleRestricted()}
                  >
                    {user.restricted ? (
                      <FiUserCheck data-icon="inline-start" aria-hidden="true" />
                    ) : (
                      <FiSlash data-icon="inline-start" aria-hidden="true" />
                    )}
                    <span>
                      {user.restricted
                        ? t.admin.users.restoreAccount
                        : t.admin.users.restrictAccount}
                    </span>
                  </Button>
                </div>
              </div>
            </div>

            <Separator />

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t.admin.users.orderSummary}
                </p>
                <div className="flex items-center gap-4 text-xs">
                  <span>
                    {t.admin.users.ordersCountLabel}:{" "}
                    <strong className="tabular-nums">
                      {activeOrders.length}
                    </strong>
                  </span>
                  <span>
                    {t.admin.users.totalSpentLabel}:{" "}
                    <strong className="tabular-nums">
                      {formatPrice(totalSpent, locale)}
                    </strong>
                  </span>
                </div>
              </div>

              {userOrders.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                  {t.admin.users.noUserOrders}
                </p>
              ) : (
                <div className="flex max-h-44 flex-col divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {userOrders.slice(0, 5).map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {ord.reference}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDate(ord.createdAt, locale)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Badge className={ORDER_STATUS_BADGE_MAP[ord.status]}>
                          {t.account.orders.statusLabels[ord.status]}
                        </Badge>
                        <span className="font-bold tabular-nums">
                          {formatPrice(ord.total, locale)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t.common.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
