"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Plus,
  MessageCircle,
  Mail,
  AtSign,
  UserCheck,
  LayoutGrid,
  List,
  Trash2,
  Edit3,
  Download,
  Bold,
  Italic,
  Code,
  List as BulletListIcon,
  ListOrdered,
  Clock,
  Copy,
  Send,
  FileText,
  Eraser,
  Users,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { ClientCategory, Lead, LeadStatus } from "@/lib/admin/types";
import { exportToCsv, formatINR, formatShortDate, makeId } from "@/lib/admin/format";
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
  Drawer,
  Field,
  Input,
  Select,
  EmptyState,
} from "../ui";

const LEAD_STATUSES: LeadStatus[] = [
  "New",
  "Contacted",
  "Quoted",
  "Won",
  "Closed",
];

type LeadFilter = "All" | LeadStatus | "Follow-ups";

const makeEmptyForm = (): Omit<Lead, "id" | "createdAt"> => ({
  name: "",
  instagram: "",
  email: "",
  whatsapp: "",
  youtube: "",
  category: "YouTuber",
  service: "Shorts Editing",
  budget: 0,
  source: "Instagram",
  notes: "",
  followUpDate: new Date().toISOString().slice(0, 10),
  status: "New",
});

const MESSAGE_TEMPLATES = [
  {
    id: "intro",
    label: "First Reply",
    body: (name: string, service: string) =>
      `Hey ${name || "there"}, thanks for reaching out to OneFrame Studios about ${service || "editing"}. Could you share a sample link or reference video so we can confirm turnaround and pricing?`,
  },
  {
    id: "quote",
    label: "Pricing Quote",
    body: (name: string, service: string) =>
      `Hi ${name || "there"}, here is our estimate for ${service || "your project"}:\n- Delivery: 24–72 hours\n- Revisions: 2 included rounds\n- Payment: 50% advance to lock an editor slot\nLet me know if you'd like to proceed.`,
  },
  {
    id: "followup",
    label: "Follow-up",
    body: (name: string, service: string) =>
      `Hey ${name || "there"}, just checking in on your ${service || "editing"} request. We have editor slots open this week if you're ready to kick off!`,
  },
  {
    id: "advance",
    label: "Advance Request",
    body: (name: string, service: string) =>
      `Awesome ${name || "there"} — we're locked in for ${service || "your project"}. Please share the raw footage Drive link and confirm the 50% advance so our editor can start immediately.`,
  },
  {
    id: "portfolio",
    label: "Portfolio Link",
    body: (name: string) =>
      `Hey ${name || "there"}, you can check out our latest edits and color grading vault here: https://oneframestudios.com/projects`,
  },
];

function applyTextWrap(
  el: HTMLTextAreaElement | null,
  currentValue: string,
  prefix: string,
  suffix = "",
  fallback = "text"
): string {
  if (!el) return `${currentValue}${prefix}${fallback}${suffix}`;
  const start = el.selectionStart ?? currentValue.length;
  const end = el.selectionEnd ?? currentValue.length;
  const selected = currentValue.slice(start, end) || fallback;
  return `${currentValue.slice(0, start)}${prefix}${selected}${suffix}${currentValue.slice(end)}`;
}

function TextFormattingToolbar({
  targetRef,
  value,
  onChange,
  leadName,
  leadService,
  onCopy,
}: {
  targetRef: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  leadName?: string;
  leadService?: string;
  onCopy?: () => void;
}) {
  const stamp = () => {
    const now = new Date();
    const label = `[${now.toISOString().slice(0, 10)} ${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}] `;
    onChange(value ? `${value}\n${label}` : label);
  };

  return (
    <div className="rounded-t-lg bg-[#0B0F17] border border-b-0 border-white/[0.1] px-2 py-1.5 flex flex-wrap items-center gap-1">
      <button
        type="button"
        title="Bold"
        onClick={() => onChange(applyTextWrap(targetRef.current, value, "**", "**", "bold"))}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <Bold className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title="Italic"
        onClick={() => onChange(applyTextWrap(targetRef.current, value, "_", "_", "italic"))}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <Italic className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title="Inline code"
        onClick={() => onChange(applyTextWrap(targetRef.current, value, "`", "`", "code"))}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <Code className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title="Bullet list"
        onClick={() => onChange(value ? `${value}\n- ` : "- ")}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <BulletListIcon className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title="Numbered list"
        onClick={() => onChange(value ? `${value}\n1. ` : "1. ")}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <ListOrdered className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        title="Insert timestamp"
        onClick={stamp}
        className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
      >
        <Clock className="w-3.5 h-3.5" />
      </button>

      <span className="h-4 w-px bg-white/[0.1] mx-1" />

      <select
        defaultValue=""
        onChange={(e) => {
          const tpl = MESSAGE_TEMPLATES.find((t) => t.id === e.target.value);
          if (tpl) {
            const text = tpl.body(leadName ?? "", leadService ?? "");
            onChange(value ? `${value}\n\n${text}` : text);
          }
          e.target.value = "";
        }}
        className="bg-white/[0.04] border border-white/[0.08] rounded px-2 py-1 text-[11px] text-zinc-300 focus:outline-none cursor-pointer"
        aria-label="Insert message template"
      >
        <option value="" className="bg-[#0D1017]">Templates…</option>
        {MESSAGE_TEMPLATES.map((t) => (
          <option key={t.id} value={t.id} className="bg-[#0D1017]">
            {t.label}
          </option>
        ))}
      </select>

      <div className="ml-auto flex items-center gap-0.5">
        {onCopy && (
          <button
            type="button"
            title="Copy text"
            onClick={onCopy}
            className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          title="Clear text"
          onClick={() => onChange("")}
          className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function LeadsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [filter, setFilter] = useState<LeadFilter>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"table" | "board">("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState<Omit<Lead, "id" | "createdAt">>(makeEmptyForm);
  const notesRef = useRef<HTMLTextAreaElement | null>(null);

  // Reply via Email / Message Composer Drawer
  const [composerLeadId, setComposerLeadId] = useState<string | null>(null);
  const [composerToEmail, setComposerToEmail] = useState("");
  const [composerSubject, setComposerSubject] = useState("");
  const [composerBody, setComposerBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyFeedback, setReplyFeedback] = useState<{ type: "success" | "info" | "error"; text: string } | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const composerLead = useMemo(
    () => (composerLeadId ? state.leads.find((l) => l.id === composerLeadId) ?? null : null),
    [composerLeadId, state.leads]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.leads.filter((lead) => {
      if (filter === "Follow-ups") {
        if (!lead.followUpDate || lead.status === "Won" || lead.status === "Closed" || lead.status === "Converted" || lead.status === "Lost") return false;
      } else if (filter !== "All" && lead.status !== filter) {
        return false;
      }
      if (sourceFilter !== "All" && lead.source !== sourceFilter) return false;
      if (categoryFilter !== "All" && lead.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.instagram.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.whatsapp.toLowerCase().includes(q) ||
        lead.service.toLowerCase().includes(q) ||
        lead.source.toLowerCase().includes(q)
      );
    });
  }, [state.leads, filter, sourceFilter, categoryFilter, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length && filtered.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((l) => l.id));
    }
  };

  const bulkStatusUpdate = (status: LeadStatus) => {
    if (selectedIds.length === 0) return;
    updateState(
      (prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (selectedIds.includes(l.id) ? { ...l, status } : l)),
      }),
      {
        actor: state.settings.ownerName,
        action: `Bulk updated ${selectedIds.length} leads`,
        entity: status,
        category: "CRM",
      }
    );
    pushToast(`Updated ${selectedIds.length} leads to ${status}`, "success");
    setSelectedIds([]);
  };

  const bulkCopyField = (field: "email" | "whatsapp") => {
    const chosen = state.leads.filter((l) => selectedIds.includes(l.id) && l[field]);
    if (chosen.length === 0) {
      pushToast(`No ${field} values found in selected leads.`, "info");
      return;
    }
    navigator.clipboard?.writeText(chosen.map((l) => l[field]).join(", ")).catch(() => {});
    pushToast(`Copied ${chosen.length} ${field} entries`, "success");
  };

  const openCreate = () => {
    setEditing(null);
    setForm(makeEmptyForm());
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditing(lead);
    const { id: _id, createdAt: _c, ...rest } = lead;
    void _id;
    void _c;
    setForm(rest);
    setModalOpen(true);
  };

  const openComposer = (lead: Lead) => {
    setComposerLeadId(lead.id);
    setComposerToEmail(lead.email || "");
    setComposerSubject(`OneFrame Studios — ${lead.service || "Project Inquiry"}`);
    setComposerBody(MESSAGE_TEMPLATES[0].body(lead.name, lead.service));
    setReplyFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateState(
        (prev) => ({
          ...prev,
          leads: prev.leads.map((l) => (l.id === editing.id ? { ...editing, ...form } : l)),
        }),
        { actor: state.settings.ownerName, action: "Updated lead", entity: form.name, category: "CRM" }
      );
      pushToast(`Updated ${form.name}`, "success");
    } else {
      updateState(
        (prev) => ({
          ...prev,
          leads: [
            {
              id: makeId("ld"),
              createdAt: new Date().toISOString().slice(0, 10),
              ...form,
              budget: Number(form.budget) || 0,
            },
            ...prev.leads,
          ],
        }),
        { actor: state.settings.ownerName, action: "Added lead", entity: form.name, category: "CRM" }
      );
      pushToast(`Added lead ${form.name}`, "success");
    }
    setModalOpen(false);
  };

  const convertToClient = (lead: Lead) => {
    const code = `CL-${String(state.clients.length + 101)}`;
    const initials = lead.name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? "")
      .join("");
    updateState(
      (prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === lead.id ? { ...l, status: "Converted" } : l)),
        clients: [
          {
            id: makeId("cli"),
            code,
            name: lead.name,
            company: lead.youtube || lead.instagram || lead.category,
            email: lead.email,
            phone: lead.whatsapp,
            instagram: lead.instagram,
            youtube: lead.youtube,
            category: lead.category,
            status: "Active",
            joinedAt: new Date().toISOString().slice(0, 10),
            notes: lead.notes,
            avatarInitials: initials || "CL",
            conversations: [],
          },
          ...prev.clients,
        ],
      }),
      { actor: state.settings.ownerName, action: "Converted lead to client", entity: `${lead.name} → ${code}`, category: "CRM" }
    );
    pushToast(`${lead.name} converted to client ${code}`, "success");
  };

  const mapLeadStatusToDb = (status: LeadStatus): string => {
    if (status === "New") return "UNREAD";
    if (status === "Won" || status === "Converted") return "CONVERTED";
    return "READ";
  };

  const syncContactStatus = (id: string, status: LeadStatus) => {
    if (id.startsWith("ld-")) return;
    void fetch("/api/admin/contacts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: mapLeadStatusToDb(status) }),
    }).catch(() => {});
  };

  const deleteLead = (lead: Lead) => {
    updateState(
      (prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== lead.id),
        contacts: prev.contacts.filter((c) => c.id !== lead.id),
      }),
      { actor: state.settings.ownerName, action: "Removed lead", entity: lead.name, category: "CRM" }
    );
    setSelectedIds((prev) => prev.filter((id) => id !== lead.id));
    if (!lead.id.startsWith("ld-")) {
      void fetch("/api/admin/contacts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id }),
      }).catch(() => {});
    }
    pushToast(`Deleted ${lead.name}`, "info");
  };

  const updateLeadStatus = (id: string, status: LeadStatus) => {
    updateState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === id ? { ...l, status } : l)),
    }));
    syncContactStatus(id, status);
  };

  const saveMessageToLeadNotes = () => {
    if (!composerLead || !composerBody.trim()) return;
    const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const entry = `[${stamp} · Note]\n${composerBody.trim()}`;
    updateState(
      (prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === composerLead.id
            ? { ...l, notes: l.notes ? `${l.notes}\n\n${entry}` : entry, status: l.status === "New" ? "Contacted" : l.status }
            : l
        ),
      }),
      { actor: state.settings.ownerName, action: "Logged lead outreach message", entity: composerLead.name, category: "CRM" }
    );
    pushToast("Message logged to lead notes", "success");
  };

  const sendReplyEmail = async () => {
    if (!composerLead) return;
    const targetEmail = composerToEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      setReplyFeedback({ type: "error", text: "Enter a valid recipient email address." });
      return;
    }
    if (!composerSubject.trim() || !composerBody.trim()) {
      setReplyFeedback({ type: "error", text: "Subject and message body are required." });
      return;
    }

    setSendingReply(true);
    setReplyFeedback(null);
    try {
      const res = await fetch("/api/admin/leads/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: composerLead.id,
          leadName: composerLead.name,
          toEmail: targetEmail,
          subject: composerSubject.trim(),
          message: composerBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setReplyFeedback({ type: "error", text: data.error || "Failed to send email reply." });
        return;
      }

      updateState(
        (prev) => ({
          ...prev,
          leads: prev.leads.map((l) =>
            l.id === composerLead.id
              ? {
                  ...l,
                  email: l.email || targetEmail,
                  status: l.status === "New" ? "Contacted" : l.status,
                  replies: [data.replyRecord, ...(l.replies ?? [])],
                }
              : l
          ),
        }),
        {
          actor: state.settings.ownerName,
          action: data.sent ? "Sent email reply" : "Logged email reply",
          entity: `${composerLead.name} (${targetEmail})`,
          category: "CRM",
        }
      );

      setReplyFeedback({
        type: data.sent ? "success" : "info",
        text: data.sent
          ? `Email delivered to ${targetEmail} via Mailtrap and saved to history.`
          : `Saved to reply history. ${data.message || "Set MAILTRAP_TOKEN for live email delivery."}`,
      });
      pushToast(data.sent ? `Reply sent to ${targetEmail}` : "Reply logged in history", data.sent ? "success" : "info");
    } catch {
      setReplyFeedback({ type: "error", text: "Network error while sending reply." });
    } finally {
      setSendingReply(false);
    }
  };

  const waHref = (num: string, text?: string) => {
    const clean = num.replace(/[^\d]/g, "");
    return `https://wa.me/${clean}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  };
  const igHref = (handle: string) =>
    `https://instagram.com/${handle.replace(/^@/, "")}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CRM & Outreach"
        title="Leads & CRM"
        description="Track creator and brand inquiries with message templates, formatting toolbar, bulk actions, and one-click outreach."
        actions={
          <>
            <SecondaryButton
              onClick={() =>
                exportToCsv(
                  "oneframe-leads.csv",
                  ["Name", "Category", "Service", "Budget", "Status", "Source", "Follow-up", "Email", "WhatsApp"],
                  filtered.map((l) => [l.name, l.category, l.service, l.budget, l.status, l.source, l.followUpDate, l.email, l.whatsapp])
                )
              }
            >
              <Download className="w-3.5 h-3.5" /> Export
            </SecondaryButton>
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" /> New Lead
            </PrimaryButton>
          </>
        }
      />

      <FilterTabs<LeadFilter>
        tabs={[
          { id: "All", label: "All Leads", count: state.leads.length },
          ...LEAD_STATUSES.map((s) => ({
            id: s as LeadFilter,
            label: s,
            count: state.leads.filter((l) => l.status === s).length,
          })),
          {
            id: "Follow-ups",
            label: "Follow-ups",
            count: state.leads.filter(
              (l) =>
                Boolean(l.followUpDate) &&
                l.status !== "Won" &&
                l.status !== "Closed" &&
                l.status !== "Converted" &&
                l.status !== "Lost"
            ).length,
          },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {/* Lead Management Toolbar */}
      <div className="admin-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, IG, email, WhatsApp, service..."
            className="w-full sm:w-64"
          />
          <Select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-36"
            aria-label="Filter by source"
          >
            <option value="All">All Sources</option>
            <option value="Instagram">Instagram</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Website">Website</option>
            <option value="YouTube">YouTube</option>
            <option value="Discord">Discord</option>
            <option value="Referral">Referral</option>
          </Select>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-36"
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            <option value="YouTuber">YouTuber</option>
            <option value="Streamer">Streamer</option>
            <option value="Business">Business</option>
            <option value="Creator">Creator</option>
            <option value="Agency">Agency</option>
          </Select>
        </div>

        <div className="flex items-center gap-2">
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
              onClick={() => setView("board")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                view === "board" ? "bg-[#007fd4] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Board
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl bg-[#007fd4]/10 border border-[#007fd4]/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-white font-mono tabular-nums">
            {selectedIds.length} lead{selectedIds.length === 1 ? "" : "s"} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) bulkStatusUpdate(e.target.value as LeadStatus);
                e.target.value = "";
              }}
              className="w-40 h-8"
            >
              <option value="">Set status…</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
            <SecondaryButton className="h-8 text-xs" onClick={() => bulkCopyField("email")}>
              <Mail className="w-3.5 h-3.5" /> Copy Emails
            </SecondaryButton>
            <SecondaryButton className="h-8 text-xs" onClick={() => bulkCopyField("whatsapp")}>
              <MessageCircle className="w-3.5 h-3.5" /> Copy WhatsApp
            </SecondaryButton>
            <GhostButton onClick={() => setSelectedIds([])}>Clear</GhostButton>
          </div>
        </div>
      )}

      {view === "table" ? (
        <SectionPanel noPadding>
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="No leads found"
              description="Add your first creator or client inquiry to start using templates, follow-ups, and one-click messaging."
              action={
                <PrimaryButton onClick={openCreate}>
                  <Plus className="w-3.5 h-3.5" /> Add First Lead
                </PrimaryButton>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                    <th className="py-3 pl-5 pr-2 w-8">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === filtered.length && filtered.length > 0}
                        onChange={toggleSelectAll}
                        aria-label="Select all leads"
                        className="accent-[#007fd4] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">Lead</th>
                    <th className="py-3 px-4 whitespace-nowrap">Service</th>
                    <th className="py-3 px-4 whitespace-nowrap">Budget</th>
                    <th className="py-3 px-4 whitespace-nowrap">Source</th>
                    <th className="py-3 px-4 whitespace-nowrap">Follow-up</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {filtered.map((lead) => (
                    <tr key={lead.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.name}`}
                          className="accent-[#007fd4] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-white">{lead.name}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">
                          {lead.category}
                          {lead.instagram ? ` · ${lead.instagram}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{lead.service}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white whitespace-nowrap">
                        {formatINR(lead.budget)}
                      </td>
                      <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">{lead.source}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                        {formatShortDate(lead.followUpDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={lead.status}
                          onChange={(e) => updateLeadStatus(lead.id, e.target.value as LeadStatus)}
                          className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
                        >
                          {LEAD_STATUSES.map((s) => (
                            <option key={s} value={s} className="bg-[#0D1017] text-white">
                              {s}
                            </option>
                          ))}
                        </select>
                        <div className="mt-0.5"><StatusLabel status={lead.status} /></div>
                      </td>
                      <td className="py-3 px-5">
                        <div className="flex items-center justify-end gap-1">
                          <GhostButton
                            title="Compose Message"
                            onClick={() => openComposer(lead)}
                            className="text-[#38bdf8] hover:text-white"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </GhostButton>
                          {lead.whatsapp && (
                            <a
                              href={waHref(lead.whatsapp)}
                              target="_blank"
                              rel="noreferrer"
                              title="WhatsApp"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {lead.instagram && (
                            <a
                              href={igHref(lead.instagram)}
                              target="_blank"
                              rel="noreferrer"
                              title="Instagram"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-pink-400 hover:bg-pink-500/10"
                            >
                              <AtSign className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {lead.email && (
                            <a
                              href={`mailto:${lead.email}`}
                              title="Email"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-[#38bdf8] hover:bg-[#007fd4]/10"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {lead.status !== "Converted" && (
                            <GhostButton
                              title="Convert to Client"
                              onClick={() => convertToClient(lead)}
                              className="text-emerald-400 hover:text-emerald-300"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </GhostButton>
                          )}
                          <GhostButton title="Edit" onClick={() => openEdit(lead)}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </GhostButton>
                          <GhostButton danger title="Delete" onClick={() => deleteLead(lead)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </GhostButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionPanel>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {LEAD_STATUSES.map((status) => {
            const colLeads = filtered.filter((l) => l.status === status);
            return (
              <div
                key={status}
                className="w-[270px] shrink-0 rounded-xl bg-[#10131A]/70 border border-white/[0.07] p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-2 border-b border-white/[0.06]">
                  <StatusLabel status={status} />
                  <span className="font-mono text-[11px] text-zinc-500">{colLeads.length}</span>
                </div>
                {colLeads.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-zinc-600">No leads</div>
                ) : (
                  colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => openEdit(lead)}
                      className="rounded-lg bg-[#090C12] border border-white/[0.07] hover:border-[#007fd4]/50 p-3 space-y-2 cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-medium text-white">{lead.name}</div>
                      <div className="text-[11px] text-zinc-400">
                        {lead.service} · {lead.category}
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className="font-mono text-white tabular-nums">{formatINR(lead.budget)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openComposer(lead);
                          }}
                          className="text-[#38bdf8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" /> Message
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New / Edit Lead Modal with Text Formatting Toolbar */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Lead" : "New Lead"}
        maxWidth="max-w-2xl"
        footer={
          <>
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleSave}>{editing ? "Save Changes" : "Add Lead"}</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Client Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ClientCategory })}
            >
              <option value="YouTuber">YouTuber</option>
              <option value="Streamer">Streamer</option>
              <option value="Business">Business</option>
              <option value="Creator">Creator</option>
              <option value="Agency">Agency</option>
            </Select>
          </Field>
          <Field label="Instagram">
            <Input value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} placeholder="@handle" />
          </Field>
          <Field label="WhatsApp Number">
            <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="+91 ..." />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="YouTube Channel">
            <Input value={form.youtube} onChange={(e) => setForm({ ...form, youtube: e.target.value })} />
          </Field>
          <Field label="Required Service">
            <Input value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} />
          </Field>
          <Field label="Budget (₹)">
            <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} />
          </Field>
          <Field label="Lead Source">
            <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              <option>Instagram</option>
              <option>WhatsApp</option>
              <option>Website</option>
              <option>YouTube</option>
              <option>Discord</option>
              <option>Referral</option>
            </Select>
          </Field>
          <Field label="Follow-up Date">
            <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Lead Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Conversation Notes & Messages">
              <div>
                <TextFormattingToolbar
                  targetRef={notesRef}
                  value={form.notes}
                  onChange={(next) => setForm({ ...form, notes: next })}
                  leadName={form.name}
                  leadService={form.service}
                  onCopy={() => {
                    navigator.clipboard?.writeText(form.notes).catch(() => {});
                    pushToast("Notes copied", "info");
                  }}
                />
                <textarea
                  ref={notesRef}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Write notes, insert templates, format text, or log client messages..."
                  className="w-full px-3 py-2.5 rounded-b-lg bg-[#080B11] border border-white/[0.1] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 transition-all resize-y min-h-[120px]"
                />
              </div>
            </Field>
          </div>
        </form>
      </Modal>

      {/* Reply via Email / Message Composer Drawer */}
      <Drawer
        open={Boolean(composerLead)}
        onClose={() => setComposerLeadId(null)}
        title={composerLead ? `Reply to ${composerLead.name}` : "Reply via Email"}
        subtitle={composerLead ? `${composerLead.service} · ${composerLead.source}` : undefined}
        width="max-w-xl"
      >
        {composerLead && (
          <div className="space-y-4">
            <Field label="Recipient Email" required>
              <Input
                type="email"
                value={composerToEmail}
                onChange={(e) => setComposerToEmail(e.target.value)}
                placeholder="client@example.com"
              />
            </Field>
            <Field label="Email Subject" required>
              <Input
                value={composerSubject}
                onChange={(e) => setComposerSubject(e.target.value)}
              />
            </Field>
            <Field label="Message Body" required>
              <div>
                <TextFormattingToolbar
                  targetRef={composerRef}
                  value={composerBody}
                  onChange={setComposerBody}
                  leadName={composerLead.name}
                  leadService={composerLead.service}
                  onCopy={() => {
                    navigator.clipboard?.writeText(composerBody).catch(() => {});
                    pushToast("Message copied to clipboard", "success");
                  }}
                />
                <textarea
                  ref={composerRef}
                  value={composerBody}
                  onChange={(e) => setComposerBody(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-b-lg bg-[#080B11] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 min-h-[180px] resize-y"
                />
              </div>
            </Field>

            {replyFeedback && (
              <div
                className={`rounded-lg border px-3 py-2.5 text-xs ${
                  replyFeedback.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : replyFeedback.type === "error"
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                    : "bg-[#007fd4]/10 border-[#007fd4]/30 text-sky-200"
                }`}
              >
                {replyFeedback.text}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
              <PrimaryButton onClick={sendReplyEmail} disabled={sendingReply}>
                <Send className="w-3.5 h-3.5" /> {sendingReply ? "Sending..." : "Send Email Reply"}
              </PrimaryButton>
              <SecondaryButton onClick={saveMessageToLeadNotes}>
                <FileText className="w-3.5 h-3.5" /> Save Note
              </SecondaryButton>
              {composerLead.whatsapp && (
                <a
                  href={waHref(composerLead.whatsapp, composerBody)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              )}
              <SecondaryButton
                onClick={() => {
                  navigator.clipboard?.writeText(composerBody).catch(() => {});
                  pushToast("Copied for DM", "info");
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </SecondaryButton>
            </div>

            {/* Reply History */}
            <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
              <div className="text-xs font-semibold text-zinc-200">
                Reply History ({composerLead.replies?.length ?? 0})
              </div>
              {!composerLead.replies || composerLead.replies.length === 0 ? (
                <div className="text-[11px] text-zinc-500">
                  No email replies recorded for this lead yet.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {composerLead.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-lg bg-white/[0.025] border border-white/[0.07] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium text-white truncate">{rep.subject}</span>
                        <span
                          className={`font-mono shrink-0 ${
                            rep.status === "Sent" ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500">
                        To: {rep.toEmail} · {formatShortDate(rep.sentAt)}
                      </div>
                      <p className="text-xs text-zinc-300 whitespace-pre-wrap leading-relaxed">
                        {rep.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
