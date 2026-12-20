"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Users,
  KeyRound,
  Lock,
  Search,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { DEFAULT_SYSTEM_ROLES } from "@/lib/admin/seed-data";
import {
  PERMISSION_CATALOG,
  RolePermissionMatrix,
  TeamMemberRecord,
  TeamRole,
} from "@/lib/admin/types";
import { formatINR, makeId } from "@/lib/admin/format";
import {
  PageHeader,
  StatCard,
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
  ProgressBar,
  Switch,
  EmptyState,
  FilterTabs,
} from "../ui";
import { SimpleBarChart } from "../Charts";

function normalizePermKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function humanizePermKey(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function TeamMembersView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [open, setOpen] = useState(false);
  const roleOptions = useMemo(() => state.roles.map((r) => r.role), [state.roles]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "Video Editor" as TeamRole,
    specialty: "",
    hourlyRate: 450,
    tools: "Premiere Pro, After Effects",
    location: "India",
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const assignedRole = roleOptions.includes(form.role) ? form.role : roleOptions[0] ?? "Video Editor";
    updateState(
      (prev) => ({
        ...prev,
        team: [
          ...prev.team,
          {
            id: makeId("tm"),
            name: form.name.trim(),
            email: form.email.trim(),
            role: assignedRole,
            specialty: form.specialty.trim() || assignedRole,
            availability: "Available",
            capacityPercent: 0,
            hourlyRate: Number(form.hourlyRate) || 0,
            completedProjects: 0,
            onTimeRate: 100,
            tools: form.tools.split(",").map((s) => s.trim()).filter(Boolean),
            location: form.location.trim(),
            joinedAt: new Date().toISOString().slice(0, 10),
          },
        ],
      }),
      { actor: state.settings.ownerName, action: "Added team member", entity: `${form.name.trim()} (${assignedRole})`, category: "Team" }
    );
    pushToast(`Added ${form.name.trim()}`, "success");
    setOpen(false);
    setForm({ ...form, name: "", email: "", specialty: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Team Management"
        title="Team Members"
        description="Manage editors, designers, project managers, role assignments, and delivery performance."
        actions={
          <PrimaryButton onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Member
          </PrimaryButton>
        }
      />

      {state.team.length === 0 ? (
        <SectionPanel>
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No team members yet"
            description="Add editors, designers, or account managers to assign projects, track capacity, and manage role-based permissions."
            action={
              <PrimaryButton onClick={() => setOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> Add First Member
              </PrimaryButton>
            }
          />
        </SectionPanel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {state.team.map((m) => (
            <SectionPanel key={m.id}>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{m.name}</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {m.role}{m.specialty ? ` · ${m.specialty}` : ""}
                    </div>
                  </div>
                  <StatusLabel status={m.availability} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/[0.06]">
                  <div>
                    <div className="text-[10px] text-zinc-500">Rate</div>
                    <div className="font-mono tabular-nums text-white mt-0.5">{formatINR(m.hourlyRate)}/h</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Completed</div>
                    <div className="font-mono tabular-nums text-white mt-0.5">{m.completedProjects}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">On-time</div>
                    <div className="font-mono tabular-nums text-emerald-400 mt-0.5">{m.onTimeRate}%</div>
                  </div>
                </div>
                {m.tools.length > 0 && (
                  <div className="text-[11px] text-zinc-500 truncate">{m.tools.join(" · ")}</div>
                )}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <select
                    value={m.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      updateState(
                        (prev) => ({
                          ...prev,
                          team: prev.team.map((x) =>
                            x.id === m.id ? { ...x, role: nextRole } : x
                          ),
                        }),
                        {
                          actor: state.settings.ownerName,
                          action: "Changed member role",
                          entity: `${m.name} → ${nextRole}`,
                          category: "Team",
                        }
                      );
                      pushToast(`${m.name} assigned to ${nextRole}`, "info");
                    }}
                    className="bg-transparent text-xs text-zinc-300 focus:outline-none cursor-pointer truncate max-w-[140px]"
                    aria-label={`Role for ${m.name}`}
                  >
                    {roleOptions.map((r) => (
                      <option key={r} value={r} className="bg-[#0D1017]">{r}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <select
                      value={m.availability}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          team: prev.team.map((x) =>
                            x.id === m.id ? { ...x, availability: e.target.value as TeamMemberRecord["availability"] } : x
                          ),
                        }))
                      }
                      className="bg-transparent text-xs text-zinc-400 focus:outline-none cursor-pointer"
                      aria-label={`Availability for ${m.name}`}
                    >
                      <option className="bg-[#0D1017]">Available</option>
                      <option className="bg-[#0D1017]">Busy</option>
                      <option className="bg-[#0D1017]">Overbooked</option>
                      <option className="bg-[#0D1017]">On Leave</option>
                    </select>
                    <GhostButton
                      danger
                      onClick={() =>
                        updateState(
                          (prev) => ({ ...prev, team: prev.team.filter((x) => x.id !== m.id) }),
                          { actor: state.settings.ownerName, action: "Removed team member", entity: m.name, category: "Team" }
                        )
                      }
                      title={`Remove ${m.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </GhostButton>
                  </div>
                </div>
              </div>
            </SectionPanel>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Team Member"
        footer={
          <>
            <SecondaryButton onClick={() => setOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>Save Member</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Editor or staff name" />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@domain.com" />
          </Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {roleOptions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label="Specialty">
            <Input value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="e.g. Color Grading, Shorts" />
          </Field>
          <Field label="Hourly Rate (₹)">
            <Input type="number" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: Number(e.target.value) })} />
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Tools (comma-separated)">
              <Input value={form.tools} onChange={(e) => setForm({ ...form, tools: e.target.value })} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const GROUP_OPTIONS = [
  "All",
  "Overview",
  "Business",
  "Sales & Finance",
  "Creative",
  "Team",
  "Website",
  "System",
  "Custom",
] as const;

export function RolesPermissionsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [groupFilter, setGroupFilter] = useState<string>("All");
  const [permSearch, setPermSearch] = useState("");

  // Create Role Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", description: "", cloneFrom: "Video Editor" });

  // Edit Role Modal
  const [editingRole, setEditingRole] = useState<RolePermissionMatrix | null>(null);
  const [editForm, setEditForm] = useState({ name: "", description: "" });

  // Delete Role Modal
  const [deletingRole, setDeletingRole] = useState<RolePermissionMatrix | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>("Video Editor");

  // Add Custom Permission Modal
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [newPermInput, setNewPermInput] = useState("");

  // Build unified permission metadata list (catalog + any custom keys)
  const allPermissions = useMemo(() => {
    const catalogMap = new Map(PERMISSION_CATALOG.map((p) => [p.key, p]));
    const keys = Array.from(
      new Set([
        ...PERMISSION_CATALOG.map((p) => p.key),
        ...state.roles.flatMap((r) => Object.keys(r.permissions)),
      ])
    );
    return keys.map((key) => {
      const def = catalogMap.get(key);
      return {
        key,
        label: def?.label ?? humanizePermKey(key),
        group: def?.group ?? "Custom",
        description: def?.description ?? "Custom studio permission key",
        isCustom: !def,
      };
    });
  }, [state.roles]);

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return allPermissions.filter((p) => {
      if (groupFilter !== "All" && p.group !== groupFilter) return false;
      if (!q) return true;
      return (
        p.key.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
      );
    });
  }, [allPermissions, groupFilter, permSearch]);

  const memberCountByRole = useMemo(() => {
    const map = new Map<string, number>();
    state.team.forEach((m) => map.set(m.role, (map.get(m.role) ?? 0) + 1));
    return map;
  }, [state.team]);

  const customRolesCount = state.roles.filter((r) => !r.isSystem).length;

  const isLockedPermission = (role: string, key: string) =>
    role === "Owner" && (key === "roles" || key === "settings");

  const togglePermission = (role: TeamRole, key: string, next: boolean) => {
    if (isLockedPermission(role, key) && !next) {
      pushToast("Owner must retain roles and settings access to prevent lockout.", "error");
      return;
    }
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) =>
          r.role === role ? { ...r, permissions: { ...r.permissions, [key]: next } } : r
        ),
      }),
      {
        actor: state.settings.ownerName,
        action: next ? "Granted permission" : "Revoked permission",
        entity: `${role} · ${key}`,
        category: "Team",
      }
    );
    pushToast(`${next ? "Granted" : "Revoked"} ${key} for ${role}`, "info");
  };

  const setAllForRole = (role: string, grant: boolean) => {
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) => {
          if (r.role !== role) return r;
          const nextPerms: Record<string, boolean> = {};
          allPermissions.forEach((p) => {
            nextPerms[p.key] = isLockedPermission(role, p.key) ? true : grant;
          });
          return { ...r, permissions: nextPerms };
        }),
      }),
      {
        actor: state.settings.ownerName,
        action: grant ? "Granted all permissions" : "Revoked all permissions",
        entity: role,
        category: "Team",
      }
    );
    pushToast(`${grant ? "Granted" : "Revoked"} all permissions for ${role}`, "info");
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = createForm.name.trim();
    if (!trimmed) return;
    if (state.roles.some((r) => r.role.toLowerCase() === trimmed.toLowerCase())) {
      pushToast(`Role "${trimmed}" already exists`, "error");
      return;
    }
    const source = state.roles.find((r) => r.role === createForm.cloneFrom);
    const permissions: Record<string, boolean> = {};
    allPermissions.forEach((p) => {
      permissions[p.key] = Boolean(source?.permissions[p.key]);
    });
    updateState(
      (prev) => ({
        ...prev,
        roles: [
          ...prev.roles,
          {
            role: trimmed,
            description: createForm.description.trim() || `Custom role based on ${source?.role ?? "blank template"}.`,
            isSystem: false,
            permissions,
          },
        ],
      }),
      {
        actor: state.settings.ownerName,
        action: "Created role",
        entity: trimmed,
        category: "Team",
      }
    );
    pushToast(`Created role "${trimmed}"`, "success");
    setCreateOpen(false);
    setCreateForm({ name: "", description: "", cloneFrom: state.roles[0]?.role ?? "" });
  };

  const handleDuplicateRole = (source: RolePermissionMatrix) => {
    let idx = 2;
    let candidate = `${source.role} Copy`;
    while (state.roles.some((r) => r.role.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${source.role} Copy ${idx}`;
      idx += 1;
    }
    updateState(
      (prev) => ({
        ...prev,
        roles: [
          ...prev.roles,
          {
            role: candidate,
            description: source.description,
            isSystem: false,
            permissions: { ...source.permissions },
          },
        ],
      }),
      {
        actor: state.settings.ownerName,
        action: "Duplicated role",
        entity: `${source.role} → ${candidate}`,
        category: "Team",
      }
    );
    pushToast(`Created "${candidate}"`, "success");
  };

  const openEditRole = (role: RolePermissionMatrix) => {
    setEditingRole(role);
    setEditForm({ name: role.role, description: role.description });
  };

  const handleSaveEditRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    const nextName = editingRole.isSystem ? editingRole.role : editForm.name.trim();
    if (!nextName) return;
    if (
      nextName.toLowerCase() !== editingRole.role.toLowerCase() &&
      state.roles.some((r) => r.role.toLowerCase() === nextName.toLowerCase())
    ) {
      pushToast(`Role "${nextName}" already exists`, "error");
      return;
    }
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) =>
          r.role === editingRole.role
            ? { ...r, role: nextName, description: editForm.description.trim() }
            : r
        ),
        team:
          nextName !== editingRole.role
            ? prev.team.map((m) => (m.role === editingRole.role ? { ...m, role: nextName } : m))
            : prev.team,
      }),
      {
        actor: state.settings.ownerName,
        action: "Updated role",
        entity: nextName,
        category: "Team",
      }
    );
    pushToast(`Updated role "${nextName}"`, "success");
    setEditingRole(null);
  };

  const confirmDeleteRole = () => {
    if (!deletingRole) return;
    if (deletingRole.isSystem) {
      pushToast("System roles cannot be deleted.", "error");
      setDeletingRole(null);
      return;
    }
    const fallbackRole =
      state.roles.find((r) => r.role === reassignTarget && r.role !== deletingRole.role)?.role ??
      "Owner";
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.filter((r) => r.role !== deletingRole.role),
        team: prev.team.map((m) =>
          m.role === deletingRole.role ? { ...m, role: fallbackRole } : m
        ),
      }),
      {
        actor: state.settings.ownerName,
        action: "Deleted role",
        entity: deletingRole.role,
        category: "Team",
      }
    );
    pushToast(`Deleted role "${deletingRole.role}"`, "info");
    setDeletingRole(null);
  };

  const handleAddPermission = (e: React.FormEvent) => {
    e.preventDefault();
    const key = normalizePermKey(newPermInput);
    if (!key) return;
    if (allPermissions.some((p) => p.key === key)) {
      pushToast(`Permission "${key}" already exists`, "error");
      return;
    }
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) => ({
          ...r,
          permissions: {
            ...r.permissions,
            [key]: r.role === "Owner",
          },
        })),
      }),
      {
        actor: state.settings.ownerName,
        action: "Added custom permission",
        entity: key,
        category: "Team",
      }
    );
    pushToast(`Added permission "${key}"`, "success");
    setNewPermInput("");
    setPermModalOpen(false);
  };

  const handleDeleteCustomPermission = (key: string) => {
    updateState(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) => {
          const rest = { ...r.permissions };
          delete rest[key];
          return { ...r, permissions: rest };
        }),
      }),
      {
        actor: state.settings.ownerName,
        action: "Removed custom permission",
        entity: key,
        category: "Team",
      }
    );
    pushToast(`Removed permission "${key}"`, "info");
  };

  const handleResetDefaults = () => {
    updateState(
      (prev) => {
        const defaultMap = new Map(DEFAULT_SYSTEM_ROLES.map((r) => [r.role, r]));
        const customRoles = prev.roles.filter((r) => !defaultMap.has(r.role));
        return {
          ...prev,
          roles: [
            ...DEFAULT_SYSTEM_ROLES.map((r) => ({ ...r, permissions: { ...r.permissions } })),
            ...customRoles,
          ],
        };
      },
      {
        actor: state.settings.ownerName,
        action: "Reset default role permissions",
        entity: "System RBAC matrix",
        category: "Team",
      }
    );
    pushToast("Default role permissions restored", "info");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access Control"
        title="Roles & Permissions"
        description="Create custom roles, configure granular module permissions, and assign studio access to team members."
        actions={
          <>
            <SecondaryButton onClick={handleResetDefaults}>
              <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
            </SecondaryButton>
            <SecondaryButton onClick={() => setPermModalOpen(true)}>
              <KeyRound className="w-3.5 h-3.5" /> Add Permission
            </SecondaryButton>
            <PrimaryButton onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Create Role
            </PrimaryButton>
          </>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Roles"
          value={state.roles.length}
          meta={`${state.roles.length - customRolesCount} system defaults`}
          accent="blue"
          icon={<ShieldCheck className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Custom Roles"
          value={customRolesCount}
          meta={customRolesCount === 0 ? "Create tailored access" : "Admin-defined"}
          accent="emerald"
          icon={<Plus className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Permission Keys"
          value={allPermissions.length}
          meta="Across 7 studio modules"
          icon={<KeyRound className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Assigned Members"
          value={state.team.length}
          meta="Synced with team directory"
          icon={<Users className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Role Cards Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.roles.map((r) => {
          const enabledCount = allPermissions.filter((p) => Boolean(r.permissions[p.key])).length;
          const memberCount = memberCountByRole.get(r.role) ?? 0;
          const pct = allPermissions.length > 0 ? Math.round((enabledCount / allPermissions.length) * 100) : 0;
          return (
            <SectionPanel key={r.role}>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white truncate">{r.role}</span>
                      {r.isSystem && (
                        <Lock className="w-3 h-3 text-zinc-500 shrink-0" aria-label="System role" />
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 min-h-[30px]">
                      {r.description || "No description provided."}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-400 shrink-0">
                    {memberCount} {memberCount === 1 ? "member" : "members"}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-500">Module access</span>
                    <span className="font-mono tabular-nums text-zinc-200">
                      {enabledCount}/{allPermissions.length} ({pct}%)
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    color={r.role === "Owner" ? "bg-emerald-400" : "bg-[#007fd4]"}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAllForRole(r.role, true)}
                      className="text-[11px] text-zinc-400 hover:text-emerald-400 px-1.5 py-0.5 rounded hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      Grant all
                    </button>
                    <span className="text-zinc-700">·</span>
                    <button
                      type="button"
                      onClick={() => setAllForRole(r.role, false)}
                      className="text-[11px] text-zinc-400 hover:text-rose-400 px-1.5 py-0.5 rounded hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      Revoke all
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <GhostButton onClick={() => openEditRole(r)} title={`Edit ${r.role}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </GhostButton>
                    <GhostButton onClick={() => handleDuplicateRole(r)} title={`Duplicate ${r.role}`}>
                      <Copy className="w-3.5 h-3.5" />
                    </GhostButton>
                    {!r.isSystem && (
                      <GhostButton
                        danger
                        onClick={() => {
                          setDeletingRole(r);
                          setReassignTarget(state.roles.find((x) => x.role !== r.role)?.role ?? "Owner");
                        }}
                        title={`Delete ${r.role}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </GhostButton>
                    )}
                  </div>
                </div>
              </div>
            </SectionPanel>
          );
        })}
      </div>

      {/* Filter & Permission Matrix */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <FilterTabs
            tabs={GROUP_OPTIONS.filter(
              (g) => g === "All" || allPermissions.some((p) => p.group === g)
            ).map((g) => ({
              id: g,
              label: g,
              count:
                g === "All"
                  ? allPermissions.length
                  : allPermissions.filter((p) => p.group === g).length,
            }))}
            value={groupFilter}
            onChange={setGroupFilter}
          />
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={permSearch}
              onChange={(e) => setPermSearch(e.target.value)}
              placeholder="Filter permissions..."
              className="pl-8 h-9"
            />
          </div>
        </div>

        <SectionPanel
          noPadding
          title="Permission Matrix"
          description="Changes apply immediately and are recorded in Activity Logs."
        >
          {filteredPermissions.length === 0 ? (
            <EmptyState
              icon={<KeyRound className="w-5 h-5" />}
              title="No matching permissions"
              description="Try clearing the search filter or add a custom permission key."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.015] text-[11px] text-zinc-400 font-medium">
                    <th className="py-3 px-5 whitespace-nowrap sticky left-0 bg-[#0C1018] z-10 min-w-[230px]">
                      Module Permission
                    </th>
                    {state.roles.map((r) => (
                      <th key={r.role} className="py-3 px-4 whitespace-nowrap text-center min-w-[120px]">
                        <div className="text-zinc-200 font-semibold">{r.role}</div>
                        <div className="text-[10px] text-zinc-500 font-normal font-mono tabular-nums mt-0.5">
                          {memberCountByRole.get(r.role) ?? 0} assigned
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {filteredPermissions.map((perm) => (
                    <tr key={perm.key} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 px-5 sticky left-0 bg-[#0A0D14] z-10">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-white flex items-center gap-2">
                              {perm.label}
                              <span className="text-[10px] font-mono text-zinc-500">{perm.group}</span>
                            </div>
                            <div className="text-[11px] text-zinc-500 mt-0.5">{perm.description}</div>
                          </div>
                          {perm.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomPermission(perm.key)}
                              className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                              title={`Remove custom permission ${perm.key}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      {state.roles.map((r) => {
                        const locked = isLockedPermission(r.role, perm.key);
                        return (
                          <td key={r.role} className="py-3 px-4 text-center">
                            <div className="inline-flex justify-center items-center gap-1">
                              <Switch
                                checked={Boolean(r.permissions[perm.key])}
                                onChange={(next) => togglePermission(r.role, perm.key, next)}
                              />
                              {locked && <Lock className="w-2.5 h-2.5 text-zinc-600" />}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionPanel>
      </div>

      {/* Team Member Role Assignment */}
      <SectionPanel
        noPadding
        title="Member Role Assignments"
        description="Assign any default or custom role to active team members."
      >
        {state.team.length === 0 ? (
          <div className="py-10 px-5 text-center space-y-1.5">
            <div className="text-xs font-medium text-white">No team members to assign yet</div>
            <p className="text-[11px] text-zinc-500">
              Add members in Team Members to assign them to roles here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.015] text-[11px] text-zinc-500 font-medium">
                  <th className="py-2.5 px-5 whitespace-nowrap">Member</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Specialty</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Availability</th>
                  <th className="py-2.5 px-5 whitespace-nowrap text-right">Assigned Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {state.team.map((m) => (
                  <tr key={m.id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-5">
                      <div className="font-medium text-white">{m.name}</div>
                      {m.email && <div className="text-[11px] text-zinc-500">{m.email}</div>}
                    </td>
                    <td className="py-3 px-4 text-zinc-400">{m.specialty || "—"}</td>
                    <td className="py-3 px-4"><StatusLabel status={m.availability} /></td>
                    <td className="py-3 px-5 text-right">
                      <Select
                        value={m.role}
                        onChange={(e) => {
                          const nextRole = e.target.value;
                          updateState(
                            (prev) => ({
                              ...prev,
                              team: prev.team.map((x) =>
                                x.id === m.id ? { ...x, role: nextRole } : x
                              ),
                            }),
                            {
                              actor: state.settings.ownerName,
                              action: "Reassigned role",
                              entity: `${m.name} → ${nextRole}`,
                              category: "Team",
                            }
                          );
                          pushToast(`${m.name} moved to ${nextRole}`, "success");
                        }}
                        className="w-48 ml-auto"
                      >
                        {state.roles.map((r) => (
                          <option key={r.role} value={r.role}>{r.role}</option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionPanel>

      {/* Create Role Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Role"
        description="Define a new role and optionally clone permissions from an existing template."
        footer={
          <>
            <SecondaryButton onClick={() => setCreateOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreateRole}>Create Role</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <Field label="Role Name" required>
            <Input
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="e.g. Colorist, Account Manager, QA Reviewer"
            />
          </Field>
          <Field label="Clone Permissions From">
            <Select
              value={createForm.cloneFrom}
              onChange={(e) => setCreateForm({ ...createForm, cloneFrom: e.target.value })}
            >
              <option value="">Start with no permissions</option>
              {state.roles.map((r) => (
                <option key={r.role} value={r.role}>{r.role}</option>
              ))}
            </Select>
          </Field>
          <Field label="Description">
            <Textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Describe what members with this role can access and manage."
            />
          </Field>
        </form>
      </Modal>

      {/* Edit Role Modal */}
      <Modal
        open={Boolean(editingRole)}
        onClose={() => setEditingRole(null)}
        title={editingRole?.isSystem ? `Edit ${editingRole.role} Details` : "Edit Custom Role"}
        description={
          editingRole?.isSystem
            ? "System role names are locked to preserve default access rules. You can update its description and permissions."
            : "Update role name and description. Assigned team members update automatically."
        }
        footer={
          <>
            <SecondaryButton onClick={() => setEditingRole(null)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSaveEditRole}>Save Changes</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSaveEditRole} className="space-y-4">
          <Field label="Role Name" required>
            <Input
              value={editForm.name}
              disabled={Boolean(editingRole?.isSystem)}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
          </Field>
        </form>
      </Modal>

      {/* Delete Role Modal */}
      <Modal
        open={Boolean(deletingRole)}
        onClose={() => setDeletingRole(null)}
        title={`Delete "${deletingRole?.role}"?`}
        description="This custom role will be removed from the permission matrix."
        footer={
          <>
            <SecondaryButton onClick={() => setDeletingRole(null)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={confirmDeleteRole}>Delete Role</PrimaryButton>
          </>
        }
      >
        <div className="space-y-3 text-xs text-zinc-300">
          {deletingRole && (memberCountByRole.get(deletingRole.role) ?? 0) > 0 ? (
            <Field label="Reassign affected team members to">
              <Select value={reassignTarget} onChange={(e) => setReassignTarget(e.target.value)}>
                {state.roles
                  .filter((r) => r.role !== deletingRole.role)
                  .map((r) => (
                    <option key={r.role} value={r.role}>{r.role}</option>
                  ))}
              </Select>
            </Field>
          ) : (
            <p className="text-zinc-400">No team members are currently assigned to this role.</p>
          )}
        </div>
      </Modal>

      {/* Add Custom Permission Modal */}
      <Modal
        open={permModalOpen}
        onClose={() => setPermModalOpen(false)}
        title="Add Custom Permission"
        description="Create a new permission key across all roles (enabled by default for Owner only)."
        footer={
          <>
            <SecondaryButton onClick={() => setPermModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleAddPermission}>Add Permission</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleAddPermission} className="space-y-3">
          <Field label="Permission Key" required>
            <Input
              value={newPermInput}
              onChange={(e) => setNewPermInput(e.target.value)}
              placeholder="e.g. export_reports, manage_coupons"
            />
          </Field>
          {newPermInput.trim() && (
            <div className="text-[11px] text-zinc-500">
              Saved as: <span className="font-mono text-zinc-300">{normalizePermKey(newPermInput)}</span>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

export function WorkloadView() {
  const { state } = useAdminStore();

  const chartData = state.team.map((m) => ({
    label: m.name.split(" ")[0],
    value: m.capacityPercent,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Team Management"
        title="Availability & Workload"
        description="Monitor editor capacity, active project assignments, and on-time delivery balance."
      />

      {state.team.length === 0 ? (
        <SectionPanel>
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No workload data yet"
            description="Add team members and assign active projects to track studio capacity utilization."
          />
        </SectionPanel>
      ) : (
        <>
          <SectionPanel title="Capacity Utilization (%)" description="Target healthy studio load below 85%">
            <SimpleBarChart data={chartData} height={260} labelName="Capacity %" barColor="#007fd4" />
          </SectionPanel>

          <SectionPanel noPadding>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                    <th className="py-3 px-5 whitespace-nowrap">Member</th>
                    <th className="py-3 px-4 whitespace-nowrap">Role</th>
                    <th className="py-3 px-4 whitespace-nowrap">Active Projects</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-5 whitespace-nowrap">Capacity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {state.team.map((m) => {
                    const activeCount = state.projects.filter(
                      (p) => p.editorId === m.id && !["Completed", "Delivered", "Cancelled"].includes(p.status)
                    ).length;
                    return (
                      <tr key={m.id} className="hover:bg-white/[0.025]">
                        <td className="py-3 px-5 font-medium text-white">{m.name}</td>
                        <td className="py-3 px-4 text-zinc-400">{m.role}</td>
                        <td className="py-3 px-4 font-mono tabular-nums text-white">{activeCount}</td>
                        <td className="py-3 px-4"><StatusLabel status={m.availability} /></td>
                        <td className="py-3 px-5">
                          <ProgressBar
                            value={m.capacityPercent}
                            color={m.capacityPercent > 85 ? "bg-rose-500" : m.capacityPercent > 65 ? "bg-amber-400" : "bg-emerald-400"}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionPanel>
        </>
      )}
    </div>
  );
}
