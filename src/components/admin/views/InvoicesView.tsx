"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Printer,
  Mail,
  MessageCircle,
  Edit3,
  CheckCircle2,
  Receipt,
  IndianRupee,
  Clock,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { InvoiceRecord, InvoiceStatus, PaymentMethod, QuotationItem } from "@/lib/admin/types";
import {
  calcInvoiceTotals,
  formatINR,
  formatShortDate,
  makeId,
} from "@/lib/admin/format";
import { isSafeHttpUrl } from "@/lib/admin/super-admin";
import {
  PageHeader,
  StatCard,
  FilterTabs,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  EmptyState,
} from "../ui";
import { PrintableDocumentModal } from "../PrintableDocumentModal";

const INVOICE_STATUS_FILTERS = ["All", "Unpaid", "Partial", "Paid", "Overdue"] as const;
type InvoiceFilter = (typeof INVOICE_STATUS_FILTERS)[number];

function nextInvoiceNumber(existingNumbers: string[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 0;
  for (const num of existingNumbers) {
    const match = num.match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (val > maxSeq) maxSeq = val;
    }
  }
  return `INV-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

function buildWhatsAppInvoiceHref(
  inv: InvoiceRecord,
  resolvedName: string,
  resolvedPhone: string
): string {
  const totals = calcInvoiceTotals(inv);
  const safeLink = inv.paymentLink && isSafeHttpUrl(inv.paymentLink) ? inv.paymentLink : "";
  const lines = [
    `Hello ${resolvedName},`,
    ``,
    `Invoice *${inv.number}* from *OneFrame Studios*`,
    `Status: ${inv.status}`,
    `Total: ${formatINR(totals.total)}`,
    inv.advancePaid > 0 ? `Paid: ${formatINR(inv.advancePaid)}` : "",
    `*Amount Due: ${formatINR(totals.remaining)}*`,
    `Due Date: ${formatShortDate(inv.dueDate)}`,
    inv.paymentDetails ? `\nPayment Details:\n${inv.paymentDetails}` : "",
    safeLink ? `\nPay Online: ${safeLink}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const digits = resolvedPhone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines)}`;
}

export function InvoicesView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [filter, setFilter] = useState<InvoiceFilter>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InvoiceRecord | null>(null);
  const [previewInv, setPreviewInv] = useState<InvoiceRecord | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const [form, setForm] = useState(() => ({
    clientId: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    status: "Unpaid" as InvoiceStatus,
    paymentMethod: "UPI" as PaymentMethod,
    paymentDetails: "",
    paymentLink: "",
    discount: 0,
    taxPercent: 0,
    advancePaid: 0,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    notes: "Thank you for working with OneFrame Studios. Please share the payment screenshot/UTR after transfer.",
    items: [{ description: "Video Editing Services", qty: 1, rate: 3500 }] as QuotationItem[],
  }));

  const resolveClient = (inv: InvoiceRecord) => {
    const matched = inv.clientId ? state.clients.find((c) => c.id === inv.clientId) : undefined;
    return {
      name: inv.clientName?.trim() || matched?.name || "Client",
      email: inv.clientEmail?.trim() || matched?.email || "",
      phone: inv.clientPhone?.trim() || matched?.phone || "",
    };
  };

  const filtered = useMemo(() => {
    if (filter === "All") return state.invoices;
    if (filter === "Unpaid") {
      return state.invoices.filter((i) => i.status === "Unpaid" || i.status === "Sent" || i.status === "Draft");
    }
    return state.invoices.filter((i) => i.status === filter);
  }, [state.invoices, filter]);

  const metrics = useMemo(() => {
    const totalInvoiced = state.invoices.reduce((s, inv) => s + calcInvoiceTotals(inv).total, 0);
    const collected = state.invoices.reduce((s, inv) => s + (inv.advancePaid || 0), 0);
    const outstanding = state.invoices
      .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
      .reduce((s, inv) => s + calcInvoiceTotals(inv).remaining, 0);
    const overdueCount = state.invoices.filter((i) => i.status === "Overdue").length;
    return { totalInvoiced, collected, outstanding, overdueCount };
  }, [state.invoices]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      clientId: "",
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      status: "Unpaid",
      paymentMethod: "UPI",
      paymentDetails: "",
      paymentLink: "",
      discount: 0,
      taxPercent: state.settings.defaultTaxPercent || 0,
      advancePaid: 0,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      notes: "Thank you for working with OneFrame Studios. Please share the payment screenshot/UTR after transfer.",
      items: [{ description: "Video Editing Services", qty: 1, rate: 3500 }],
    });
    setModalOpen(true);
  };

  const openEdit = (inv: InvoiceRecord) => {
    const info = resolveClient(inv);
    setEditing(inv);
    setForm({
      clientId: inv.clientId || "",
      clientName: info.name === "Client" && !inv.clientName ? "" : info.name,
      clientEmail: info.email,
      clientPhone: info.phone,
      status: inv.status,
      paymentMethod: inv.paymentMethod,
      paymentDetails: inv.paymentDetails || "",
      paymentLink: inv.paymentLink || "",
      discount: inv.discount || 0,
      taxPercent: inv.taxPercent || 0,
      advancePaid: inv.advancePaid || 0,
      dueDate: inv.dueDate,
      notes: inv.notes || "",
      items: inv.items.length > 0 ? inv.items.map((i) => ({ ...i })) : [{ description: "", qty: 1, rate: 0 }],
    });
    setModalOpen(true);
  };

  const handleSelectClient = (clientId: string) => {
    const matched = state.clients.find((c) => c.id === clientId);
    setForm((prev) => ({
      ...prev,
      clientId,
      clientName: matched ? matched.name : prev.clientName,
      clientEmail: matched ? matched.email : prev.clientEmail,
      clientPhone: matched ? matched.phone : prev.clientPhone,
    }));
  };

  const handleSave = () => {
    const cleanItems = form.items.filter((i) => i.description.trim());
    if (cleanItems.length === 0) {
      pushToast("Add at least one invoice line item", "error");
      return;
    }
    if (form.paymentLink.trim() && !isSafeHttpUrl(form.paymentLink.trim())) {
      pushToast("Payment link must start with https:// or http://", "error");
      return;
    }

    const totals = calcInvoiceTotals({
      items: cleanItems,
      discount: Number(form.discount) || 0,
      taxPercent: Number(form.taxPercent) || 0,
      advancePaid: Number(form.advancePaid) || 0,
    });

    let resolvedStatus = form.status;
    if (totals.remaining === 0 && totals.total > 0) resolvedStatus = "Paid";
    else if (form.advancePaid > 0 && resolvedStatus === "Unpaid") resolvedStatus = "Partial";

    if (editing) {
      updateState(
        (prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) =>
            i.id === editing.id
              ? {
                  ...i,
                  clientId: form.clientId,
                  clientName: form.clientName.trim() || "Client",
                  clientEmail: form.clientEmail.trim(),
                  clientPhone: form.clientPhone.trim(),
                  items: cleanItems,
                  discount: Number(form.discount) || 0,
                  taxPercent: Number(form.taxPercent) || 0,
                  advancePaid: Number(form.advancePaid) || 0,
                  status: resolvedStatus,
                  paymentMethod: form.paymentMethod,
                  paymentDetails: form.paymentDetails.trim(),
                  paymentLink: form.paymentLink.trim(),
                  dueDate: form.dueDate,
                  paidDate: resolvedStatus === "Paid" ? i.paidDate || new Date().toISOString().slice(0, 10) : i.paidDate,
                  notes: form.notes.trim(),
                }
              : i
          ),
        }),
        { actor: state.settings.ownerName, action: "Updated invoice", entity: `${editing.number} · ${formatINR(totals.total)}`, category: "Finance" }
      );
      pushToast(`Updated ${editing.number}`, "success");
    } else {
      const number = nextInvoiceNumber(state.invoices.map((i) => i.number));
      const inv: InvoiceRecord = {
        id: makeId("inv"),
        number,
        clientId: form.clientId,
        clientName: form.clientName.trim() || "Client",
        clientEmail: form.clientEmail.trim(),
        clientPhone: form.clientPhone.trim(),
        projectId: "",
        items: cleanItems,
        discount: Number(form.discount) || 0,
        taxPercent: Number(form.taxPercent) || 0,
        advancePaid: Number(form.advancePaid) || 0,
        status: resolvedStatus,
        paymentMethod: form.paymentMethod,
        paymentDetails: form.paymentDetails.trim(),
        paymentLink: form.paymentLink.trim(),
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: form.dueDate,
        paidDate: resolvedStatus === "Paid" ? new Date().toISOString().slice(0, 10) : "",
        notes: form.notes.trim(),
      };
      updateState(
        (prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }),
        { actor: state.settings.ownerName, action: "Issued invoice", entity: `${number} · ${formatINR(totals.total)}`, category: "Finance" }
      );
      pushToast(`Invoice ${number} created`, "success");
    }
    setModalOpen(false);
  };

  const markPaid = (inv: InvoiceRecord) => {
    const totals = calcInvoiceTotals(inv);
    const today = new Date().toISOString().slice(0, 10);
    updateState(
      (prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) =>
          i.id === inv.id ? { ...i, status: "Paid", advancePaid: totals.total, paidDate: today } : i
        ),
        payments:
          totals.remaining > 0
            ? [
                {
                  id: makeId("pay"),
                  invoiceId: inv.id,
                  clientId: inv.clientId,
                  amount: totals.remaining,
                  method: inv.paymentMethod,
                  reference: `SETTLED-${inv.number}`,
                  date: today,
                  type: "Full",
                  notes: `Marked paid from Invoices view`,
                },
                ...prev.payments,
              ]
            : prev.payments,
      }),
      { actor: state.settings.ownerName, action: "Marked invoice paid", entity: `${inv.number} · ${formatINR(totals.total)}`, category: "Finance" }
    );
    pushToast(`${inv.number} marked Paid`, "success");
  };

  const handleSendEmail = async (inv: InvoiceRecord) => {
    const info = resolveClient(inv);
    if (!info.email) {
      pushToast("Add a client email address on this invoice first.", "error");
      openEdit(inv);
      return;
    }

    setSendingId(inv.id);
    try {
      const res = await fetch("/api/admin/invoices/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: inv.number,
          clientName: info.name,
          toEmail: info.email,
          items: inv.items,
          discount: inv.discount,
          taxPercent: inv.taxPercent,
          advancePaid: inv.advancePaid,
          dueDate: inv.dueDate,
          paymentDetails: inv.paymentDetails,
          paymentLink: inv.paymentLink,
          notes: inv.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        pushToast(data.error || "Failed to send invoice email", "error");
        return;
      }
      pushToast(
        data.sent ? `Invoice emailed to ${info.email}` : `Ready to send. ${data.message || "Configure MAILTRAP_TOKEN for live email delivery."}`,
        data.sent ? "success" : "info"
      );
    } catch {
      pushToast("Network error while sending invoice", "error");
    } finally {
      setSendingId(null);
    }
  };

  const formTotals = calcInvoiceTotals({
    items: form.items,
    discount: Number(form.discount) || 0,
    taxPercent: Number(form.taxPercent) || 0,
    advancePaid: Number(form.advancePaid) || 0,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing & Collections"
        title="Invoices & Payments"
        description="Auto-numbered invoices (INV-2026-001) with payment statuses, UPI/bank details, A4 PDF export, Email delivery, and WhatsApp reminders."
        actions={
          <>
            <Link
              href="/admin/quotations"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white/[0.045] hover:bg-white/[0.085] border border-white/[0.1] text-zinc-200 text-xs font-medium"
            >
              Quotations
            </Link>
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" /> New Invoice
            </PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Total Invoiced" value={formatINR(metrics.totalInvoiced)} accent="blue" icon={<Receipt className="w-4 h-4" />} />
        <StatCard label="Collected" value={formatINR(metrics.collected)} accent="emerald" icon={<IndianRupee className="w-4 h-4" />} />
        <StatCard label="Outstanding Due" value={formatINR(metrics.outstanding)} accent="amber" icon={<Clock className="w-4 h-4" />} />
        <StatCard label="Overdue Invoices" value={String(metrics.overdueCount)} accent="rose" icon={<AlertTriangle className="w-4 h-4" />} />
      </div>

      <FilterTabs<InvoiceFilter>
        tabs={INVOICE_STATUS_FILTERS.map((id) => ({
          id,
          label: id,
          count:
            id === "All"
              ? state.invoices.length
              : id === "Unpaid"
              ? state.invoices.filter((i) => i.status === "Unpaid" || i.status === "Sent" || i.status === "Draft").length
              : state.invoices.filter((i) => i.status === id).length,
        }))}
        value={filter}
        onChange={setFilter}
      />

      <SectionPanel noPadding>
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-5 h-5" />}
            title="No invoices found"
            description="Create an invoice from scratch or convert any Quotation into an auto-numbered invoice."
            action={
              <PrimaryButton onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Create Invoice
              </PrimaryButton>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Invoice</th>
                  <th className="py-3 px-4 whitespace-nowrap">Client</th>
                  <th className="py-3 px-4 whitespace-nowrap">Total</th>
                  <th className="py-3 px-4 whitespace-nowrap">Paid</th>
                  <th className="py-3 px-4 whitespace-nowrap">Due</th>
                  <th className="py-3 px-4 whitespace-nowrap">Due Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {filtered.map((inv) => {
                  const info = resolveClient(inv);
                  const t = calcInvoiceTotals(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-5 font-mono font-semibold text-white whitespace-nowrap">
                        {inv.number}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-zinc-200 whitespace-nowrap">{info.name}</div>
                        {info.email && <div className="text-[11px] text-zinc-500">{info.email}</div>}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">{formatINR(t.total)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-emerald-400 whitespace-nowrap">{formatINR(inv.advancePaid)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-amber-400 whitespace-nowrap">{formatINR(t.remaining)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-400 whitespace-nowrap">{formatShortDate(inv.dueDate)}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={inv.status} />
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1">
                          <GhostButton title="Preview / Print A4 PDF" onClick={() => setPreviewInv(inv)}>
                            <Printer className="w-3.5 h-3.5" />
                          </GhostButton>
                          <GhostButton
                            title="Send via Email"
                            disabled={sendingId === inv.id}
                            onClick={() => handleSendEmail(inv)}
                            className="text-[#38bdf8] hover:text-white"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </GhostButton>
                          <a
                            href={buildWhatsAppInvoiceHref(inv, info.name, info.phone)}
                            target="_blank"
                            rel="noreferrer"
                            title="Send via WhatsApp"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          {inv.status !== "Paid" && (
                            <GhostButton
                              title="Mark Paid"
                              onClick={() => markPaid(inv)}
                              className="text-emerald-400 hover:text-emerald-300"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </GhostButton>
                          )}
                          <GhostButton title="Edit" onClick={() => openEdit(inv)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </GhostButton>
                          <GhostButton
                            danger
                            title="Delete"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                invoices: prev.invoices.filter((x) => x.id !== inv.id),
                              }))
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </GhostButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionPanel>

      {/* Create / Edit Invoice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.number}` : `New Invoice (${nextInvoiceNumber(state.invoices.map((i) => i.number))})`}
        maxWidth="max-w-3xl"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>{editing ? "Save Changes" : "Issue Invoice"}</PrimaryButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {state.clients.length > 0 && (
              <div className="sm:col-span-2">
                <Field label="Fill from Existing Client (optional)">
                  <Select value={form.clientId} onChange={(e) => handleSelectClient(e.target.value)}>
                    <option value="">Custom / Standalone Client</option>
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
            <Field label="Client Name" required>
              <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder="Client or brand name" />
            </Field>
            <Field label="Client Email">
              <Input type="email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} placeholder="client@example.com" />
            </Field>
            <Field label="WhatsApp / Phone">
              <Input value={form.clientPhone} onChange={(e) => setForm({ ...form, clientPhone: e.target.value })} placeholder="+91 98765 43210" />
            </Field>
            <Field label="Due Date">
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label="Payment Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as InvoiceStatus })}>
                <option value="Unpaid">Unpaid</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
                <option value="Draft">Draft</option>
                <option value="Cancelled">Cancelled</option>
              </Select>
            </Field>
            <Field label="Payment Method">
              <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}>
                <option>UPI</option>
                <option>Bank Transfer</option>
                <option>Razorpay</option>
                <option>Stripe</option>
                <option>Cash</option>
              </Select>
            </Field>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">Line Items</span>
              <GhostButton onClick={() => setForm({ ...form, items: [...form.items, { description: "", qty: 1, rate: 0 }] })}>
                + Add Line
              </GhostButton>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <Input
                    value={item.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        items: form.items.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)),
                      })
                    }
                    placeholder="Service description"
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    type="number"
                    min={0}
                    value={item.qty}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        items: form.items.map((it, i) => (i === idx ? { ...it, qty: Number(e.target.value) } : it)),
                      })
                    }
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min={0}
                    value={item.rate}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        items: form.items.map((it, i) => (i === idx ? { ...it, rate: Number(e.target.value) } : it)),
                      })
                    }
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <GhostButton danger onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </GhostButton>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-white/[0.06]">
            <Field label="Discount (₹)">
              <Input type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} />
            </Field>
            <Field label="Tax / GST (%)">
              <Input type="number" min={0} max={100} value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })} />
            </Field>
            <Field label="Advance / Paid (₹)">
              <Input type="number" min={0} value={form.advancePaid} onChange={(e) => setForm({ ...form, advancePaid: Number(e.target.value) })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Payment Link (Razorpay / Stripe / UPI)">
              <Input
                value={form.paymentLink}
                onChange={(e) => setForm({ ...form, paymentLink: e.target.value })}
                placeholder="https://rzp.io/l/..."
              />
            </Field>
            <Field label="UPI ID / Bank Details">
              <Input
                value={form.paymentDetails}
                onChange={(e) => setForm({ ...form, paymentDetails: e.target.value })}
                placeholder="UPI: studio@upi · IFSC / Acct No."
              />
            </Field>
          </div>

          <Field label="Invoice Notes">
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="min-h-[60px]" />
          </Field>

          <div className="rounded-xl bg-[#090C12] border border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="text-zinc-400">
              Total {formatINR(formTotals.total)} · Paid {formatINR(form.advancePaid)}
            </div>
            <div className="text-base font-semibold text-amber-400 tabular-nums">
              Balance Due: {formatINR(formTotals.remaining)}
            </div>
          </div>
        </div>
      </Modal>

      {/* Crisp A4 Printable Invoice Modal */}
      <PrintableDocumentModal
        open={Boolean(previewInv)}
        onClose={() => setPreviewInv(null)}
        title={previewInv ? `Invoice ${previewInv.number}` : "Invoice"}
        toolbarExtra={
          previewInv && (() => {
            const info = resolveClient(previewInv);
            return (
              <>
                <SecondaryButton
                  className="h-8 text-xs"
                  disabled={sendingId === previewInv.id}
                  onClick={() => handleSendEmail(previewInv)}
                >
                  <Mail className="w-3.5 h-3.5" /> {sendingId === previewInv.id ? "Sending..." : "Email"}
                </SecondaryButton>
                <a
                  href={buildWhatsAppInvoiceHref(previewInv, info.name, info.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </>
            );
          })()
        }
      >
        {previewInv && (() => {
          const info = resolveClient(previewInv);
          const t = calcInvoiceTotals(previewInv);
          const safeLink = previewInv.paymentLink && isSafeHttpUrl(previewInv.paymentLink) ? previewInv.paymentLink : "";
          return (
            <div className="space-y-8 text-zinc-900">
              <div className="flex items-start justify-between border-b border-zinc-200 pb-6">
                <div>
                  <div className="text-2xl font-bold tracking-tight text-zinc-950">{state.settings.studioName}</div>
                  <div className="text-xs text-zinc-500 mt-1">{state.settings.tagline}</div>
                  {state.website.contactEmail && (
                    <div className="text-xs text-zinc-600 mt-1">{state.website.contactEmail}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#007fd4]">Invoice</div>
                  <div className="text-lg font-mono font-bold text-zinc-950 mt-1">{previewInv.number}</div>
                  <div className="text-xs text-zinc-500 mt-1">Issued: {formatShortDate(previewInv.issueDate)}</div>
                  <div className="text-xs text-zinc-500">Due: {formatShortDate(previewInv.dueDate)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1">Billed To</div>
                  <div className="text-sm font-semibold text-zinc-900">{info.name}</div>
                  {info.email && <div className="text-zinc-600 mt-0.5">{info.email}</div>}
                  {info.phone && <div className="text-zinc-600 mt-0.5">{info.phone}</div>}
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1">Status</div>
                  <div className="text-sm font-bold text-zinc-900 uppercase">{previewInv.status}</div>
                  <div className="text-zinc-500 mt-0.5">Method: {previewInv.paymentMethod}</div>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-y-2 border-zinc-900 text-[11px] uppercase tracking-wider text-zinc-600">
                    <th className="py-2.5">Description</th>
                    <th className="py-2.5 text-center w-20">Qty</th>
                    <th className="py-2.5 text-right w-28">Rate</th>
                    <th className="py-2.5 text-right w-28">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {previewInv.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3 text-zinc-900 font-medium">{item.description}</td>
                      <td className="py-3 text-center font-mono text-zinc-600">{item.qty}</td>
                      <td className="py-3 text-right font-mono text-zinc-600">{formatINR(item.rate)}</td>
                      <td className="py-3 text-right font-mono font-semibold text-zinc-900">{formatINR(item.qty * item.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-72 space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span>{formatINR(t.subtotal)}</span>
                  </div>
                  {previewInv.discount > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>Discount</span>
                      <span>-{formatINR(previewInv.discount)}</span>
                    </div>
                  )}
                  {previewInv.taxPercent > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>GST / Tax ({previewInv.taxPercent}%)</span>
                      <span>{formatINR(t.taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-zinc-900 border-t border-zinc-300 pt-2">
                    <span>Total</span>
                    <span>{formatINR(t.total)}</span>
                  </div>
                  {previewInv.advancePaid > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Paid / Advance</span>
                      <span>-{formatINR(previewInv.advancePaid)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-[#007fd4] border-t-2 border-zinc-900 pt-2">
                    <span>Balance Due</span>
                    <span>{formatINR(t.remaining)}</span>
                  </div>
                </div>
              </div>

              {(previewInv.paymentDetails || safeLink) && (
                <div className="rounded-lg bg-sky-50 border border-sky-200 p-4 text-xs text-zinc-800 space-y-1.5">
                  <div className="font-semibold text-zinc-950">Payment Details</div>
                  {previewInv.paymentDetails && (
                    <div className="whitespace-pre-wrap">{previewInv.paymentDetails}</div>
                  )}
                  {safeLink && (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#007fd4] font-medium underline"
                    >
                      {safeLink} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {previewInv.notes && (
                <div className="text-xs text-zinc-500 whitespace-pre-wrap leading-relaxed border-t border-zinc-200 pt-4">
                  {previewInv.notes}
                </div>
              )}
            </div>
          );
        })()}
      </PrintableDocumentModal>
    </div>
  );
}
