"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  List,
  LayoutGrid,
  CheckCircle2,
  Circle,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { PriorityLevel, ProjectRecord, ProjectStatus } from "@/lib/admin/types";
import { formatINR, formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
  SearchInput,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  Drawer,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  ProgressBar,
  Switch,
} from "../ui";

const PROJECT_STATUSES: ProjectStatus[] = [
  "New Project",
  "Waiting for Advance",
  "Brief Received",
  "Assigned to Editor",
  "Editing",
  "Internal Review",
  "Client Review",
  "Revision Requested",
  "Approved",
  "Completed",
  "Delivered",
  "Cancelled",
];

const KANBAN_GROUPS: ProjectStatus[] = [
  "New Project",
  "Brief Received",
  "Editing",
  "Client Review",
  "Revision Requested",
  "Approved",
  "Delivered",
];

export function ProjectsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [view, setView] = useState<"table" | "kanban">("table");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    clientId: state.clients[0]?.id ?? "",
    service: state.services[0]?.name ?? "Shorts Editing",
    editorId: state.team[0]?.id ?? "",
    startDate: new Date().toISOString().slice(0, 10),
    deadline: "2026-12-28",
    totalPrice: 2600,
    advance: 1300,
    priority: "High" as PriorityLevel,
    sourceUrl: "",
    notes: "",
  });

  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? "Client";
  const editorName = (id: string) => state.team.find((t) => t.id === id)?.name ?? "Unassigned";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (!q) return true;
      const cName = (state.clients.find((c) => c.id === p.clientId)?.name ?? "").toLowerCase();
      const eName = (state.team.find((t) => t.id === p.editorId)?.name ?? "").toLowerCase();
      return (
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        cName.includes(q) ||
        eName.includes(q) ||
        p.service.toLowerCase().includes(q)
      );
    });
  }, [state.projects, state.clients, state.team, search, statusFilter]);

  const selected = state.projects.find((p) => p.id === selectedId) ?? null;

  const summary = useMemo(() => {
    const active = state.projects.filter(
      (p) => !["Completed", "Delivered", "Cancelled"].includes(p.status)
    ).length;
    const inReview = state.projects.filter(
      (p) => p.status === "Client Review" || p.status === "Internal Review" || p.status === "Revision Requested"
    ).length;
    const completed = state.projects.filter(
      (p) => p.status === "Completed" || p.status === "Delivered"
    ).length;
    const balance = state.projects
      .filter((p) => p.status !== "Cancelled")
      .reduce((s, p) => s + Math.max(0, p.totalPrice - p.advance), 0);
    return { active, inReview, completed, balance };
  }, [state.projects]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const code = `OF-2026-${String(state.projects.length + 1).padStart(3, "0")}`;
    const newItem: ProjectRecord = {
      id: makeId("prj"),
      code,
      name: form.name.trim(),
      clientId: form.clientId || state.clients[0]?.id || "",
      service: form.service,
      editorId: form.editorId || state.team[0]?.id || "",
      status: "New Project",
      startDate: form.startDate,
      deadline: form.deadline,
      totalPrice: Number(form.totalPrice) || 0,
      advance: Number(form.advance) || 0,
      priority: form.priority,
      progress: 10,
      revisionCount: 0,
      maxRevisions: 2,
      sourceUrl: form.sourceUrl,
      outputUrl: "",
      notes: form.notes,
      clientApproved: false,
      milestones: [
        { id: makeId("ms"), label: "Brief received", date: form.startDate, done: true },
        { id: makeId("ms"), label: "First cut delivery", date: form.deadline, done: false },
        { id: makeId("ms"), label: "Final approval & export", date: form.deadline, done: false },
      ],
    };
    updateState(
      (prev) => ({ ...prev, projects: [newItem, ...prev.projects] }),
      { actor: state.settings.ownerName, action: "Created project", entity: `${code} · ${newItem.name}`, category: "Project" }
    );
    pushToast(`Created ${code}`, "success");
    setModalOpen(false);
    setForm({ ...form, name: "", sourceUrl: "", notes: "" });
  };

  const patchProject = (id: string, patch: Partial<ProjectRecord>, logAction?: string) => {
    updateState(
      (prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }),
      logAction
        ? {
            actor: state.settings.ownerName,
            action: logAction,
            entity: state.projects.find((p) => p.id === id)?.code ?? id,
            category: "Project",
          }
        : undefined
    );
  };

  const toggleMilestone = (projectId: string, msId: string) => {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const milestones = p.milestones.map((m) => (m.id === msId ? { ...m, done: !m.done } : m));
        const doneCount = milestones.filter((m) => m.done).length;
        const progress = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : p.progress;
        return { ...p, milestones, progress };
      }),
    }));
  };

  const deleteProject = (p: ProjectRecord) => {
    updateState(
      (prev) => ({ ...prev, projects: prev.projects.filter((x) => x.id !== p.id) }),
      { actor: state.settings.ownerName, action: "Deleted project", entity: `${p.code} · ${p.name}`, category: "Project" }
    );
    setSelectedId(null);
    pushToast(`Deleted ${p.code}`, "info");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Production Pipeline"
        title="Projects"
        description="Track every editing pipeline stage, advance payment, revision counter, and delivery link."
        actions={
          <PrimaryButton onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Project
          </PrimaryButton>
        }
      />

      <div className="admin-panel rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-white/[0.06] overflow-hidden">
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-zinc-400">Active Pipeline</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-white mt-1">{summary.active}</div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-zinc-400">In Review / Revisions</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-amber-400 mt-1">{summary.inReview}</div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-zinc-400">Completed & Delivered</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-emerald-400 mt-1">{summary.completed}</div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[11px] font-medium text-zinc-400">Balance Pending</div>
          <div className="text-xl font-semibold font-mono tabular-nums text-[#38bdf8] mt-1">{formatINR(summary.balance)}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ID, name, client, editor..."
            className="w-64 sm:w-72"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-48"
          >
            <option value="All">All statuses ({state.projects.length})</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s} ({state.projects.filter((p) => p.status === s).length})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center rounded-lg bg-white/[0.04] border border-white/[0.08] p-0.5">
          <button
            type="button"
            onClick={() => setView("table")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              view === "table" ? "bg-[#007fd4] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            <List className="w-3.5 h-3.5" /> Table
          </button>
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              view === "kanban" ? "bg-[#007fd4] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Kanban
          </button>
        </div>
      </div>

      {view === "table" ? (
        <SectionPanel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-3 px-5 whitespace-nowrap">Project</th>
                  <th className="py-3 px-4 whitespace-nowrap">Client</th>
                  <th className="py-3 px-4 whitespace-nowrap">Editor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Deadline</th>
                  <th className="py-3 px-4 whitespace-nowrap">Total / Balance</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 whitespace-nowrap">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {filtered.map((p) => {
                  const remaining = Math.max(0, p.totalPrice - p.advance);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5">
                        <div className="font-medium text-white">{p.name}</div>
                        <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                          {p.code} · {p.service}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{clientName(p.clientId)}</td>
                      <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{editorName(p.editorId)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                        {formatShortDate(p.deadline)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        <div className="text-white">{formatINR(p.totalPrice)}</div>
                        <div className={`text-[11px] ${remaining > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                          {remaining > 0 ? `${formatINR(remaining)} due` : "Paid"}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel status={p.status} />
                      </td>
                      <td className="py-3 px-5">
                        <ProgressBar value={p.progress} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionPanel>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {KANBAN_GROUPS.map((status) => {
            const items = filtered.filter((p) => p.status === status);
            return (
              <div
                key={status}
                className="w-[276px] shrink-0 rounded-xl admin-panel p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.065]">
                  <StatusLabel status={status} />
                  <span className="font-mono text-[11px] tabular-nums text-zinc-500">{items.length}</span>
                </div>
                {items.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-zinc-600">Empty stage</div>
                ) : (
                  items.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setSelectedId(p.id)}
                      className="rounded-lg bg-[#070A10] border border-white/[0.075] hover:border-[#007fd4]/55 p-3.5 space-y-2.5 cursor-pointer transition-all"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                        <span>{p.code}</span>
                        <span>{formatShortDate(p.deadline)}</span>
                      </div>
                      <div className="text-xs font-medium text-white">{p.name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {clientName(p.clientId)} · {editorName(p.editorId)}
                      </div>
                      <ProgressBar value={p.progress} />
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Project Detail Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? ""}
        subtitle={selected ? `${selected.code} · ${clientName(selected.clientId)} · ${selected.service}` : undefined}
        headerActions={
          selected ? (
            <GhostButton danger onClick={() => deleteProject(selected)} title="Delete project">
              <Trash2 className="w-3.5 h-3.5" />
            </GhostButton>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                <div className="text-[11px] text-zinc-400">Total Price</div>
                <div className="text-sm font-mono font-semibold text-white mt-1">{formatINR(selected.totalPrice)}</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                <div className="text-[11px] text-zinc-400">Advance Paid</div>
                <div className="text-sm font-mono font-semibold text-emerald-400 mt-1">{formatINR(selected.advance)}</div>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                <div className="text-[11px] text-zinc-400">Remaining</div>
                <div className="text-sm font-mono font-semibold text-amber-400 mt-1">
                  {formatINR(Math.max(0, selected.totalPrice - selected.advance))}
                </div>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-3">
                <div className="text-[11px] text-zinc-400">Revisions</div>
                <div className="text-sm font-mono font-semibold text-white mt-1">
                  {selected.revisionCount} / {selected.maxRevisions}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Status">
                <Select
                  value={selected.status}
                  onChange={(e) =>
                    patchProject(selected.id, { status: e.target.value as ProjectStatus }, `Changed status to ${e.target.value}`)
                  }
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Assigned Editor">
                <Select
                  value={selected.editorId}
                  onChange={(e) =>
                    patchProject(selected.id, { editorId: e.target.value }, "Reassigned editor")
                  }
                >
                  {state.team.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Advance Received (₹)">
                <Input
                  type="number"
                  value={selected.advance}
                  onChange={(e) => patchProject(selected.id, { advance: Number(e.target.value) || 0 })}
                />
              </Field>
              <Field label="Progress (%)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={selected.progress}
                  onChange={(e) => patchProject(selected.id, { progress: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
                />
              </Field>
              <Field label="Source Footage URL">
                <div className="flex gap-1.5">
                  <Input
                    value={selected.sourceUrl}
                    onChange={(e) => patchProject(selected.id, { sourceUrl: e.target.value })}
                    placeholder="https://drive.google.com/..."
                  />
                  {selected.sourceUrl && (
                    <a
                      href={selected.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-9 w-9 rounded-lg border border-white/[0.1] bg-white/[0.04] flex items-center justify-center text-zinc-400 hover:text-white shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </Field>
              <Field label="Final Output URL">
                <div className="flex gap-1.5">
                  <Input
                    value={selected.outputUrl}
                    onChange={(e) => patchProject(selected.id, { outputUrl: e.target.value })}
                    placeholder="https://frame.io/..."
                  />
                  {selected.outputUrl && (
                    <a
                      href={selected.outputUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="h-9 w-9 rounded-lg border border-white/[0.1] bg-white/[0.04] flex items-center justify-center text-zinc-400 hover:text-white shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </Field>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-white/[0.025] border border-white/[0.07] px-4 py-3">
              <div>
                <div className="text-xs font-medium text-white">Client Approval</div>
                <div className="text-[11px] text-zinc-400">Syncs directly with the Client Portal approvals tab.</div>
              </div>
              <Switch
                checked={selected.clientApproved}
                onChange={(next) =>
                  patchProject(selected.id, { clientApproved: next }, next ? "Marked client approved" : "Cleared approval")
                }
              />
            </div>

            <div>
              <div className="text-xs font-semibold text-white mb-2.5">Project Timeline</div>
              <div className="rounded-xl border border-white/[0.07] divide-y divide-white/[0.05] overflow-hidden">
                {selected.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMilestone(selected.id, m.id)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/[0.03] text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-xs">
                      {m.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-600 shrink-0" />
                      )}
                      <span className={m.done ? "text-zinc-400 line-through" : "text-white"}>{m.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{formatShortDate(m.date)}</span>
                  </button>
                ))}
              </div>
            </div>

            <Field label="Internal Notes">
              <Textarea
                value={selected.notes}
                onChange={(e) => patchProject(selected.id, { notes: e.target.value })}
              />
            </Field>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
              <SecondaryButton
                onClick={() =>
                  patchProject(selected.id, { revisionCount: selected.revisionCount + 1 }, "Incremented revision count")
                }
              >
                +1 Revision
              </SecondaryButton>
              <PrimaryButton onClick={() => setSelectedId(null)}>Done</PrimaryButton>
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Project"
        maxWidth="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreate}>Create Project</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Project Name" required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. BGMI Shorts Package"
              />
            </Field>
          </div>
          <Field label="Client">
            <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Service">
            <Select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })}>
              {state.services.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Assigned Editor">
            <Select value={form.editorId} onChange={(e) => setForm({ ...form, editorId: e.target.value })}>
              {state.team.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </Field>
          <Field label="Start Date">
            <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </Field>
          <Field label="Deadline">
            <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </Field>
          <Field label="Total Price (₹)">
            <Input type="number" value={form.totalPrice} onChange={(e) => setForm({ ...form, totalPrice: Number(e.target.value) })} />
          </Field>
          <Field label="Advance (₹)">
            <Input type="number" value={form.advance} onChange={(e) => setForm({ ...form, advance: Number(e.target.value) })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Source Footage Link">
              <Input value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="Google Drive / Dropbox link" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Internal Notes">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
