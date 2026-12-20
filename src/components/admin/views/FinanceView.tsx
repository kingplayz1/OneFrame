"use client";

import React, { useMemo, useState } from "react";
import { Plus, Download, Printer, IndianRupee, Clock, TrendingUp, Wallet, RotateCcw } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { ExpenseRecord, InvoiceRecord, PaymentMethod, QuotationItem } from "@/lib/admin/types";
import {
  calcInvoiceTotals,
  exportToCsv,
  formatINR,
  formatShortDate,
  makeId,
} from "@/lib/admin/format";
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
} from "../ui";

export function FinanceView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [tab, setTab] = useState<"invoices" | "payments" | "expenses">("invoices");
  const [invModal, setInvModal] = useState(false);
  const [payModal, setPayModal] = useState(false);
  const [expModal, setExpModal] = useState(false);
  const [previewInv, setPreviewInv] = useState<InvoiceRecord | null>(null);

  const [invForm, setInvForm] = useState({
    clientId: state.clients[0]?.id ?? "",
    projectId: state.projects[0]?.id ?? "",
    discount: 0,
    taxPercent: state.settings.defaultTaxPercent,
    advancePaid: 1300,
    dueDate: "2026-12-30",
    paymentMethod: "UPI" as PaymentMethod,
    items: [{ description: "Shorts Editing Package", qty: 1, rate: 2600 }] as QuotationItem[],
  });

  const [payForm, setPayForm] = useState({
    invoiceId: state.invoices[0]?.id ?? "",
    amount: 1300,
    method: "UPI" as PaymentMethod,
    reference: "",
    type: "Balance" as "Advance" | "Balance" | "Full" | "Refund",
  });

  const [expForm, setExpForm] = useState({
    category: "Editor Payout" as ExpenseRecord["category"],
    vendor: "",
    description: "",
    amount: 1200,
    editorId: state.team[0]?.id ?? "",
  });

  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? "Client";

  const summary = useMemo(() => {
    const collected = state.payments
      .filter((p) => p.type !== "Refund")
      .reduce((s, p) => s + p.amount, 0);
    const advances = state.payments
      .filter((p) => p.type === "Advance")
      .reduce((s, p) => s + p.amount, 0);
    const refunded = state.payments
      .filter((p) => p.type === "Refund")
      .reduce((s, p) => s + p.amount, 0);
    const outstanding = state.invoices
      .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
      .reduce((s, inv) => s + calcInvoiceTotals(inv).remaining, 0);
    const expenses = state.expenses.reduce((s, e) => s + e.amount, 0);
    const profit = collected - refunded - expenses;
    return { collected, advances, refunded, outstanding, expenses, profit };
  }, [state.payments, state.invoices, state.expenses]);

  const handleCreateInvoice = () => {
    const number = `INV-2026-${String(state.invoices.length + 101)}`;
    const draft: InvoiceRecord = {
      id: makeId("inv"),
      number,
      clientId: invForm.clientId,
      projectId: invForm.projectId,
      items: invForm.items.filter((i) => i.description.trim()),
      discount: Number(invForm.discount) || 0,
      taxPercent: Number(invForm.taxPercent) || 0,
      advancePaid: Number(invForm.advancePaid) || 0,
      status: "Sent",
      paymentMethod: invForm.paymentMethod,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: invForm.dueDate,
      paidDate: "",
      notes: "",
    };
    const totals = calcInvoiceTotals(draft);
    if (totals.remaining === 0) draft.status = "Paid";
    else if (draft.advancePaid > 0) draft.status = "Partial";

    updateState(
      (prev) => ({ ...prev, invoices: [draft, ...prev.invoices] }),
      { actor: state.settings.ownerName, action: "Issued invoice", entity: `${number} · ${formatINR(totals.total)}`, category: "Finance" }
    );
    pushToast(`Invoice ${number} created`, "success");
    setInvModal(false);
  };

  const handleRecordPayment = () => {
    const inv = state.invoices.find((i) => i.id === payForm.invoiceId);
    if (!inv) return;
    const amt = Number(payForm.amount) || 0;
    updateState(
      (prev) => ({
        ...prev,
        payments: [
          {
            id: makeId("pay"),
            invoiceId: inv.id,
            clientId: inv.clientId,
            amount: amt,
            method: payForm.method,
            reference: payForm.reference || `UPI-${Date.now().toString().slice(-6)}`,
            date: new Date().toISOString().slice(0, 10),
            type: payForm.type,
            notes: "",
          },
          ...prev.payments,
        ],
        invoices: prev.invoices.map((i) => {
          if (i.id !== inv.id || payForm.type === "Refund") return i;
          const nextAdv = i.advancePaid + amt;
          const totals = calcInvoiceTotals({ ...i, advancePaid: nextAdv });
          return {
            ...i,
            advancePaid: nextAdv,
            status: totals.remaining === 0 ? "Paid" : "Partial",
            paidDate: totals.remaining === 0 ? new Date().toISOString().slice(0, 10) : i.paidDate,
          };
        }),
      }),
      { actor: state.settings.ownerName, action: `Recorded ${payForm.type}`, entity: `${inv.number} · ${formatINR(amt)}`, category: "Finance" }
    );
    pushToast(`Recorded ${formatINR(amt)}`, "success");
    setPayModal(false);
  };

  const handleAddExpense = () => {
    if (!expForm.vendor.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        expenses: [
          {
            id: makeId("exp"),
            ...expForm,
            amount: Number(expForm.amount) || 0,
            date: new Date().toISOString().slice(0, 10),
          },
          ...prev.expenses,
        ],
      }),
      { actor: state.settings.ownerName, action: "Logged expense", entity: `${expForm.vendor} · ${formatINR(expForm.amount)}`, category: "Finance" }
    );
    pushToast("Expense logged", "success");
    setExpModal(false);
    setExpForm({ ...expForm, vendor: "", description: "" });
  };

  const draftTotals = calcInvoiceTotals({
    items: invForm.items,
    discount: Number(invForm.discount) || 0,
    taxPercent: Number(invForm.taxPercent) || 0,
    advancePaid: Number(invForm.advancePaid) || 0,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices & Payments"
        description="Track studio collections, advances, pending balances, editor payouts, and printable invoices."
        actions={
          <>
            <SecondaryButton
              onClick={() =>
                exportToCsv(
                  "oneframe-invoices.csv",
                  ["Invoice", "Client", "Total", "Paid", "Remaining", "Status", "Due Date"],
                  state.invoices.map((inv) => {
                    const t = calcInvoiceTotals(inv);
                    return [inv.number, clientName(inv.clientId), t.total, inv.advancePaid, t.remaining, inv.status, inv.dueDate];
                  })
                )
              }
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </SecondaryButton>
            {tab === "payments" ? (
              <PrimaryButton onClick={() => setPayModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Record Payment
              </PrimaryButton>
            ) : tab === "expenses" ? (
              <PrimaryButton onClick={() => setExpModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Add Expense
              </PrimaryButton>
            ) : (
              <PrimaryButton onClick={() => setInvModal(true)}>
                <Plus className="w-3.5 h-3.5" /> New Invoice
              </PrimaryButton>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatCard label="Total Collected" value={formatINR(summary.collected)} accent="emerald" icon={<IndianRupee className="w-4 h-4" />} />
        <StatCard label="Advances" value={formatINR(summary.advances)} accent="blue" icon={<Wallet className="w-4 h-4" />} />
        <StatCard label="Outstanding" value={formatINR(summary.outstanding)} accent="amber" icon={<Clock className="w-4 h-4" />} />
        <StatCard label="Refunded" value={formatINR(summary.refunded)} accent="rose" icon={<RotateCcw className="w-4 h-4" />} />
        <StatCard label="Net Profit" value={formatINR(summary.profit)} meta={`Expenses: ${formatINR(summary.expenses)}`} accent="emerald" icon={<TrendingUp className="w-4 h-4" />} />
      </div>

      <FilterTabs
        tabs={[
          { id: "invoices", label: "Invoices", count: state.invoices.length },
          { id: "payments", label: "Payments", count: state.payments.length },
          { id: "expenses", label: "Expenses", count: state.expenses.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "invoices" && (
        <SectionPanel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Invoice</th>
                  <th className="py-3 px-4 whitespace-nowrap">Client</th>
                  <th className="py-3 px-4 whitespace-nowrap">Total</th>
                  <th className="py-3 px-4 whitespace-nowrap">Paid</th>
                  <th className="py-3 px-4 whitespace-nowrap">Remaining</th>
                  <th className="py-3 px-4 whitespace-nowrap">Due</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {state.invoices.map((inv) => {
                  const t = calcInvoiceTotals(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-5 font-mono font-medium text-white">{inv.number}</td>
                      <td className="py-3 px-4 text-zinc-300">{clientName(inv.clientId)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white">{formatINR(t.total)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-emerald-400">{formatINR(inv.advancePaid)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-amber-400">{formatINR(t.remaining)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-400">{formatShortDate(inv.dueDate)}</td>
                      <td className="py-3 px-4"><StatusLabel status={inv.status} /></td>
                      <td className="py-3 px-5 text-right">
                        <GhostButton onClick={() => setPreviewInv(inv)}>
                          <Printer className="w-3.5 h-3.5" /> Preview
                        </GhostButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionPanel>
      )}

      {tab === "payments" && (
        <SectionPanel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Client</th>
                  <th className="py-3 px-4 whitespace-nowrap">Type</th>
                  <th className="py-3 px-4 whitespace-nowrap">Method</th>
                  <th className="py-3 px-4 whitespace-nowrap">Reference</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {state.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-5 font-mono text-zinc-400">{formatShortDate(p.date)}</td>
                    <td className="py-3 px-4 text-white">{clientName(p.clientId)}</td>
                    <td className="py-3 px-4"><StatusLabel status={p.type === "Refund" ? "Refunded" : p.type} /></td>
                    <td className="py-3 px-4 text-zinc-300">{p.method}</td>
                    <td className="py-3 px-4 font-mono text-zinc-400">{p.reference}</td>
                    <td className={`py-3 px-5 text-right font-mono tabular-nums ${p.type === "Refund" ? "text-rose-400" : "text-emerald-400"}`}>
                      {p.type === "Refund" ? "-" : ""}{formatINR(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionPanel>
      )}

      {tab === "expenses" && (
        <SectionPanel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Vendor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Description</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {state.expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-5 font-mono text-zinc-400">{formatShortDate(e.date)}</td>
                    <td className="py-3 px-4 text-zinc-300">{e.category}</td>
                    <td className="py-3 px-4 text-white font-medium">{e.vendor}</td>
                    <td className="py-3 px-4 text-zinc-400">{e.description}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-rose-400">
                      {formatINR(e.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionPanel>
      )}

      {/* Create Invoice Modal */}
      <Modal
        open={invModal}
        onClose={() => setInvModal(false)}
        title="New Invoice"
        maxWidth="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setInvModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreateInvoice}>Issue Invoice</PrimaryButton>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client">
            <Select value={invForm.clientId} onChange={(e) => setInvForm({ ...invForm, clientId: e.target.value })}>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Due Date">
            <Input type="date" value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
          </Field>
          <Field label="Tax (%)">
            <Input type="number" value={invForm.taxPercent} onChange={(e) => setInvForm({ ...invForm, taxPercent: Number(e.target.value) })} />
          </Field>
          <Field label="Advance Paid (₹)">
            <Input type="number" value={invForm.advancePaid} onChange={(e) => setInvForm({ ...invForm, advancePaid: Number(e.target.value) })} />
          </Field>
        </div>
        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-300">Line Items</div>
          {invForm.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2">
              <div className="col-span-6">
                <Input
                  value={item.description}
                  onChange={(e) =>
                    setInvForm({
                      ...invForm,
                      items: invForm.items.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)),
                    })
                  }
                />
              </div>
              <div className="col-span-2">
                <Input
                  type="number"
                  value={item.qty}
                  onChange={(e) =>
                    setInvForm({
                      ...invForm,
                      items: invForm.items.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)),
                    })
                  }
                />
              </div>
              <div className="col-span-4">
                <Input
                  type="number"
                  value={item.rate}
                  onChange={(e) =>
                    setInvForm({
                      ...invForm,
                      items: invForm.items.map((x, i) => (i === idx ? { ...x, rate: Number(e.target.value) } : x)),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs font-mono">
          <div className="text-zinc-400">Subtotal {formatINR(draftTotals.subtotal)} · Tax {formatINR(draftTotals.taxAmount)}</div>
          <div className="text-white font-semibold">Remaining: {formatINR(draftTotals.remaining)}</div>
        </div>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={payModal}
        onClose={() => setPayModal(false)}
        title="Record Payment"
        footer={
          <>
            <SecondaryButton onClick={() => setPayModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleRecordPayment}>Save Payment</PrimaryButton>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Invoice">
            <Select value={payForm.invoiceId} onChange={(e) => setPayForm({ ...payForm, invoiceId: e.target.value })}>
              {state.invoices.map((i) => (
                <option key={i.id} value={i.id}>{i.number} · {clientName(i.clientId)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={payForm.type} onChange={(e) => setPayForm({ ...payForm, type: e.target.value as typeof payForm.type })}>
              <option>Advance</option>
              <option>Balance</option>
              <option>Full</option>
              <option>Refund</option>
            </Select>
          </Field>
          <Field label="Amount (₹)">
            <Input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
          </Field>
          <Field label="Method">
            <Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })}>
              <option>UPI</option>
              <option>Bank Transfer</option>
              <option>Razorpay</option>
              <option>Stripe</option>
              <option>Cash</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Transaction Reference">
              <Input value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="UPI Ref / UTR" />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Add Expense Modal */}
      <Modal
        open={expModal}
        onClose={() => setExpModal(false)}
        title="Add Expense"
        footer={
          <>
            <SecondaryButton onClick={() => setExpModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleAddExpense}>Log Expense</PrimaryButton>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Category">
            <Select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value as ExpenseRecord["category"] })}>
              <option>Editor Payout</option>
              <option>Software</option>
              <option>Hardware</option>
              <option>Marketing</option>
              <option>Storage</option>
              <option>Other</option>
            </Select>
          </Field>
          <Field label="Amount (₹)">
            <Input type="number" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} />
          </Field>
          <Field label="Vendor / Payee" required>
            <Input value={expForm.vendor} onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })} placeholder="e.g. Adobe Creative Cloud" />
          </Field>
          <Field label="Description">
            <Input value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
          </Field>
        </div>
      </Modal>

      {/* Printable Invoice Preview Modal */}
      <Modal
        open={Boolean(previewInv)}
        onClose={() => setPreviewInv(null)}
        title={previewInv ? `Invoice ${previewInv.number}` : "Invoice"}
        maxWidth="max-w-xl"
        footer={
          <>
            <SecondaryButton onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print
            </SecondaryButton>
            <PrimaryButton onClick={() => setPreviewInv(null)}>Close</PrimaryButton>
          </>
        }
      >
        {previewInv && (() => {
          const t = calcInvoiceTotals(previewInv);
          return (
            <div className="rounded-xl bg-[#090B10] border border-white/[0.08] p-6 space-y-5 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-semibold text-white">{state.settings.studioName}</div>
                  <div className="text-zinc-400">{state.website.contactEmail}</div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-sm font-semibold text-[#38bdf8]">{previewInv.number}</div>
                  <div className="text-zinc-500">Issued {formatShortDate(previewInv.issueDate)}</div>
                  <div className="text-zinc-500">Due {formatShortDate(previewInv.dueDate)}</div>
                </div>
              </div>
              <div className="border-t border-white/[0.06] pt-4">
                <div className="text-zinc-500 mb-1">Billed to</div>
                <div className="text-white font-medium">{clientName(previewInv.clientId)}</div>
              </div>
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {previewInv.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between">
                    <span className="text-zinc-200">{item.description} × {item.qty}</span>
                    <span className="font-mono text-white">{formatINR(item.qty * item.rate)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 font-mono text-right">
                <div className="text-zinc-400">Subtotal: {formatINR(t.subtotal)}</div>
                {previewInv.discount > 0 && <div className="text-zinc-400">Discount: -{formatINR(previewInv.discount)}</div>}
                {previewInv.taxPercent > 0 && <div className="text-zinc-400">Tax ({previewInv.taxPercent}%): {formatINR(t.taxAmount)}</div>}
                <div className="text-white font-semibold text-sm">Total: {formatINR(t.total)}</div>
                <div className="text-emerald-400">Paid: {formatINR(previewInv.advancePaid)}</div>
                <div className="text-amber-400">Balance Due: {formatINR(t.remaining)}</div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
