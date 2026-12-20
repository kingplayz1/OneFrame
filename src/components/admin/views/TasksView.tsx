"use client";

import React, { useMemo, useState } from "react";
import { Plus, LayoutGrid, List, CalendarDays, CheckCircle2, Circle, Trash2 } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { PriorityLevel, TaskStatus } from "@/lib/admin/types";
import { formatShortDate, makeId } from "@/lib/admin/format";
import {
  PageHeader,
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

const TASK_STATUSES: TaskStatus[] = ["To Do", "In Progress", "Review", "Done"];

export function TasksView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [view, setView] = useState<"kanban" | "list" | "calendar">("kanban");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    projectId: state.projects[0]?.id ?? "",
    assigneeId: state.team[0]?.id ?? "",
    priority: "High" as PriorityLevel,
    dueDate: "2026-12-22",
    notes: "",
  });

  const projectCode = (id: string) => state.projects.find((p) => p.id === id)?.code ?? "General";
  const assigneeName = (id: string) => state.team.find((t) => t.id === id)?.name ?? "Unassigned";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.tasks.filter((t) => {
      if (!q) return true;
      const pCode = (state.projects.find((p) => p.id === t.projectId)?.code ?? "").toLowerCase();
      const aName = (state.team.find((m) => m.id === t.assigneeId)?.name ?? "").toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        pCode.includes(q) ||
        aName.includes(q)
      );
    });
  }, [state.tasks, state.projects, state.team, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        tasks: [
          {
            id: makeId("tsk"),
            ...form,
            title: form.title.trim(),
            status: "To Do",
            comments: [],
          },
          ...prev.tasks,
        ],
      }),
      { actor: state.settings.ownerName, action: "Created task", entity: form.title.trim(), category: "Project" }
    );
    pushToast("Task added", "success");
    setModalOpen(false);
    setForm({ ...form, title: "", notes: "" });
  };

  const toggleDone = (id: string) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, status: t.status === "Done" ? "In Progress" : "Done" } : t
      ),
    }));
  };

  const setStatus = (id: string, status: TaskStatus) => {
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  };

  const calendarDays = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    filtered.forEach((t) => {
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks & Workflow"
        description="Production checklists organized by project stage across Kanban, list, and deadline calendar views."
        actions={
          <PrimaryButton onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Task
          </PrimaryButton>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search task, project code, or editor..."
          className="w-full sm:w-80"
        />
        <div className="flex items-center rounded-lg bg-white/[0.04] border border-white/[0.08] p-0.5">
          {(
            [
              { id: "kanban", label: "Kanban", Icon: LayoutGrid },
              { id: "list", label: "List", Icon: List },
              { id: "calendar", label: "Calendar", Icon: CalendarDays },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                view === id ? "bg-[#007fd4] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {TASK_STATUSES.map((status) => {
            const col = filtered.filter((t) => t.status === status);
            return (
              <div
                key={status}
                className="rounded-xl bg-[#10131A]/75 border border-white/[0.07] p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.06]">
                  <StatusLabel status={status} />
                  <span className="font-mono text-[11px] text-zinc-500">{col.length}</span>
                </div>
                {col.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg bg-[#090C12] border border-white/[0.07] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDone(t.id)}
                        className="text-left flex items-start gap-2 cursor-pointer"
                      >
                        {t.status === "Done" ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-zinc-600 mt-0.5 shrink-0" />
                        )}
                        <span className={`text-xs font-medium ${t.status === "Done" ? "line-through text-zinc-500" : "text-white"}`}>
                          {t.title}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="font-mono">{projectCode(t.projectId)}</span>
                      <span>{assigneeName(t.assigneeId)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-white/[0.05]">
                      <span className="font-mono text-[10px] text-zinc-500">{formatShortDate(t.dueDate)}</span>
                      <select
                        value={t.status}
                        onChange={(e) => setStatus(t.id, e.target.value as TaskStatus)}
                        className="bg-transparent text-[11px] text-[#38bdf8] focus:outline-none cursor-pointer"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-[#0D1017] text-white">{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {view === "list" && (
        <SectionPanel noPadding>
          <div className="divide-y divide-white/[0.05]">
            {filtered.map((t) => (
              <div key={t.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => toggleDone(t.id)}
                  className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                >
                  {t.status === "Done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-600 shrink-0" />
                  )}
                  <div>
                    <div className={`font-medium ${t.status === "Done" ? "line-through text-zinc-500" : "text-white"}`}>
                      {t.title}
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono">
                      {projectCode(t.projectId)} · {assigneeName(t.assigneeId)}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-zinc-400">{formatShortDate(t.dueDate)}</span>
                  <StatusLabel status={t.priority} />
                  <StatusLabel status={t.status} />
                  <GhostButton
                    danger
                    onClick={() => updateState((prev) => ({ ...prev, tasks: prev.tasks.filter((x) => x.id !== t.id) }))}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </GhostButton>
                </div>
              </div>
            ))}
          </div>
        </SectionPanel>
      )}

      {view === "calendar" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {calendarDays.map(([date, tasks]) => (
            <SectionPanel
              key={date}
              title={formatShortDate(date)}
              description={`${tasks.length} task${tasks.length === 1 ? "" : "s"} due`}
              noPadding
            >
              <div className="divide-y divide-white/[0.05]">
                {tasks.map((t) => (
                  <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{t.title}</div>
                      <div className="text-[11px] text-zinc-500">{projectCode(t.projectId)} · {assigneeName(t.assigneeId)}</div>
                    </div>
                    <StatusLabel status={t.status} />
                  </div>
                ))}
              </div>
            </SectionPanel>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Task"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreate}>Add Task</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Task Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
          </div>
          <Field label="Project">
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Assignee">
            <Select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}>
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
          <Field label="Due Date">
            <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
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
