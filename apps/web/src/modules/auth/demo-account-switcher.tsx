"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FiShield, FiUser, FiUserX } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { formatUserRole, getUserFirstName } from "@/lib/formatters";
import { cn } from "@/lib/cn";

interface DemoAccountSwitcherProps {
  compact?: boolean;
  redirectAfterSwitch?: boolean;
  className?: string;
}

export function DemoAccountSwitcher({
  compact = false,
  redirectAfterSwitch = false,
  className,
}: DemoAccountSwitcherProps) {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);
  const quickSwitchRole = useAuthStore((s) => s.quickSwitchRole);
  const logout = useAuthStore((s) => s.logout);

  const handleGuest = async () => {
    await logout();
    toast.success(
      locale === "ar" ? "تم التبديل إلى وضع الزائر" : "Switched to Guest view"
    );
  };

  const handleRole = async (role: "User" | "Admin") => {
    const nextUser = await quickSwitchRole(role);
    const displayName = getUserFirstName(nextUser, locale);
    const displayRole = formatUserRole(role, locale);
    toast.success(
      locale === "ar"
        ? `تم تسجيل الدخول: ${displayName} (${displayRole})`
        : `Signed in as ${displayName} (${displayRole})`
    );
    if (redirectAfterSwitch) {
      router.push(role === "Admin" ? "/admin" : "/");
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface-tile p-1",
        className
      )}
      role="group"
      aria-label={t.common.demoRoleTitle}
    >
      {!compact ? (
        <span className="px-2 text-xs font-medium text-muted-foreground">
          {t.common.demoRoleTitle}:
        </span>
      ) : null}
      <Button
        type="button"
        size="sm"
        variant={!user ? "default" : "ghost"}
        onClick={handleGuest}
        aria-pressed={!user}
        className="h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap"
      >
        <FiUserX data-icon="inline-start" aria-hidden="true" />
        {t.common.switchGuest}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={user?.role === "User" ? "default" : "ghost"}
        onClick={() => handleRole("User")}
        aria-pressed={user?.role === "User"}
        className="h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap"
      >
        <FiUser data-icon="inline-start" aria-hidden="true" />
        {t.common.switchUser}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={user?.role === "Admin" ? "default" : "ghost"}
        onClick={() => handleRole("Admin")}
        aria-pressed={user?.role === "Admin"}
        className="h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap"
      >
        <FiShield data-icon="inline-start" aria-hidden="true" />
        {t.common.switchAdmin}
      </Button>
    </div>
  );
}
