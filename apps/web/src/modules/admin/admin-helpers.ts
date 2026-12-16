import type { Dictionary } from "@/dictionaries/en";
import type { OrderStatus } from "@/types/domain";
export { formatSaudiCity } from "@/lib/formatters";

export const ORDER_STATUS_BADGE_MAP: Record<OrderStatus, string> = {
  Pending: "bg-status-process-bg text-status-process-fg",
  Processing: "bg-status-process-bg text-status-process-fg",
  Shipping: "bg-surface-neutral text-foreground",
  Delivered: "bg-status-success-bg text-status-success-fg",
  Canceled: "bg-destructive/15 text-[#b92b1d]",
};

export function getStockStatusBadge(
  stock: number,
  t: Dictionary
): { label: string; className: string } {
  if (stock <= 0) {
    return {
      label: t.common.outOfStock,
      className: "bg-destructive/15 text-[#b92b1d]",
    };
  }
  if (stock <= 5) {
    return {
      label: t.common.lowStock,
      className: "bg-status-process-bg text-status-process-fg",
    };
  }
  return {
    label: t.common.inStock,
    className: "bg-status-success-bg text-status-success-fg",
  };
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  if (typeof window === "undefined") return;
  const escapeCell = (cell: string | number) => {
    const raw = String(cell ?? "");
    const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
    if (/[",\n\r]/.test(safe)) {
      return `"${safe.replace(/"/g, '""')}"`;
    }
    return safe;
  };
  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
