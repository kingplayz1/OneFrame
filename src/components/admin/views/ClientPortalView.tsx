"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingBag,
  FolderKanban,
  Upload,
  MessageSquareWarning,
  CheckCircle2,
  Download,
  Receipt,
  CreditCard,
  MessageSquare,
  User,
  ExternalLink,
  Send,
  ArrowLeft,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { calcInvoiceTotals, formatINR, formatShortDate, makeId } from "@/lib/admin/format";
import {
  StatCard,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  Field,
  Input,
  Select,
  Textarea,
  ProgressBar,
} from "../ui";

type PortalTab =
  | "dashboard"
  | "orders"
  | "projects"
  | "upload"
  | "feedback"
  | "approvals"
  | "downloads"
  | "invoices"
  | "payments"
  | "messages"
  | "profile";

const PORTAL_NAV: { id: PortalTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "orders", label: "My Orders", Icon: ShoppingBag },
  { id: "projects", label: "My Projects", Icon: FolderKanban },
  { id: "upload", label: "Upload Files", Icon: Upload },
  { id: "feedback", label: "Feedback", Icon: MessageSquareWarning },
  { id: "approvals", label: "Approvals", Icon: CheckCircle2 },
  { id: "downloads", label: "Downloads", Icon: Download },
  { id: "invoices", label: "Invoices", Icon: Receipt },
  { id: "payments", label: "Payments", Icon: CreditCard },
  { id: "messages", label: "Messages", Icon: MessageSquare },
  { id: "profile", label: "Profile", Icon: User },
];

export function ClientPortalView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [tab, setTab] = useState<PortalTab>("dashboard");
  const [uploadForm, setUploadForm] = useState({ name: "", projectId: "", url: "", sizeMB: 200 });
  const [fbForm, setFbForm] = useState({ projectId: "", timestamp: "00:35", comment: "" });
  const [msgDraft, setMsgDraft] = useState("");

  const client =
    state.clients.find((c) => c.id === state.activePortalClientId) ?? state.clients[0];

  const myProjects = useMemo(
    () => (client ? state.projects.filter((p) => p.clientId === client.id) : []),
    [state.projects, client]
  );
  const myOrders = useMemo(
    () => (client ? state.orders.filter((o) => o.clientId === client.id) : []),
    [state.orders, client]
  );
  const myInvoices = useMemo(
    () => (client ? state.invoices.filter((i) => i.clientId === client.id) : []),
    [state.invoices, client]
  );
  const myPayments = useMemo(
    () => (client ? state.payments.filter((p) => p.clientId === client.id) : []),
    [state.payments, client]
  );
  const myRevisions = useMemo(
    () => state.revisions.filter((r) => myProjects.some((p) => p.id === r.projectId)),
    [state.revisions, myProjects]
  );
  const myDownloads = useMemo(
    () =>
      state.assets.filter(
        (a) =>
          (a.access === "Client Shared" || a.access === "Public") &&
          myProjects.some((p) => p.id === a.projectId)
      ),
    [state.assets, myProjects]
  );
  const myThreads = useMemo(
    () => (client ? state.threads.filter((t) => t.clientId === client.id) : []),
    [state.threads, client]
  );

  const dueBalance = myInvoices
    .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
    .reduce((s, i) => s + calcInvoiceTotals(i).remaining, 0);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.name.trim()) return;
    const pid = uploadForm.projectId || myProjects[0]?.id || "";
    updateState(
      (prev) => ({
        ...prev,
        assets: [
          {
            id: makeId("ast"),
            name: uploadForm.name.trim(),
            category: "Client Footage",
            projectId: pid,
            sizeMB: Number(uploadForm.sizeMB) || 100,
            format: "MP4",
            version: 1,
            url: uploadForm.url,
            uploadedBy: client?.name ?? "Client",
            uploadedAt: new Date().toISOString().slice(0, 10),
            access: "Client Shared",
          },
          ...prev.assets,
        ],
      }),
      { actor: client?.name ?? "Client", action: "Uploaded footage via portal", entity: uploadForm.name.trim(), category: "Project" }
    );
    pushToast("File shared with OneFrame editors", "success");
    setUploadForm({ name: "", projectId: "", url: "", sizeMB: 200 });
  };

  const handleFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbForm.comment.trim()) return;
    const pid = fbForm.projectId || myProjects[0]?.id || "";
    const revNum = state.revisions.filter((r) => r.projectId === pid).length + 1;
    updateState(
      (prev) => ({
        ...prev,
        revisions: [
          {
            id: makeId("rev"),
            projectId: pid,
            revisionNumber: revNum,
            timestamp: fbForm.timestamp || "00:00",
            clientComment: fbForm.comment.trim(),
            editorResponse: "",
            attachmentLabel: "",
            status: "Open",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.revisions,
        ],
        notifications: [
          {
            id: makeId("ntf"),
            title: `New revision from ${client?.name ?? "Client"}`,
            detail: `@${fbForm.timestamp} · ${fbForm.comment.trim()}`,
            category: "Revision",
            timestamp: new Date().toISOString().slice(0, 10),
            read: false,
            href: "/admin/revisions",
          },
          ...prev.notifications,
        ],
      }),
      { actor: client?.name ?? "Client", action: "Submitted revision", entity: `@${fbForm.timestamp}`, category: "Project" }
    );
    pushToast("Feedback sent to your editor", "success");
    setFbForm({ ...fbForm, comment: "" });
  };

  const handleSendMessage = () => {
    if (!client || !msgDraft.trim()) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const existing = myThreads[0];
    updateState((prev) => {
      if (existing) {
        return {
          ...prev,
          threads: prev.threads.map((t) =>
            t.id === existing.id
              ? {
                  ...t,
                  unread: true,
                  updatedAt: `${now.toISOString().slice(0, 10)} ${hhmm}`,
                  messages: [
                    ...t.messages,
                    { id: makeId("msg"), sender: "client", senderName: client.name, text: msgDraft.trim(), time: hhmm },
                  ],
                }
              : t
          ),
        };
      }
      return {
        ...prev,
        threads: [
          {
            id: makeId("thr"),
            clientId: client.id,
            subject: "Client Portal Inquiry",
            channel: "Portal",
            unread: true,
            updatedAt: `${now.toISOString().slice(0, 10)} ${hhmm}`,
            messages: [{ id: makeId("msg"), sender: "client", senderName: client.name, text: msgDraft.trim(), time: hhmm }],
          },
          ...prev.threads,
        ],
      };
    });
    setMsgDraft("");
    pushToast("Message sent", "success");
  };

  if (!client) {
    const portalCapabilities = [
      {
        title: "Live Order & Project Tracking",
        detail: "Clients check real-time edit progress, milestones, and deadlines without asking for status updates.",
        Icon: FolderKanban,
      },
      {
        title: "Raw Footage Uploads",
        detail: "Centralizes Google Drive and source links directly inside the matching project record.",
        Icon: Upload,
      },
      {
        title: "Timestamped Revision Notes",
        detail: "Replaces scattered WhatsApp or Discord chats with exact timecode feedback synced straight to Admin Revisions.",
        Icon: MessageSquareWarning,
      },
      {
        title: "One-Click Approvals & Downloads",
        detail: "Clients formally approve cuts and download final watermark-free master deliveries in one place.",
        Icon: CheckCircle2,
      },
      {
        title: "Invoices & Payment Clarity",
        detail: "Shows advance paid, remaining balance, invoice status, and recorded payment history transparently.",
        Icon: Receipt,
      },
      {
        title: "Direct Studio Messaging",
        detail: "Keeps every client conversation attached to their account inside OneFrame.",
        Icon: MessageSquare,
      },
    ];

    return (
      <div className="font-sans min-h-screen bg-[#080A0F] text-zinc-100 flex items-center justify-center p-6">
        <div className="w-full max-w-3xl space-y-6">
          <div className="admin-panel rounded-2xl p-8 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#007fd4] text-white text-xs font-bold flex items-center justify-center">
                  OF
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-white">OneFrame Client Portal</h1>
                  <p className="text-xs text-zinc-400">
                    Self-serve delivery workspace synced with your Admin OS
                  </p>
                </div>
              </div>
              <Link
                href="/"
                className="text-xs text-zinc-400 hover:text-white transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Website
              </Link>
            </div>

            <p className="text-sm text-zinc-300 leading-relaxed">
              No client accounts are stored yet. Once real clients are added in your Admin panel, each client gets a dedicated workspace here so production never relies on messy chat threads.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {portalCapabilities.map(({ title, detail, Icon }) => (
                <div
                  key={title}
                  className="rounded-xl bg-white/[0.025] border border-white/[0.06] p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Icon className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    {title}
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.06]">
              <Link
                href="/admin/clients"
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-[#007fd4] hover:bg-[#006bb5] text-white text-xs font-medium transition-colors"
              >
                Add First Client in Admin
              </Link>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] text-white text-xs font-medium transition-colors"
              >
                Open Admin Dashboard
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg text-zinc-300 hover:text-white text-xs font-medium transition-colors"
              >
                Client Inquiry Form
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="font-sans min-h-screen bg-[#080A0F] text-zinc-100 flex flex-col lg:flex-row">
      {/* Portal Sidebar */}
      <aside className="lg:w-64 bg-[#0B0E14] border-b lg:border-b-0 lg:border-r border-white/[0.07] p-4 flex flex-col gap-5 shrink-0">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#007fd4] text-white text-xs font-bold flex items-center justify-center">
              OF
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Client Portal</div>
              <div className="text-[11px] text-zinc-500">OneFrame Studios</div>
            </div>
          </Link>
        </div>

        <Field label="Preview Account">
          <Select
            value={client.id}
            onChange={(e) =>
              updateState((prev) => ({ ...prev, activePortalClientId: e.target.value }))
            }
          >
            {state.clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {PORTAL_NAV.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#007fd4]/15 text-white border border-[#007fd4]/30"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#38bdf8]" : "text-zinc-500"}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex flex-col gap-1 pt-4 mt-auto border-t border-white/[0.06]">
          <Link href="/admin" className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/[0.04]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Admin
          </Link>
          <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/[0.04]">
            <ExternalLink className="w-3.5 h-3.5" /> Public Website
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="border-b border-white/[0.06] pb-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white">Welcome, {client.name}</h1>
            <p className="text-xs text-zinc-400 mt-1">{client.code} · {client.company}</p>
          </div>
          <StatusLabel status={client.status} />
        </div>

        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <StatCard label="Active Projects" value={myProjects.length} accent="blue" />
              <StatCard label="Open Orders" value={myOrders.length} />
              <StatCard label="Downloads Ready" value={myDownloads.length} accent="emerald" />
              <StatCard label="Balance Due" value={formatINR(dueBalance)} accent={dueBalance > 0 ? "amber" : "emerald"} />
            </div>

            <SectionPanel title="Active Deliverables" noPadding>
              <div className="divide-y divide-white/[0.05]">
                {myProjects.map((p) => (
                  <div key={p.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-white">{p.name}</div>
                      <div className="text-[11px] font-mono text-zinc-500">{p.code} · Due {formatShortDate(p.deadline)}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusLabel status={p.status} />
                      <ProgressBar value={p.progress} />
                    </div>
                  </div>
                ))}
              </div>
            </SectionPanel>
          </div>
        )}

        {tab === "orders" && (
          <SectionPanel title="My Orders" noPadding>
            <div className="divide-y divide-white/[0.05]">
              {myOrders.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">No orders yet.</div>
              ) : (
                myOrders.map((o) => (
                  <div key={o.id} className="p-5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-white">{o.packageName}</div>
                      <div className="text-[11px] font-mono text-zinc-500">{o.code} · Due {formatShortDate(o.expectedDelivery)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-white">{formatINR(o.budget)}</div>
                      <StatusLabel status={o.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </SectionPanel>
        )}

        {tab === "projects" && (
          <div className="space-y-4">
            {myProjects.map((p) => (
              <SectionPanel key={p.id} title={p.name} description={`${p.code} · ${p.service}`}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusLabel status={p.status} />
                    <span className="font-mono text-zinc-400">Due {formatShortDate(p.deadline)}</span>
                  </div>
                  <ProgressBar value={p.progress} />
                  <p className="text-zinc-400">{p.notes || "In active post-production."}</p>
                </div>
              </SectionPanel>
            ))}
          </div>
        )}

        {tab === "upload" && (
          <SectionPanel title="Upload Footage Link" description="Share Google Drive or Dropbox links with your editor.">
            <form onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="File Name" required>
                <Input value={uploadForm.name} onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })} placeholder="BGMI_Raw_Clip_03.mp4" />
              </Field>
              <Field label="Project">
                <Select value={uploadForm.projectId} onChange={(e) => setUploadForm({ ...uploadForm, projectId: e.target.value })}>
                  {myProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Download URL">
                <Input value={uploadForm.url} onChange={(e) => setUploadForm({ ...uploadForm, url: e.target.value })} placeholder="https://drive.google.com/..." />
              </Field>
              <Field label="Estimated Size (MB)">
                <Input type="number" value={uploadForm.sizeMB} onChange={(e) => setUploadForm({ ...uploadForm, sizeMB: Number(e.target.value) })} />
              </Field>
              <div className="sm:col-span-2">
                <PrimaryButton type="submit">Share with OneFrame Team</PrimaryButton>
              </div>
            </form>
          </SectionPanel>
        )}

        {tab === "feedback" && (
          <div className="space-y-5">
            <SectionPanel title="Submit Timestamped Feedback" description="Syncs instantly into Admin → Revisions & Feedback.">
              <form onSubmit={handleFeedback} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Project">
                    <Select value={fbForm.projectId} onChange={(e) => setFbForm({ ...fbForm, projectId: e.target.value })}>
                      {myProjects.map((p) => (
                        <option key={p.id} value={p.id}>{p.code} · {p.name}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Timestamp (mm:ss)">
                    <Input value={fbForm.timestamp} onChange={(e) => setFbForm({ ...fbForm, timestamp: e.target.value })} placeholder="00:35" />
                  </Field>
                </div>
                <Field label="Requested Change" required>
                  <Textarea value={fbForm.comment} onChange={(e) => setFbForm({ ...fbForm, comment: e.target.value })} placeholder="e.g. Make the caption bounce faster and tighten the intro cut." />
                </Field>
                <PrimaryButton type="submit">Submit Feedback</PrimaryButton>
              </form>
            </SectionPanel>

            <SectionPanel title="Submitted Revisions" noPadding>
              <div className="divide-y divide-white/[0.05]">
                {myRevisions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-500">No feedback submitted yet.</div>
                ) : (
                  myRevisions.map((r) => (
                    <div key={r.id} className="p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[#38bdf8]">@{r.timestamp} · Rev #{r.revisionNumber}</span>
                        <StatusLabel status={r.status} />
                      </div>
                      <p className="text-zinc-200">{r.clientComment}</p>
                      {r.editorResponse && (
                        <p className="text-emerald-400">Editor: {r.editorResponse}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </SectionPanel>
          </div>
        )}

        {tab === "approvals" && (
          <SectionPanel title="Project Approvals" noPadding>
            <div className="divide-y divide-white/[0.05]">
              {myProjects.map((p) => (
                <div key={p.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-medium text-white">{p.name}</div>
                    <div className="text-[11px] font-mono text-zinc-500">{p.code} · {p.status}</div>
                  </div>
                  {p.clientApproved ? (
                    <StatusLabel status="Approved" />
                  ) : (
                    <PrimaryButton
                      onClick={() => {
                        updateState(
                          (prev) => ({
                            ...prev,
                            projects: prev.projects.map((x) =>
                              x.id === p.id ? { ...x, clientApproved: true, status: "Approved" } : x
                            ),
                          }),
                          { actor: client.name, action: "Approved deliverable", entity: p.code, category: "Project" }
                        );
                        pushToast(`Approved ${p.code}`, "success");
                      }}
                    >
                      Approve Final Delivery
                    </PrimaryButton>
                  )}
                </div>
              ))}
            </div>
          </SectionPanel>
        )}

        {tab === "downloads" && (
          <SectionPanel title="Ready to Download" noPadding>
            <div className="divide-y divide-white/[0.05]">
              {myDownloads.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">No shared deliveries yet.</div>
              ) : (
                myDownloads.map((a) => (
                  <div key={a.id} className="p-5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-medium text-white">{a.name}</div>
                      <div className="text-[11px] text-zinc-500">{a.category} · v{a.version} · {a.sizeMB} MB</div>
                    </div>
                    {a.url ? (
                      <a href={a.url} target="_blank" rel="noreferrer" className="text-[#38bdf8] hover:underline">
                        Open Link
                      </a>
                    ) : (
                      <SecondaryButton className="h-7 px-2.5 text-[11px]" onClick={() => pushToast("Download link requested from editor", "info")}>
                        Request Link
                      </SecondaryButton>
                    )}
                  </div>
                ))
              )}
            </div>
          </SectionPanel>
        )}

        {tab === "invoices" && (
          <SectionPanel title="Invoices" noPadding>
            <div className="divide-y divide-white/[0.05]">
              {myInvoices.map((inv) => {
                const t = calcInvoiceTotals(inv);
                return (
                  <div key={inv.id} className="p-5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-mono font-medium text-white">{inv.number}</div>
                      <div className="text-[11px] text-zinc-500">Due {formatShortDate(inv.dueDate)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-white">{formatINR(t.total)}</div>
                      <StatusLabel status={inv.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionPanel>
        )}

        {tab === "payments" && (
          <SectionPanel title="Payment History" noPadding>
            <div className="divide-y divide-white/[0.05]">
              {myPayments.map((p) => (
                <div key={p.id} className="p-5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-medium text-white">{p.type} · {p.method}</div>
                    <div className="text-[11px] font-mono text-zinc-500">{p.reference} · {formatShortDate(p.date)}</div>
                  </div>
                  <span className="font-mono text-emerald-400">{formatINR(p.amount)}</span>
                </div>
              ))}
            </div>
          </SectionPanel>
        )}

        {tab === "messages" && (
          <SectionPanel title="Direct Studio Messages" noPadding>
            <div className="flex flex-col h-[420px]">
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {(myThreads[0]?.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col max-w-[80%] ${m.sender === "client" ? "ml-auto items-end" : "items-start"}`}
                  >
                    <div className="text-[10px] text-zinc-500 mb-1">{m.senderName} · {m.time}</div>
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                        m.sender === "client"
                          ? "bg-[#007fd4]/20 border-[#007fd4]/35 text-white"
                          : "bg-white/[0.04] border-white/[0.08] text-zinc-200"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t border-white/[0.06] flex gap-2">
                <Input
                  value={msgDraft}
                  onChange={(e) => setMsgDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  placeholder="Message the OneFrame team..."
                />
                <PrimaryButton onClick={handleSendMessage}>
                  <Send className="w-3.5 h-3.5" /> Send
                </PrimaryButton>
              </div>
            </div>
          </SectionPanel>
        )}

        {tab === "profile" && (
          <SectionPanel title="Account Details">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <Field label="Name"><Input value={client.name} readOnly /></Field>
              <Field label="Company / Channel"><Input value={client.company} readOnly /></Field>
              <Field label="Email"><Input value={client.email} readOnly /></Field>
              <Field label="Phone / WhatsApp"><Input value={client.phone} readOnly /></Field>
              <Field label="Instagram"><Input value={client.instagram} readOnly /></Field>
              <Field label="YouTube"><Input value={client.youtube} readOnly /></Field>
            </div>
          </SectionPanel>
        )}
      </main>
    </div>
  );
}
