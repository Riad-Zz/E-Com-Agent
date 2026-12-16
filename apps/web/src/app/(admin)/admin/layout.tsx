import * as React from "react";
import { AdminGuard } from "@/modules/admin/admin-guard";
import { AdminShell } from "@/modules/admin/admin-shell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGuard>
      <AdminShell>{children}</AdminShell>
    </AdminGuard>
  );
}
