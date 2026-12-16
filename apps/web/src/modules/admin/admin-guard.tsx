"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiLock } from "react-icons/fi";
import { useAuthStore } from "@/stores/use-auth-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);

  const authorized = Boolean(
    hydrated && user && user.role === "Admin" && !user.restricted
  );

  React.useEffect(() => {
    if (!hydrated) return;
    if (!authorized) {
      const target = pathname && pathname.startsWith("/admin") ? pathname : "/admin";
      router.replace(
        `/login?redirect=${encodeURIComponent(target)}&denied=admin`
      );
    }
  }, [authorized, hydrated, pathname, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh bg-surface-tile p-6">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-64" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-tile px-4 py-12">
        <Card className="w-full max-w-md border border-border">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-surface-neutral text-foreground">
              <FiLock className="size-5" aria-hidden="true" />
            </div>
            <CardTitle>{t.admin.guard.accessDeniedTitle}</CardTitle>
            <CardDescription>{t.admin.guard.accessDeniedDesc}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-3">
            <Button asChild size="sm">
              <Link
                href={`/login?redirect=${encodeURIComponent(pathname || "/admin")}&denied=admin`}
              >
                {t.admin.guard.goToLogin}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/">{t.admin.guard.backToStore}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
