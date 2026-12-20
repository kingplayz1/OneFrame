"use client";

import React, { useMemo, useState } from "react";
import { Plus, Mail, Phone, AtSign, PlayCircle, Send } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { ClientCategory, ClientRecord } from "@/lib/admin/types";
import { calcInvoiceTotals, formatINR, formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
  SearchInput,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  Drawer,
  FilterTabs,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  ProgressBar,
} from "../ui";

type ClientTab =
  | "Overview"
  | "Projects"
  | "Orders"
  | "Payments"
  | "Conversations"
  | "Files"
  | "Invoices"
  | "Activity History";

export function ClientsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ClientTab>("Overview");
  const [noteText, setNoteText] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    instagram: "",
    youtube: "",
    category: "YouTuber" as ClientCategory,
    status: "Active" as ClientRecord["status"],
    notes: "",
  });

  const clientStats = useMemo(() => {
    const map = new Map<string, { projects: number; spent: number; outstanding: number }>();
    state.clients.forEach((c) => {
      const projects = state.projects.filter((p) => p.clientId === c.id).length;
      const spent = state.payments
        .filter((p) => p.clientId === c.id && p.type !== "Refund")
        .reduce((s, p) => s + p.amount, 0);
      const outstanding = state.invoices
        .filter((i) => i.clientId === c.id && i.status !== "Paid" && i.status !== "Cancelled")
        .reduce((s, i) => s + calcInvoiceTotals(i).remaining, 0);
      map.set(c.id, { projects, spent, outstanding });
    });
    return map;
  }, [state.clients, state.projects, state.payments, state.invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.clients.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [state.clients, search]);

  const selected = state.clients.find((c) => c.id === selectedId) ?? null;

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const code = `CL-${String(state.clients.length + 101)}`;
    const initials = form.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");
    updateState(
      (prev) => ({
        ...prev,
        clients: [
          {
            id: makeId("cli"),
            code,
            ...form,
            name: form.name.trim(),
            company: form.company.trim() || "Independent",
            joinedAt: new Date().toISOString().slice(0, 10),
            avatarInitials: initials || "CL",
            conversations: [],
          },
          ...prev.clients,
        ],
      }),
      { actor: state.settings.ownerName, action: "Added client", entity: `${code} · ${form.name}`, category: "CRM" }
    );
    pushToast(`Added client ${form.name}`, "success");
    setAddOpen(false);
    setForm({ name: "", company: "", email: "", phone: "", instagram: "", youtube: "", category: "YouTuber", status: "Active", notes: "" });
  };

  const addConversationNote = () => {
    if (!selected || !noteText.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        clients: prev.clients.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                conversations: [
                  {
                    id: makeId("note"),
                    date: new Date().toISOString().slice(0, 10),
                    author: prev.settings.ownerName,
                    text: noteText.trim(),
                  },
                  ...c.conversations,
                ],
              }
            : c
        ),
      }),
      { actor: state.settings.ownerName, action: "Logged client note", entity: selected.name, category: "CRM" }
    );
    setNoteText("");
    pushToast("Note saved", "success");
  };

  const selectedProjects = selected ? state.projects.filter((p) => p.clientId === selected.id) : [];
  const selectedOrders = selected ? state.orders.filter((o) => o.clientId === selected.id) : [];
  const selectedPayments = selected ? state.payments.filter((p) => p.clientId === selected.id) : [];
  const selectedInvoices = selected ? state.invoices.filter((i) => i.clientId === selected.id) : [];
  const selectedFiles = selected
    ? state.assets.filter((a) => selectedProjects.some((p) => p.id === a.projectId))
    : [];
  const selectedActivity = selected
    ? state.activity.filter((a) =>
        a.entity.toLowerCase().includes(selected.name.toLowerCase()) ||
        selectedProjects.some((p) => a.entity.includes(p.code))
      )
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description="Manage creator and business accounts with full project, billing, file, and conversation history."
        actions={
          <PrimaryButton onClick={() => setAddOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Client
          </PrimaryButton>
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search client ID, name, channel, or email..."
        className="w-full sm:w-80"
      />

      <SectionPanel noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                <th className="py-3 px-5 whitespace-nowrap">Client</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Projects</th>
                <th className="py-3 px-4 whitespace-nowrap">Total Spent</th>
                <th className="py-3 px-4 whitespace-nowrap">Outstanding</th>
                <th className="py-3 px-4 whitespace-nowrap">Joined</th>
                <th className="py-3 px-5 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {filtered.map((client) => {
                const st = clientStats.get(client.id) ?? { projects: 0, spent: 0, outstanding: 0 };
                return (
                  <tr
                    key={client.id}
                    onClick={() => {
                      setSelectedId(client.id);
                      setActiveTab("Overview");
                    }}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#007fd4]/15 border border-[#007fd4]/25 text-[#38bdf8] font-semibold text-xs flex items-center justify-center shrink-0">
                          {client.avatarInitials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate">{client.name}</div>
                          <div className="text-[11px] text-zinc-500 font-mono truncate">
                            {client.code} · {client.company}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{client.category}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">{st.projects}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                      {formatINR(st.spent)}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                      <span className={st.outstanding > 0 ? "text-amber-400" : "text-zinc-500"}>
                        {formatINR(st.outstanding)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-zinc-400 whitespace-nowrap">
                      {formatShortDate(client.joinedAt)}
                    </td>
                    <td className="py-3 px-5 whitespace-nowrap">
                      <StatusLabel status={client.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionPanel>

      {/* 8-Tab Client Profile Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? ""}
        subtitle={selected ? `${selected.code} · ${selected.company} · ${selected.category}` : undefined}
        headerActions={selected ? <StatusLabel status={selected.status} /> : undefined}
      >
        {selected && (
          <div className="space-y-5">
            <FilterTabs<ClientTab>
              tabs={[
                { id: "Overview", label: "Overview" },
                { id: "Projects", label: "Projects", count: selectedProjects.length },
                { id: "Orders", label: "Orders", count: selectedOrders.length },
                { id: "Payments", label: "Payments", count: selectedPayments.length },
                { id: "Conversations", label: "Conversations", count: selected.conversations.length },
                { id: "Files", label: "Files", count: selectedFiles.length },
                { id: "Invoices", label: "Invoices", count: selectedInvoices.length },
                { id: "Activity History", label: "Activity" },
              ]}
              value={activeTab}
              onChange={setActiveTab}
            />

            {activeTab === "Overview" && (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3.5">
                    <div className="text-[11px] text-zinc-400">Projects</div>
                    <div className="text-lg font-mono font-semibold text-white mt-1 tabular-nums">
                      {clientStats.get(selected.id)?.projects ?? 0}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3.5">
                    <div className="text-[11px] text-zinc-400">Total Spent</div>
                    <div className="text-lg font-mono font-semibold text-emerald-400 mt-1 tabular-nums">
                      {formatINR(clientStats.get(selected.id)?.spent ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3.5">
                    <div className="text-[11px] text-zinc-400">Outstanding</div>
                    <div className="text-lg font-mono font-semibold text-amber-400 mt-1 tabular-nums">
                      {formatINR(clientStats.get(selected.id)?.outstanding ?? 0)}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.02] border border-white/[0.07] divide-y divide-white/[0.05] text-xs">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400 flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Email</span>
                    <span className="text-white">{selected.email || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400 flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> Phone / WhatsApp</span>
                    <span className="text-white font-mono">{selected.phone || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400 flex items-center gap-2"><AtSign className="w-3.5 h-3.5" /> Instagram</span>
                    <span className="text-white">{selected.instagram || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400 flex items-center gap-2"><PlayCircle className="w-3.5 h-3.5" /> YouTube</span>
                    <span className="text-white">{selected.youtube || "—"}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Registered</span>
                    <span className="text-white font-mono">{formatShortDate(selected.joinedAt)}</span>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-zinc-300 mb-1.5">Client Notes</div>
                  <p className="text-xs text-zinc-400 leading-relaxed rounded-lg bg-white/[0.02] border border-white/[0.06] p-3.5">
                    {selected.notes || "No notes recorded yet."}
                  </p>
                </div>
              </div>
            )}

            {activeTab === "Projects" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedProjects.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No projects for this client yet.</div>
                ) : (
                  selectedProjects.map((p) => (
                    <div key={p.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-medium text-white">{p.name}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{p.code} · {p.service}</div>
                        </div>
                        <StatusLabel status={p.status} />
                      </div>
                      <div className="flex items-center justify-between gap-4 text-[11px] text-zinc-400">
                        <span>Due {formatShortDate(p.deadline)}</span>
                        <span className="font-mono text-white">{formatINR(p.totalPrice)}</span>
                      </div>
                      <ProgressBar value={p.progress} />
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "Orders" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedOrders.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No orders placed.</div>
                ) : (
                  selectedOrders.map((o) => (
                    <div key={o.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-medium text-white">{o.packageName}</div>
                        <div className="text-[11px] text-zinc-500 font-mono">{o.code} · {o.source}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-white">{formatINR(o.budget)}</div>
                        <StatusLabel status={o.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "Payments" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedPayments.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No payments recorded.</div>
                ) : (
                  selectedPayments.map((p) => (
                    <div key={p.id} className="p-4 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-white">{p.type} · {p.method}</div>
                        <div className="text-[11px] font-mono text-zinc-500">{p.reference} · {formatShortDate(p.date)}</div>
                      </div>
                      <span className="font-mono tabular-nums text-emerald-400">{formatINR(p.amount)}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "Conversations" && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Log a call, WhatsApp update, or client preference..."
                    onKeyDown={(e) => e.key === "Enter" && addConversationNote()}
                  />
                  <PrimaryButton onClick={addConversationNote}>
                    <Send className="w-3.5 h-3.5" /> Add
                  </PrimaryButton>
                </div>
                <div className="space-y-2.5">
                  {selected.conversations.length === 0 ? (
                    <div className="p-6 text-center text-xs text-zinc-500 border border-white/[0.07] rounded-xl">
                      No notes logged yet.
                    </div>
                  ) : (
                    selected.conversations.map((n) => (
                      <div key={n.id} className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-white">{n.author}</span>
                          <span className="font-mono text-zinc-500">{n.date}</span>
                        </div>
                        <p className="text-xs text-zinc-300">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "Files" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedFiles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No project files linked yet.</div>
                ) : (
                  selectedFiles.map((f) => (
                    <div key={f.id} className="p-4 flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">{f.name}</div>
                        <div className="text-[11px] text-zinc-500">{f.category} · v{f.version} · {f.sizeMB} MB</div>
                      </div>
                      <StatusLabel status={f.access} />
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "Invoices" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedInvoices.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No invoices generated.</div>
                ) : (
                  selectedInvoices.map((inv) => {
                    const totals = calcInvoiceTotals(inv);
                    return (
                      <div key={inv.id} className="p-4 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-mono font-medium text-white">{inv.number}</div>
                          <div className="text-[11px] text-zinc-500">Due {formatShortDate(inv.dueDate)}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-white">{formatINR(totals.total)}</div>
                          <StatusLabel status={inv.status} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === "Activity History" && (
              <div className="divide-y divide-white/[0.06] border border-white/[0.07] rounded-xl overflow-hidden">
                {selectedActivity.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No recorded events for this client yet.</div>
                ) : (
                  selectedActivity.map((a) => (
                    <div key={a.id} className="p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-white">{a.action}</span>
                        <span className="font-mono text-[11px] text-zinc-500">{a.timestamp}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{a.actor} · {a.entity}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Client"
        maxWidth="max-w-xl"
        footer={
          <>
            <SecondaryButton onClick={() => setAddOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleAddClient}>Create Client</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleAddClient} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Channel / Company">
            <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Phone / WhatsApp">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Instagram">
            <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
          </Field>
          <Field label="YouTube">
            <Input value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} />
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ClientCategory })}>
              <option value="YouTuber">YouTuber</option>
              <option value="Streamer">Streamer</option>
              <option value="Business">Business</option>
              <option value="Creator">Creator</option>
              <option value="Agency">Agency</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ClientRecord["status"] })}>
              <option value="Active">Active</option>
              <option value="VIP">VIP</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
