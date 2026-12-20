"use client";

import React, { useMemo, useState } from "react";
import { Plus, ArrowRight, Trash2 } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { OrderRecord, OrderStatus } from "@/lib/admin/types";
import { formatINR, formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
  FilterTabs,
  SearchInput,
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
} from "../ui";

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Advance Paid",
  "Processing",
  "Completed",
  "Cancelled",
  "Refunded",
];

export function OrdersView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [tab, setTab] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    clientId: state.clients[0]?.id ?? "",
    service: state.services[0]?.name ?? "Shorts Editing",
    packageName: "Starter Shorts Package",
    budget: 2600,
    source: "Instagram" as OrderRecord["source"],
    expectedDelivery: "2026-12-27",
    requirements: "",
    referenceUrl: "",
  });

  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? "Client";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (tab !== "All" && o.status !== tab) return false;
      if (!q) return true;
      const cName = (state.clients.find((c) => c.id === o.clientId)?.name ?? "").toLowerCase();
      return (
        o.code.toLowerCase().includes(q) ||
        o.packageName.toLowerCase().includes(q) ||
        o.service.toLowerCase().includes(q) ||
        cName.includes(q)
      );
    });
  }, [state.orders, state.clients, tab, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const code = `ORD-${String(240 + state.orders.length + 1)}`;
    updateState(
      (prev) => ({
        ...prev,
        orders: [
          {
            id: makeId("ord"),
            code,
            ...form,
            budget: Number(form.budget) || 0,
            paymentStatus: "Unpaid",
            status: "Pending",
            orderDate: new Date().toISOString().slice(0, 10),
          },
          ...prev.orders,
        ],
      }),
      { actor: state.settings.ownerName, action: "Created order", entity: `${code} · ${form.packageName}`, category: "CRM" }
    );
    pushToast(`Created order ${code}`, "success");
    setOpen(false);
    setForm({ ...form, requirements: "", referenceUrl: "" });
  };

  const convertToProject = (order: OrderRecord) => {
    const pCode = `OF-2026-${String(state.projects.length + 1).padStart(3, "0")}`;
    updateState(
      (prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === order.id ? { ...o, status: "Processing" } : o)),
        projects: [
          {
            id: makeId("prj"),
            code: pCode,
            name: order.packageName,
            clientId: order.clientId,
            service: order.service,
            editorId: prev.team[0]?.id ?? "",
            status: "Brief Received",
            startDate: new Date().toISOString().slice(0, 10),
            deadline: order.expectedDelivery,
            totalPrice: order.budget,
            advance: order.paymentStatus === "Paid" ? order.budget : order.paymentStatus === "Advance Paid" ? Math.round(order.budget / 2) : 0,
            priority: "Medium",
            progress: 15,
            revisionCount: 0,
            maxRevisions: 2,
            sourceUrl: order.referenceUrl,
            outputUrl: "",
            notes: order.requirements,
            clientApproved: false,
            milestones: [
              { id: makeId("ms"), label: "Order confirmed", date: order.orderDate, done: true },
              { id: makeId("ms"), label: "First cut delivery", date: order.expectedDelivery, done: false },
            ],
          },
          ...prev.projects,
        ],
      }),
      { actor: state.settings.ownerName, action: "Converted order to project", entity: `${order.code} → ${pCode}`, category: "Project" }
    );
    pushToast(`Converted ${order.code} into ${pCode}`, "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders & Bookings"
        description="Log bookings from Website, Instagram, WhatsApp, or Discord and convert them into studio projects."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Order
          </PrimaryButton>
        }
      />

      <FilterTabs
        tabs={[
          { id: "All", label: "All Orders", count: state.orders.length },
          ...ORDER_STATUSES.map((s) => ({
            id: s,
            label: s,
            count: state.orders.filter((o) => o.status === s).length,
          })),
        ]}
        value={tab}
        onChange={setTab}
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search order ID, package, or client..."
        className="w-full sm:w-80"
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-5 whitespace-nowrap">Order</th>
                <th className="py-3 px-4 whitespace-nowrap">Client</th>
                <th className="py-3 px-4 whitespace-nowrap">Source</th>
                <th className="py-3 px-4 whitespace-nowrap">Budget</th>
                <th className="py-3 px-4 whitespace-nowrap">Payment</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.025]">
                  <td className="py-3 px-5">
                    <div className="font-medium text-white">{o.packageName}</div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {o.code} · Due {formatShortDate(o.expectedDelivery)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{clientName(o.clientId)}</td>
                  <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{o.source}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                    {formatINR(o.budget)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      value={o.paymentStatus}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          orders: prev.orders.map((x) =>
                            x.id === o.id ? { ...x, paymentStatus: e.target.value as OrderRecord["paymentStatus"] } : x
                          ),
                        }))
                      }
                      className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
                    >
                      <option value="Unpaid" className="bg-[#0D1017]">Unpaid</option>
                      <option value="Advance Paid" className="bg-[#0D1017]">Advance Paid</option>
                      <option value="Paid" className="bg-[#0D1017]">Paid</option>
                      <option value="Refunded" className="bg-[#0D1017]">Refunded</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusLabel status={o.status} />
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center justify-end gap-1.5">
                      {o.status !== "Processing" && o.status !== "Completed" && (
                        <SecondaryButton onClick={() => convertToProject(o)} className="h-7 px-2.5 text-[11px]">
                          To Project <ArrowRight className="w-3 h-3" />
                        </SecondaryButton>
                      )}
                      <GhostButton
                        danger
                        onClick={() =>
                          updateState((prev) => ({ ...prev, orders: prev.orders.filter((x) => x.id !== o.id) }))
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </GhostButton>
                    </div>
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
        title="Create Manual Order"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreate}>Save Order</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client">
            <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Source">
            <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as OrderRecord["source"] })}>
              <option>Instagram</option>
              <option>WhatsApp</option>
              <option>Website</option>
              <option>Email</option>
              <option>Discord</option>
            </Select>
          </Field>
          <Field label="Service">
            <Select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
              {state.services.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Package Name" required>
            <Input value={form.packageName} onChange={(e) => setForm({ ...form, packageName: e.target.value })} />
          </Field>
          <Field label="Budget (₹)">
            <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} />
          </Field>
          <Field label="Expected Delivery">
            <Input type="date" value={form.expectedDelivery} onChange={(e) => setForm({ ...form, expectedDelivery: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Reference URL">
              <Input value={form.referenceUrl} onChange={(e) => setForm({ ...form, referenceUrl: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Requirements">
              <Textarea value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
