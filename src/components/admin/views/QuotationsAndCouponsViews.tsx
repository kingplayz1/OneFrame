"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  ArrowRight,
  Printer,
  Mail,
  MessageCircle,
  Edit3,
  FileSpreadsheet,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { CouponRecord, QuotationItem, QuotationRecord } from "@/lib/admin/types";
import { calcItemsSubtotal, formatINR, formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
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
  Switch,
  EmptyState,
} from "../ui";
import { PrintableDocumentModal } from "../PrintableDocumentModal";

const LINE_PRESETS: QuotationItem[] = [
  { description: "Video Editing (Long-form / YouTube)", qty: 1, rate: 3500 },
  { description: "Shorts / Reels Editing", qty: 5, rate: 500 },
  { description: "Motion Graphics & Transitions", qty: 1, rate: 1800 },
  { description: "Color Grading (Cinema LUT / Grade)", qty: 1, rate: 1500 },
  { description: "Thumbnail Design", qty: 2, rate: 600 },
];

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

function calcQuoteTotals(items: QuotationItem[], discount: number, taxPercent: number) {
  const subtotal = calcItemsSubtotal(items);
  const taxable = Math.max(0, subtotal - (Number(discount) || 0));
  const taxAmount = Math.round((taxable * (Number(taxPercent) || 0)) / 100);
  const total = taxable + taxAmount;
  return { subtotal, taxAmount, total };
}

function buildWhatsAppQuoteHref(q: QuotationRecord, resolvedName: string, resolvedPhone: string): string {
  const totals = calcQuoteTotals(q.items, q.discount, q.taxPercent ?? 0);
  const lines = [
    `Hello ${resolvedName},`,
    ``,
    `Here is your quotation from *OneFrame Studios*:`,
    `Quote: ${q.code} — ${q.title}`,
    `Valid Until: ${formatShortDate(q.validUntil)}`,
    ``,
    ...q.items.map((i) => `• ${i.description} (${i.qty} × ${formatINR(i.rate)}) = ${formatINR(i.qty * i.rate)}`),
    ``,
    q.discount > 0 ? `Discount: -${formatINR(q.discount)}` : "",
    (q.taxPercent ?? 0) > 0 ? `GST / Tax (${q.taxPercent}%): ${formatINR(totals.taxAmount)}` : "",
    `*Total: ${formatINR(totals.total)}*`,
    q.notes ? `\nNotes: ${q.notes}` : "",
    `\nView studio: https://oneframestudios.com/services`,
  ]
    .filter(Boolean)
    .join("\n");

  const digits = resolvedPhone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines)}`;
}

export function QuotationsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuotationRecord | null>(null);
  const [previewQuote, setPreviewQuote] = useState<QuotationRecord | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const [form, setForm] = useState(() => ({
    clientId: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    title: "",
    discount: 0,
    taxPercent: 0,
    validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: "Draft" as QuotationRecord["status"],
    notes: "50% advance to lock an editor slot. 2 revision rounds included.",
    items: [{ description: "Video Editing (Long-form / YouTube)", qty: 1, rate: 3500 }] as QuotationItem[],
  }));

  const resolveClient = (q: QuotationRecord) => {
    const matched = q.clientId ? state.clients.find((c) => c.id === q.clientId) : undefined;
    return {
      name: q.clientName?.trim() || matched?.name || "Client",
      email: q.clientEmail?.trim() || matched?.email || "",
      phone: q.clientPhone?.trim() || matched?.phone || "",
    };
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      clientId: "",
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      title: "",
      discount: 0,
      taxPercent: state.settings.defaultTaxPercent || 0,
      validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      status: "Draft",
      notes: "50% advance to lock an editor slot. 2 revision rounds included.",
      items: [{ description: "Video Editing (Long-form / YouTube)", qty: 1, rate: 3500 }],
    });
    setModalOpen(true);
  };

  const openEdit = (q: QuotationRecord) => {
    const info = resolveClient(q);
    setEditing(q);
    setForm({
      clientId: q.clientId || "",
      clientName: info.name === "Client" && !q.clientName ? "" : info.name,
      clientEmail: info.email,
      clientPhone: info.phone,
      title: q.title,
      discount: q.discount || 0,
      taxPercent: q.taxPercent ?? 0,
      validUntil: q.validUntil,
      status: q.status,
      notes: q.notes || "",
      items: q.items.length > 0 ? q.items.map((i) => ({ ...i })) : [{ description: "", qty: 1, rate: 0 }],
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
    if (!form.title.trim()) {
      pushToast("Enter a project title for the quotation", "error");
      return;
    }
    const cleanItems = form.items.filter((i) => i.description.trim());
    if (cleanItems.length === 0) {
      pushToast("Add at least one line item", "error");
      return;
    }

    if (editing) {
      updateState(
        (prev) => ({
          ...prev,
          quotations: prev.quotations.map((q) =>
            q.id === editing.id
              ? {
                  ...q,
                  clientId: form.clientId,
                  clientName: form.clientName.trim(),
                  clientEmail: form.clientEmail.trim(),
                  clientPhone: form.clientPhone.trim(),
                  title: form.title.trim(),
                  items: cleanItems,
                  discount: Number(form.discount) || 0,
                  taxPercent: Number(form.taxPercent) || 0,
                  status: form.status,
                  validUntil: form.validUntil,
                  notes: form.notes.trim(),
                }
              : q
          ),
        }),
        { actor: state.settings.ownerName, action: "Updated quotation", entity: `${editing.code} · ${form.title}`, category: "Finance" }
      );
      pushToast(`Updated ${editing.code}`, "success");
    } else {
      const year = new Date().getFullYear();
      const seq = String(state.quotations.length + 1).padStart(3, "0");
      const code = `QT-${year}-${seq}`;
      const record: QuotationRecord = {
        id: makeId("qt"),
        code,
        clientId: form.clientId,
        clientName: form.clientName.trim() || "Client",
        clientEmail: form.clientEmail.trim(),
        clientPhone: form.clientPhone.trim(),
        title: form.title.trim(),
        items: cleanItems,
        discount: Number(form.discount) || 0,
        taxPercent: Number(form.taxPercent) || 0,
        status: form.status,
        validUntil: form.validUntil,
        notes: form.notes.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      updateState(
        (prev) => ({ ...prev, quotations: [record, ...prev.quotations] }),
        { actor: state.settings.ownerName, action: "Created quotation", entity: `${code} · ${record.title}`, category: "Finance" }
      );
      pushToast(`Created ${code}`, "success");
    }
    setModalOpen(false);
  };

  const handleSendEmail = async (q: QuotationRecord) => {
    const info = resolveClient(q);
    if (!info.email) {
      pushToast("Add a client email on this quotation first.", "error");
      openEdit(q);
      return;
    }

    setSendingId(q.id);
    try {
      const res = await fetch("/api/admin/quotations/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: q.code,
          title: q.title,
          clientName: info.name,
          toEmail: info.email,
          items: q.items,
          discount: q.discount,
          taxPercent: q.taxPercent ?? 0,
          validUntil: q.validUntil,
          notes: q.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        pushToast(data.error || "Failed to send quotation email", "error");
        return;
      }
      updateState(
        (prev) => ({
          ...prev,
          quotations: prev.quotations.map((x) => (x.id === q.id && x.status === "Draft" ? { ...x, status: "Sent" } : x)),
        }),
        { actor: state.settings.ownerName, action: data.sent ? "Emailed quotation" : "Marked quotation sent", entity: `${q.code} → ${info.email}`, category: "Finance" }
      );
      pushToast(
        data.sent ? `Quotation emailed to ${info.email}` : `Marked sent. ${data.message || "Configure MAILTRAP_TOKEN for live delivery."}`,
        data.sent ? "success" : "info"
      );
    } catch {
      pushToast("Network error while sending email", "error");
    } finally {
      setSendingId(null);
    }
  };

  const convertToInvoice = (q: QuotationRecord) => {
    const info = resolveClient(q);
    const num = nextInvoiceNumber(state.invoices.map((i) => i.number));
    updateState(
      (prev) => ({
        ...prev,
        quotations: prev.quotations.map((x) => (x.id === q.id ? { ...x, status: "Converted" } : x)),
        invoices: [
          {
            id: makeId("inv"),
            number: num,
            clientId: q.clientId,
            clientName: info.name,
            clientEmail: info.email,
            clientPhone: info.phone,
            projectId: "",
            items: q.items.map((i) => ({ ...i })),
            discount: q.discount || 0,
            taxPercent: q.taxPercent ?? prev.settings.defaultTaxPercent ?? 0,
            advancePaid: 0,
            status: "Unpaid",
            paymentMethod: "UPI",
            paymentDetails: "",
            paymentLink: "",
            issueDate: new Date().toISOString().slice(0, 10),
            dueDate: q.validUntil || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            paidDate: "",
            notes: q.notes ? `Converted from ${q.code}.\n${q.notes}` : `Converted from ${q.code}`,
          },
          ...prev.invoices,
        ],
      }),
      { actor: state.settings.ownerName, action: "Converted quote to invoice", entity: `${q.code} → ${num}`, category: "Finance" }
    );
    pushToast(`Invoice ${num} created from ${q.code}`, "success");
  };

  const formTotals = calcQuoteTotals(form.items, form.discount, form.taxPercent);
  const pipelineTotal = useMemo(
    () => state.quotations.reduce((s, q) => s + calcQuoteTotals(q.items, q.discount, q.taxPercent ?? 0).total, 0),
    [state.quotations]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales & Estimates"
        title="Quotations"
        description="Build itemized quotes with tax & discounts, export crisp A4 PDFs, share via Email or WhatsApp, and convert directly to invoices."
        actions={
          <>
            <Link
              href="/admin/invoices"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white/[0.045] hover:bg-white/[0.085] border border-white/[0.1] text-zinc-200 text-xs font-medium"
            >
              View Invoices
            </Link>
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" /> New Quotation
            </PrimaryButton>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Total Quotations</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">{state.quotations.length}</div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Quoted Value</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-[#38bdf8] mt-1">{formatINR(pipelineTotal)}</div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Converted</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-emerald-400 mt-1">
            {state.quotations.filter((q) => q.status === "Converted").length}
          </div>
        </div>
        <div className="admin-panel rounded-xl px-4 py-3.5">
          <div className="text-[11px] text-zinc-400">Pending / Sent</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-amber-400 mt-1">
            {state.quotations.filter((q) => q.status === "Sent" || q.status === "Draft").length}
          </div>
        </div>
      </div>

      <SectionPanel noPadding>
        {state.quotations.length === 0 ? (
          <EmptyState
            icon={<FileSpreadsheet className="w-5 h-5" />}
            title="No quotations yet"
            description="Create an itemized quotation for editing, motion graphics, or color grading and send it via Email or WhatsApp."
            action={
              <PrimaryButton onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" /> Create First Quotation
              </PrimaryButton>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Quote</th>
                  <th className="py-3 px-4 whitespace-nowrap">Client</th>
                  <th className="py-3 px-4 whitespace-nowrap">Items</th>
                  <th className="py-3 px-4 whitespace-nowrap">Total</th>
                  <th className="py-3 px-4 whitespace-nowrap">Valid Until</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {state.quotations.map((q) => {
                  const info = resolveClient(q);
                  const totals = calcQuoteTotals(q.items, q.discount, q.taxPercent ?? 0);
                  return (
                    <tr key={q.id} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-5">
                        <div className="font-medium text-white">{q.title}</div>
                        <div className="text-[11px] font-mono text-zinc-500">{q.code}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-zinc-200 whitespace-nowrap">{info.name}</div>
                        {info.email && <div className="text-[11px] text-zinc-500">{info.email}</div>}
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-400">{q.items.length}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">{formatINR(totals.total)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-400 whitespace-nowrap">{formatShortDate(q.validUntil)}</td>
                      <td className="py-3 px-4 whitespace-nowrap"><StatusLabel status={q.status} /></td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1">
                          <GhostButton title="Preview / Print PDF" onClick={() => setPreviewQuote(q)}>
                            <Printer className="w-3.5 h-3.5" />
                          </GhostButton>
                          <GhostButton
                            title="Send via Email"
                            disabled={sendingId === q.id}
                            onClick={() => handleSendEmail(q)}
                            className="text-[#38bdf8] hover:text-white"
                          >
                            <Mail className="w-3.5 h-3.5" />
                          </GhostButton>
                          <a
                            href={buildWhatsAppQuoteHref(q, info.name, info.phone)}
                            target="_blank"
                            rel="noreferrer"
                            title="Share on WhatsApp"
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          <GhostButton title="Edit" onClick={() => openEdit(q)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </GhostButton>
                          {q.status !== "Converted" && (
                            <SecondaryButton onClick={() => convertToInvoice(q)} className="h-7 px-2.5 text-[11px]">
                              To Invoice <ArrowRight className="w-3 h-3" />
                            </SecondaryButton>
                          )}
                          <GhostButton
                            danger
                            title="Delete"
                            onClick={() =>
                              updateState((prev) => ({
                                ...prev,
                                quotations: prev.quotations.filter((x) => x.id !== q.id),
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

      {/* Create / Edit Quotation Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.code}` : "New Quotation"}
        maxWidth="max-w-3xl"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>{editing ? "Save Changes" : "Save Quotation"}</PrimaryButton>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Field label="Project Title" required>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Monthly YouTube & Reels Editing Package"
                />
              </Field>
            </div>
            {state.clients.length > 0 && (
              <div className="sm:col-span-2">
                <Field label="Fill from Existing Client (optional)">
                  <Select value={form.clientId} onChange={(e) => handleSelectClient(e.target.value)}>
                    <option value="">Custom / New Client</option>
                    {state.clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.email ? ` (${c.email})` : ""}</option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
            <Field label="Client Name" required>
              <Input
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="Client or brand name"
              />
            </Field>
            <Field label="Client Email">
              <Input
                type="email"
                value={form.clientEmail}
                onChange={(e) => setForm({ ...form, clientEmail: e.target.value })}
                placeholder="client@example.com"
              />
            </Field>
            <Field label="WhatsApp / Phone">
              <Input
                value={form.clientPhone}
                onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                placeholder="+91 98765 43210"
              />
            </Field>
            <Field label="Valid Until">
              <Input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
              />
            </Field>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-200">Line Items</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {LINE_PRESETS.slice(0, 3).map((preset) => (
                  <button
                    key={preset.description}
                    type="button"
                    onClick={() => setForm({ ...form, items: [...form.items, { ...preset }] })}
                    className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10px] text-zinc-300 cursor-pointer"
                  >
                    + {preset.description.split(" ")[0]}
                  </button>
                ))}
                <GhostButton onClick={() => setForm({ ...form, items: [...form.items, { description: "", qty: 1, rate: 0 }] })}>
                  + Custom Line
                </GhostButton>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider text-zinc-500 px-1">
              <div className="col-span-6">Service / Description</div>
              <div className="col-span-2">Qty</div>
              <div className="col-span-2">Rate (₹)</div>
              <div className="col-span-1 text-right">Amt</div>
              <div className="col-span-1" />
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
                    placeholder="Editing / motion graphics / color grading..."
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
                <div className="col-span-2">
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
                <div className="col-span-1 text-right font-mono text-[11px] text-zinc-300 tabular-nums">
                  {formatINR(item.qty * item.rate)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <GhostButton
                    danger
                    onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </GhostButton>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-white/[0.06]">
            <Field label="Discount (₹)">
              <Input
                type="number"
                min={0}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })}
              />
            </Field>
            <Field label="Tax / GST (%)">
              <Input
                type="number"
                min={0}
                max={100}
                value={form.taxPercent}
                onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
              />
            </Field>
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as QuotationRecord["status"] })}
              >
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Accepted">Accepted</option>
                <option value="Declined">Declined</option>
                <option value="Converted">Converted</option>
              </Select>
            </Field>
          </div>

          <Field label="Notes / Terms">
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="min-h-[68px]"
            />
          </Field>

          <div className="rounded-xl bg-[#090C12] border border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="text-zinc-400">
              Subtotal {formatINR(formTotals.subtotal)}
              {form.discount > 0 ? ` · Discount -${formatINR(form.discount)}` : ""}
              {form.taxPercent > 0 ? ` · Tax (${form.taxPercent}%) ${formatINR(formTotals.taxAmount)}` : ""}
            </div>
            <div className="text-base font-semibold text-white tabular-nums">
              Total: {formatINR(formTotals.total)}
            </div>
          </div>
        </div>
      </Modal>

      {/* Crisp A4 Print / PDF Quotation Modal */}
      <PrintableDocumentModal
        open={Boolean(previewQuote)}
        onClose={() => setPreviewQuote(null)}
        title={previewQuote ? `Quotation ${previewQuote.code}` : "Quotation"}
        toolbarExtra={
          previewQuote && (() => {
            const info = resolveClient(previewQuote);
            return (
              <>
                <SecondaryButton
                  className="h-8 text-xs"
                  disabled={sendingId === previewQuote.id}
                  onClick={() => handleSendEmail(previewQuote)}
                >
                  <Mail className="w-3.5 h-3.5" /> {sendingId === previewQuote.id ? "Sending..." : "Email"}
                </SecondaryButton>
                <a
                  href={buildWhatsAppQuoteHref(previewQuote, info.name, info.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
                {previewQuote.status !== "Converted" && (
                  <SecondaryButton
                    className="h-8 text-xs"
                    onClick={() => {
                      convertToInvoice(previewQuote);
                      setPreviewQuote(null);
                    }}
                  >
                    <ArrowRight className="w-3.5 h-3.5" /> To Invoice
                  </SecondaryButton>
                )}
              </>
            );
          })()
        }
      >
        {previewQuote && (() => {
          const info = resolveClient(previewQuote);
          const totals = calcQuoteTotals(previewQuote.items, previewQuote.discount, previewQuote.taxPercent ?? 0);
          return (
            <div className="space-y-8 text-zinc-900">
              <div className="flex items-start justify-between border-b border-zinc-200 pb-6">
                <div>
                  <div className="text-2xl font-bold tracking-tight text-zinc-950">
                    {state.settings.studioName}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">{state.settings.tagline}</div>
                  {state.website.contactEmail && (
                    <div className="text-xs text-zinc-600 mt-1">{state.website.contactEmail}</div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#007fd4]">Quotation</div>
                  <div className="text-lg font-mono font-bold text-zinc-950 mt-1">{previewQuote.code}</div>
                  <div className="text-xs text-zinc-500 mt-1">Issued: {formatShortDate(previewQuote.createdAt)}</div>
                  <div className="text-xs text-zinc-500">Valid Until: {formatShortDate(previewQuote.validUntil)}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1">Prepared For</div>
                  <div className="text-sm font-semibold text-zinc-900">{info.name}</div>
                  {info.email && <div className="text-zinc-600 mt-0.5">{info.email}</div>}
                  {info.phone && <div className="text-zinc-600 mt-0.5">{info.phone}</div>}
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-1">Project</div>
                  <div className="text-sm font-semibold text-zinc-900">{previewQuote.title}</div>
                  <div className="text-zinc-500 mt-0.5">Status: {previewQuote.status}</div>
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
                  {previewQuote.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3 text-zinc-900 font-medium">{item.description}</td>
                      <td className="py-3 text-center font-mono text-zinc-600">{item.qty}</td>
                      <td className="py-3 text-right font-mono text-zinc-600">{formatINR(item.rate)}</td>
                      <td className="py-3 text-right font-mono font-semibold text-zinc-900">
                        {formatINR(item.qty * item.rate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-72 space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal</span>
                    <span>{formatINR(totals.subtotal)}</span>
                  </div>
                  {previewQuote.discount > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>Discount</span>
                      <span>-{formatINR(previewQuote.discount)}</span>
                    </div>
                  )}
                  {(previewQuote.taxPercent ?? 0) > 0 && (
                    <div className="flex justify-between text-zinc-600">
                      <span>GST / Tax ({previewQuote.taxPercent}%)</span>
                      <span>{formatINR(totals.taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-zinc-950 border-t-2 border-zinc-900 pt-2">
                    <span>Total</span>
                    <span>{formatINR(totals.total)}</span>
                  </div>
                </div>
              </div>

              {previewQuote.notes && (
                <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-4 text-xs text-zinc-600 whitespace-pre-wrap leading-relaxed">
                  <div className="font-semibold text-zinc-800 mb-1">Terms & Notes</div>
                  {previewQuote.notes}
                </div>
              )}

              <div className="text-[11px] text-zinc-400 text-center border-t border-zinc-200 pt-4">
                OneFrame Studios · https://oneframestudios.com · Thank you for choosing our post-production team.
              </div>
            </div>
          );
        })()}
      </PrintableDocumentModal>
    </div>
  );
}

export function CouponsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    discountType: "Percent" as CouponRecord["discountType"],
    value: 15,
    minOrder: 2000,
    maxUses: 50,
    expiresAt: "2027-03-31",
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    const code = form.code.trim().toUpperCase();
    updateState(
      (prev) => ({
        ...prev,
        coupons: [
          {
            id: makeId("cpn"),
            ...form,
            code,
            usageCount: 0,
            active: true,
          },
          ...prev.coupons,
        ],
      }),
      { actor: state.settings.ownerName, action: "Created coupon", entity: code, category: "Finance" }
    );
    pushToast(`Coupon ${code} created`, "success");
    setOpen(false);
    setForm({ ...form, code: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons & Discounts"
        description="Promotional codes for launch campaigns, creator referrals, and retainer renewals."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Coupon
          </PrimaryButton>
        }
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-5 whitespace-nowrap">Code</th>
                <th className="py-3 px-4 whitespace-nowrap">Discount</th>
                <th className="py-3 px-4 whitespace-nowrap">Min Order</th>
                <th className="py-3 px-4 whitespace-nowrap">Usage</th>
                <th className="py-3 px-4 whitespace-nowrap">Expires</th>
                <th className="py-3 px-4 whitespace-nowrap">Active</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {state.coupons.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.025]">
                  <td className="py-3 px-5 font-mono font-semibold text-white">{c.code}</td>
                  <td className="py-3 px-4 font-mono text-emerald-400">
                    {c.discountType === "Percent" ? `${c.value}%` : formatINR(c.value)}
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-300">{formatINR(c.minOrder)}</td>
                  <td className="py-3 px-4 font-mono text-zinc-300">{c.usageCount} / {c.maxUses}</td>
                  <td className="py-3 px-4 font-mono text-zinc-400">{formatShortDate(c.expiresAt)}</td>
                  <td className="py-3 px-4">
                    <Switch
                      checked={c.active}
                      onChange={(next) =>
                        updateState((prev) => ({
                          ...prev,
                          coupons: prev.coupons.map((x) => (x.id === c.id ? { ...x, active: next } : x)),
                        }))
                      }
                    />
                  </td>
                  <td className="py-3 px-5 text-right">
                    <GhostButton
                      danger
                      onClick={() =>
                        updateState((prev) => ({ ...prev, coupons: prev.coupons.filter((x) => x.id !== c.id) }))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </GhostButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionPanel>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New Coupon"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Create Coupon</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Coupon Code" required>
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CREATOR15" />
          </Field>
          <Field label="Type">
            <Select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as CouponRecord["discountType"] })}>
              <option value="Percent">Percent (%)</option>
              <option value="Fixed">Fixed (₹)</option>
            </Select>
          </Field>
          <Field label="Value">
            <Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
          </Field>
          <Field label="Min Order (₹)">
            <Input type="number" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} />
          </Field>
          <Field label="Max Uses">
            <Input type="number" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })} />
          </Field>
          <Field label="Expiry Date">
            <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
