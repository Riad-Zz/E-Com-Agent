"use client";

import * as React from "react";
import { FiBell, FiLock, FiPackage, FiTruck, FiUser } from "react-icons/fi";
import type { NotificationItem } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { accountRepository } from "@/repositories/account-repository";
import { getDictionary } from "@/dictionaries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

function getNotifIcon(type: NotificationItem["type"]) {
  switch (type) {
    case "order":
      return FiPackage;
    case "delivery":
      return FiTruck;
    case "security":
      return FiLock;
    case "profile":
    case "review":
    default:
      return FiUser;
  }
}

export function NotificationsFeed() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [items, setItems] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    void accountRepository.listNotifications(user.id).then((list) => {
      if (active) setItems(list);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleMarkAll = async () => {
    if (!user) return;
    const next = await accountRepository.markAllNotificationsRead(user.id);
    setItems(next);
  };

  const handleMarkOne = async (id: string) => {
    if (!user) return;
    const next = await accountRepository.markNotificationRead(user.id, id);
    setItems(next);
  };

  const hasUnread = items.some((n) => !n.read);

  if (items.length === 0) {
    return (
      <Empty className="min-h-72 border border-dashed border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FiBell aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>{t.account.notifications.emptyTitle}</EmptyTitle>
          <EmptyDescription>
            {t.account.notifications.emptyDesc}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {hasUnread ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleMarkAll()}
          >
            {t.account.notifications.markAllRead}
          </Button>
        </div>
      ) : null}

      <div className="flex flex-col divide-y divide-border">
        {items.map((item) => {
          const Icon = getNotifIcon(item.type);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => void handleMarkOne(item.id)}
              className="flex w-full cursor-pointer flex-col items-start justify-between gap-2 py-4 text-start transition-colors hover:bg-surface-tile/40 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-tile text-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {item.title[locale]}
                    </span>
                    {!item.read ? (
                      <Badge className="bg-status-success-bg text-status-success-fg text-[10px]">
                        {t.account.notifications.unreadLabel}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.message[locale]}
                  </p>
                </div>
              </div>

              <span className="shrink-0 text-xs text-muted-foreground">
                {item.timeLabel[locale]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
