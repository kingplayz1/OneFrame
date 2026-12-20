import { InvoiceRecord, QuotationItem } from "./types";

export function formatINR(amount: number, currency: "INR" | "USD" = "INR"): string {
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function calcItemsSubtotal(items: QuotationItem[]): number {
  return items.reduce((sum, item) => sum + item.qty * item.rate, 0);
}

export function calcInvoiceTotals(inv: Pick<InvoiceRecord, "items" | "discount" | "taxPercent" | "advancePaid">) {
  const subtotal = calcItemsSubtotal(inv.items);
  const taxable = Math.max(0, subtotal - inv.discount);
  const taxAmount = Math.round((taxable * inv.taxPercent) / 100);
  const total = taxable + taxAmount;
  const remaining = Math.max(0, total - inv.advancePaid);
  return { subtotal, taxAmount, total, remaining };
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (v: string | number) => {
    const str = String(v ?? "");
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (
    ["paid", "won", "approved", "completed", "delivered", "converted", "active", "vip", "published", "accepted", "done", "available", "resolved", "confirmed"].includes(s)
  ) {
    return "text-emerald-400";
  }
  if (
    ["overdue", "cancelled", "lost", "rejected", "refunded", "urgent", "overbooked", "declined", "high"].includes(s)
  ) {
    return "text-rose-400";
  }
  if (
    ["unpaid", "pending", "waiting for advance", "revision requested", "client review", "internal review", "partial", "negotiation", "busy", "in progress", "review", "unread", "open", "medium", "proposal sent", "quoted", "advance paid"].includes(s)
  ) {
    return "text-amber-400";
  }
  if (["editing", "processing", "assigned to editor", "interested", "contacted", "brief received", "sent", "new", "new project"].includes(s)) {
    return "text-[#38bdf8]";
  }
  return "text-zinc-400";
}

export function statusDotColor(status: string): string {
  const s = status.toLowerCase();
  if (
    ["paid", "won", "approved", "completed", "delivered", "converted", "active", "vip", "published", "accepted", "done", "available", "resolved", "confirmed"].includes(s)
  ) {
    return "bg-emerald-400";
  }
  if (
    ["overdue", "cancelled", "lost", "rejected", "refunded", "urgent", "overbooked", "declined", "high"].includes(s)
  ) {
    return "bg-rose-400";
  }
  if (
    ["unpaid", "pending", "waiting for advance", "revision requested", "client review", "internal review", "partial", "negotiation", "busy", "in progress", "review", "unread", "open", "medium", "proposal sent", "quoted", "advance paid"].includes(s)
  ) {
    return "bg-amber-400";
  }
  if (["editing", "processing", "assigned to editor", "interested", "contacted", "brief received", "sent", "new", "new project"].includes(s)) {
    return "bg-[#38bdf8]";
  }
  return "bg-zinc-500";
}
