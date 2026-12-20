"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  IndianRupee,
  TrendingUp,
  FolderKanban,
  ShoppingBag,
  Clock,
  UserPlus,
  Wallet,
  Plus,
  ArrowUpRight,
  AlertTriangle,
  Receipt,
  Clapperboard,
  Briefcase,
  LayoutTemplate,
  MessageSquareWarning,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import {
  formatINR,
  formatShortDate,
  calcInvoiceTotals,
  makeId,
} from "@/lib/admin/format";
import {
  PageHeader,
  StatCard,
  SectionPanel,
  StatusLabel,
  PrimaryButton,
  SecondaryButton,
  Modal,
  Field,
  Input,
  Select,
  Textarea,
  ProgressBar,
} from "../ui";
import { RevenueAreaChart } from "../Charts";
import { ClientCategory, PriorityLevel } from "@/lib/admin/types";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function DashboardView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [projModal, setProjModal] = useState(false);
  const [clientModal, setClientModal] = useState(false);

  const [newProj, setNewProj] = useState({
    name: "",
    clientId: state.clients[0]?.id ?? "",
    service: state.services[0]?.name ?? "",
    editorId: state.team[0]?.id ?? "",
    deadline: new Date().toISOString().slice(0, 10),
    totalPrice: "",
    advance: "",
    priority: "High" as PriorityLevel,
  });

  const [newClient, setNewClient] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    category: "YouTuber" as ClientCategory,
    notes: "",
  });

  const metrics = useMemo(() => {
    const collected = state.payments
      .filter((p) => p.type !== "Refund")
      .reduce((s, p) => s + p.amount, 0);
    const refunded = state.payments
      .filter((p) => p.type === "Refund")
      .reduce((s, p) => s + p.amount, 0);
    const netCollected = collected - refunded;
    const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = netCollected - totalExpenses;

    const now = new Date();
    const nowMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    const prevMonthLabel = prevDate.toLocaleString("en-US", { month: "short" });
    const monthlyRev = state.payments
      .filter((p) => p.type !== "Refund" && p.date.startsWith(nowMonth))
      .reduce((s, p) => s + p.amount, 0);
    const prevMonthRev = state.payments
      .filter((p) => p.type !== "Refund" && p.date.startsWith(prevMonth))
      .reduce((s, p) => s + p.amount, 0);
    const deltaPct =
      prevMonthRev > 0
        ? Math.round(((monthlyRev - prevMonthRev) / prevMonthRev) * 100)
        : 0;

    const pendingPayments = state.invoices
      .filter((i) => i.status !== "Paid" && i.status !== "Cancelled")
      .reduce((s, inv) => s + calcInvoiceTotals(inv).remaining, 0);

    const activeProjects = state.projects.filter(
      (p) => !["Completed", "Delivered", "Cancelled"].includes(p.status)
    ).length;
    const completedProjects = state.projects.filter((p) =>
      ["Completed", "Delivered"].includes(p.status)
    ).length;
    const pendingOrders = state.orders.filter((o) =>
      ["Pending", "Confirmed"].includes(o.status)
    ).length;
    const newLeads = state.leads.filter((l) => l.status === "New").length;

    const avgOnTime =
      state.team.length > 0
        ? Math.round(
            state.team.reduce((s, t) => s + t.onTimeRate, 0) / state.team.length
          )
        : 0;

    return {
      totalRevenue: netCollected,
      monthlyRev,
      prevMonthRev,
      prevMonthLabel,
      deltaPct,
      pendingPayments,
      activeProjects,
      completedProjects,
      pendingOrders,
      newLeads,
      avgOnTime,
      netProfit,
      totalClients: state.clients.length,
    };
  }, [state]);

  const chartData = useMemo(() => {
    const netPaymentAmount = (p: (typeof state.payments)[number]) =>
      p.type === "Refund" ? -p.amount : p.amount;
    const now = new Date();

    if (range === "daily") {
      const points: { label: string; revenue: number; profit: number }[] = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const revenue = state.payments
          .filter((p) => p.date.startsWith(key))
          .reduce((s, p) => s + netPaymentAmount(p), 0);
        const expense = state.expenses
          .filter((e) => e.date.startsWith(key))
          .reduce((s, e) => s + e.amount, 0);
        points.push({
          label: d.toLocaleString("en-US", { weekday: "short" }),
          revenue,
          profit: revenue - expense,
        });
      }
      return points;
    }

    if (range === "weekly") {
      const points: { label: string; revenue: number; profit: number }[] = [];
      for (let w = 5; w >= 0; w -= 1) {
        const end = new Date(now);
        end.setDate(now.getDate() - w * 7);
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        const startKey = start.toISOString().slice(0, 10);
        const endKey = end.toISOString().slice(0, 10);
        const revenue = state.payments
          .filter((p) => p.date >= startKey && p.date <= endKey)
          .reduce((s, p) => s + netPaymentAmount(p), 0);
        const expense = state.expenses
          .filter((e) => e.date >= startKey && e.date <= endKey)
          .reduce((s, e) => s + e.amount, 0);
        points.push({
          label: `${start.toLocaleString("en-US", { month: "short", day: "numeric" })}`,
          revenue,
          profit: revenue - expense,
        });
      }
      return points;
    }

    const points: { label: string; revenue: number; profit: number }[] = [];
    for (let m = 5; m >= 0; m -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const revenue = state.payments
        .filter((p) => p.date.startsWith(key))
        .reduce((s, p) => s + netPaymentAmount(p), 0);
      const expense = state.expenses
        .filter((e) => e.date.startsWith(key))
        .reduce((s, e) => s + e.amount, 0);
      points.push({
        label: d.toLocaleString("en-US", { month: "short" }),
        revenue,
        profit: revenue - expense,
      });
    }
    return points;
  }, [range, state.payments, state.expenses]);

  const hasChartData = chartData.some((d) => d.revenue !== 0 || d.profit !== 0);

  const periodTotals = useMemo(() => {
    const revenue = chartData.reduce((s, d) => s + d.revenue, 0);
    const profit = chartData.reduce((s, d) => s + d.profit, 0);
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    return { revenue, profit, margin };
  }, [chartData]);

  const upcomingDeadlines = useMemo(
    () =>
      state.projects
        .filter((p) => !["Completed", "Delivered", "Cancelled"].includes(p.status))
        .slice()
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5),
    [state.projects]
  );

  const pendingApprovals = useMemo(() => {
    const revOpen = state.revisions.filter(
      (r) => r.status === "Open" || r.status === "In Progress"
    );
    const reviewProjects = state.projects.filter(
      (p) => p.status === "Client Review" || p.status === "Internal Review"
    );
    const pendingOrders = state.orders.filter((o) => o.status === "Pending");
    return {
      revOpen,
      reviewProjects,
      pendingOrders,
      total: revOpen.length + reviewProjects.length + pendingOrders.length,
    };
  }, [state.revisions, state.projects, state.orders]);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProj.name.trim()) return;
    const nextNum = state.projects.length + 1;
    const code = `OF-2026-${String(nextNum).padStart(3, "0")}`;
    updateState(
      (prev) => ({
        ...prev,
        projects: [
          {
            id: makeId("prj"),
            code,
            name: newProj.name.trim(),
            clientId: newProj.clientId || prev.clients[0]?.id || "",
            service: newProj.service,
            editorId: newProj.editorId || prev.team[0]?.id || "",
            status: "New Project",
            startDate: new Date().toISOString().slice(0, 10),
            deadline: newProj.deadline,
            totalPrice: Number(newProj.totalPrice) || 0,
            advance: Number(newProj.advance) || 0,
            priority: newProj.priority,
            progress: 10,
            revisionCount: 0,
            maxRevisions: 2,
            sourceUrl: "",
            outputUrl: "",
            notes: "",
            clientApproved: false,
            milestones: [
              {
                id: makeId("ms"),
                label: "Brief received",
                date: new Date().toISOString().slice(0, 10),
                done: true,
              },
              {
                id: makeId("ms"),
                label: "First cut delivery",
                date: newProj.deadline,
                done: false,
              },
              {
                id: makeId("ms"),
                label: "Final approval",
                date: newProj.deadline,
                done: false,
              },
            ],
          },
          ...prev.projects,
        ],
      }),
      {
        actor: state.settings.ownerName,
        action: "Created project",
        entity: `${code} · ${newProj.name.trim()}`,
        category: "Project",
      }
    );
    pushToast(`Created ${code}`, "success");
    setProjModal(false);
    setNewProj({ ...newProj, name: "" });
  };

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.name.trim()) return;
    const code = `CL-${String(state.clients.length + 101)}`;
    updateState(
      (prev) => ({
        ...prev,
        clients: [
          {
            id: makeId("cli"),
            code,
            name: newClient.name.trim(),
            company: newClient.company.trim() || "Independent",
            email: newClient.email.trim(),
            phone: newClient.phone.trim(),
            instagram: "",
            youtube: "",
            category: newClient.category,
            status: "Active",
            joinedAt: new Date().toISOString().slice(0, 10),
            notes: newClient.notes.trim(),
            avatarInitials: initials(newClient.name) || "CL",
            conversations: [],
          },
          ...prev.clients,
        ],
      }),
      {
        actor: state.settings.ownerName,
        action: "Added client",
        entity: `${code} · ${newClient.name.trim()}`,
        category: "CRM",
      }
    );
    pushToast(`Added client ${newClient.name.trim()}`, "success");
    setClientModal(false);
    setNewClient({
      name: "",
      company: "",
      email: "",
      phone: "",
      category: "YouTuber",
      notes: "",
    });
  };

  const clientNameById = (id: string) =>
    state.clients.find((c) => c.id === id)?.name ?? "Client";
  const editorNameById = (id: string) =>
    state.team.find((t) => t.id === id)?.name ?? "Unassigned";

  const shortcuts = [
    { label: "Leads & CRM", href: "/admin/leads", icon: UserPlus },
    { label: "Invoices", href: "/admin/finance", icon: Receipt },
    { label: "Services", href: "/admin/services", icon: Briefcase },
    { label: "Portfolio", href: "/admin/portfolio", icon: Clapperboard },
    { label: "Revisions", href: "/admin/revisions", icon: MessageSquareWarning },
    { label: "Site Builder", href: "/admin/builder", icon: LayoutTemplate },
    { label: "AI Assistant", href: "/admin/ai", icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agency Command Center"
        title={`Welcome back, ${state.settings.ownerName}`}
        description={`${metrics.activeProjects} active projects · ${metrics.pendingOrders} pending orders · ${formatINR(metrics.pendingPayments, state.settings.currency)} awaiting collection.`}
        actions={
          <>
            <SecondaryButton onClick={() => setClientModal(true)}>
              <UserPlus className="w-3.5 h-3.5" /> Add Client
            </SecondaryButton>
            <PrimaryButton onClick={() => setProjModal(true)}>
              <Plus className="w-3.5 h-3.5" /> New Project
            </PrimaryButton>
          </>
        }
      />

      {/* Primary Financial KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={formatINR(metrics.totalRevenue, state.settings.currency)}
          meta="All-time net collected"
          accent="blue"
          icon={<IndianRupee className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatINR(metrics.monthlyRev, state.settings.currency)}
          meta="Current month collected"
          delta={
            metrics.prevMonthRev > 0
              ? {
                  text: `${metrics.deltaPct >= 0 ? "+" : ""}${metrics.deltaPct}% vs ${metrics.prevMonthLabel}`,
                  tone: metrics.deltaPct >= 0 ? "positive" : "negative",
                }
              : undefined
          }
          accent="emerald"
          icon={<TrendingUp className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Pending Payments"
          value={formatINR(metrics.pendingPayments, state.settings.currency)}
          meta="Open invoice balance"
          accent="rose"
          icon={<Clock className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Net Profit"
          value={formatINR(metrics.netProfit, state.settings.currency)}
          meta="Revenue minus studio expenses"
          accent={metrics.netProfit >= 0 ? "emerald" : "rose"}
          icon={<Wallet className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Operational Metrics Strip (Single elevated hairline grid) */}
      <div className="admin-panel rounded-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 divide-x divide-white/[0.06] overflow-hidden">
        {[
          { label: "Total Clients", value: metrics.totalClients, sub: `${state.clients.filter((c) => c.status === "VIP").length} VIP`, href: "/admin/clients" },
          { label: "Active Projects", value: metrics.activeProjects, sub: `${upcomingDeadlines.length} due soon`, href: "/admin/projects" },
          { label: "Pending Orders", value: metrics.pendingOrders, sub: "Needs review", href: "/admin/orders" },
          { label: "Completed", value: metrics.completedProjects, sub: "Delivered", href: "/admin/projects" },
          { label: "New Leads", value: metrics.newLeads, sub: `${state.leads.length} total`, href: "/admin/leads" },
          { label: "On-Time Rate", value: `${metrics.avgOnTime}%`, sub: `${state.team.length} editors`, href: "/admin/workload" },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="px-4 py-3.5 hover:bg-white/[0.03] transition-colors flex flex-col gap-1 min-w-0 group"
          >
            <span className="text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200 truncate">
              {item.label}
            </span>
            <span className="text-lg font-semibold font-mono tabular-nums text-white leading-tight">
              {item.value}
            </span>
            <span className="text-[11px] text-zinc-500 truncate">{item.sub}</span>
          </Link>
        ))}
      </div>

      {/* Quick Module Shortcuts */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {shortcuts.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              prefetch={false}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.075] hover:border-white/[0.14] text-xs font-medium text-zinc-300 hover:text-white whitespace-nowrap shrink-0 transition-all"
            >
              <Icon className="w-3.5 h-3.5 text-zinc-400" />
              {s.label}
            </Link>
          );
        })}
      </div>

      {/* Charts + Approvals */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <SectionPanel
          className="xl:col-span-2"
          title="Revenue Analytics"
          description="Revenue compared against net profit across selected window"
          actions={
            <div className="flex items-center rounded-lg bg-[#070A10] border border-white/[0.08] p-0.5">
              {(["daily", "weekly", "monthly"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    range === r
                      ? "bg-[#007fd4] text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          }
        >
          <div className="grid grid-cols-3 gap-4 pb-4 mb-2 border-b border-white/[0.06]">
            <div>
              <div className="text-[11px] text-zinc-500">Period revenue</div>
              <div className="text-sm sm:text-base font-semibold font-mono tabular-nums text-white mt-0.5">
                {formatINR(periodTotals.revenue, state.settings.currency)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500">Period profit</div>
              <div className="text-sm sm:text-base font-semibold font-mono tabular-nums text-emerald-400 mt-0.5">
                {formatINR(periodTotals.profit, state.settings.currency)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500">Profit margin</div>
              <div className="text-sm sm:text-base font-semibold font-mono tabular-nums text-[#38bdf8] mt-0.5">
                {periodTotals.margin}%
              </div>
            </div>
          </div>
          {hasChartData ? (
            <RevenueAreaChart data={chartData} height={240} />
          ) : (
            <div className="h-[240px] flex flex-col items-center justify-center text-center px-4">
              <IndianRupee className="w-6 h-6 text-zinc-600 mb-2" />
              <div className="text-xs font-medium text-white">No financial entries in this period</div>
              <p className="text-[11px] text-zinc-500 mt-1 max-w-xs">
                Recorded payments and studio expenses from your database will automatically plot here.
              </p>
            </div>
          )}
        </SectionPanel>

        <SectionPanel
          title="Pending Approvals"
          description={
            pendingApprovals.total > 0
              ? `${pendingApprovals.total} items waiting for studio review`
              : "Queue is completely clear"
          }
          noPadding
        >
          {pendingApprovals.total === 0 ? (
            <div className="py-12 px-5 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
              <div className="text-xs font-medium text-white">All caught up</div>
              <p className="text-[11px] text-zinc-500">
                No pending orders, reviews, or open revision notes.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.055]">
              {pendingApprovals.pendingOrders.slice(0, 2).map((o) => (
                <Link
                  key={o.id}
                  href="/admin/orders"
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <ShoppingBag className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {o.code} · {o.packageName}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 truncate font-mono tabular-nums">
                        {clientNameById(o.clientId)} · {formatINR(o.budget)}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-amber-400 shrink-0 transition-colors" />
                </Link>
              ))}
              {pendingApprovals.reviewProjects.slice(0, 2).map((p) => (
                <Link
                  key={p.id}
                  href="/admin/projects"
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#007fd4]/12 border border-[#007fd4]/25 text-[#38bdf8] flex items-center justify-center shrink-0 mt-0.5">
                      <FolderKanban className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {p.code} · {p.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                        {p.status} · {clientNameById(p.clientId)}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#38bdf8] shrink-0 transition-colors" />
                </Link>
              ))}
              {pendingApprovals.revOpen.slice(0, 2).map((r) => (
                <Link
                  key={r.id}
                  href="/admin/revisions"
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        Revision #{r.revisionNumber} at {r.timestamp}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                        {r.clientComment}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-rose-400 shrink-0 transition-colors" />
                </Link>
              ))}
            </div>
          )}
        </SectionPanel>
      </div>

      {/* Upcoming Deadlines + Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <SectionPanel
          className="xl:col-span-2"
          title="Upcoming Deadlines"
          description="Active projects sorted by delivery date"
          actions={
            <Link
              href="/admin/projects"
              className="text-xs font-medium text-[#38bdf8] hover:text-white transition-colors whitespace-nowrap"
            >
              View all →
            </Link>
          }
          noPadding
        >
          {upcomingDeadlines.length === 0 ? (
            <div className="py-12 px-5 text-center space-y-1.5">
              <FolderKanban className="w-5 h-5 text-zinc-600 mx-auto" />
              <div className="text-xs font-medium text-white">No active deadlines</div>
              <p className="text-[11px] text-zinc-500">
                Create a project to track delivery dates, assigned editors, and progress.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.015] text-[11px] text-zinc-500 font-medium">
                    <th className="py-2.5 px-5 whitespace-nowrap">Project</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Editor</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Deadline</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-5 whitespace-nowrap">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-xs">
                  {upcomingDeadlines.map((p) => {
                    const edName = editorNameById(p.editorId);
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3 px-5">
                          <Link
                            href="/admin/projects"
                            className="font-medium text-white hover:text-[#38bdf8] transition-colors block"
                          >
                            {p.name}
                          </Link>
                          <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                            {p.code} · {clientNameById(p.clientId)}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-zinc-300">
                            <span className="w-6 h-6 rounded-md bg-white/[0.06] border border-white/[0.09] text-[10px] font-semibold text-zinc-200 flex items-center justify-center shrink-0">
                              {initials(edName)}
                            </span>
                            <span>{edName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-zinc-300 font-mono tabular-nums whitespace-nowrap">
                          {p.deadline ? formatShortDate(p.deadline) : "—"}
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
          )}
        </SectionPanel>

        <SectionPanel
          title="Recent Activity"
          actions={
            <Link
              href="/admin/activity"
              className="text-xs font-medium text-[#38bdf8] hover:text-white transition-colors whitespace-nowrap"
            >
              Full log →
            </Link>
          }
          noPadding
        >
          {state.activity.length === 0 ? (
            <div className="py-12 px-5 text-center space-y-1.5">
              <div className="text-xs font-medium text-white">No recent activity</div>
              <p className="text-[11px] text-zinc-500">
                Studio updates and audit events will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {state.activity.slice(0, 6).map((item) => (
                <div key={item.id} className="px-5 py-3 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-white truncate">
                      {item.action}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0 tabular-nums">
                      {item.timestamp.slice(5)}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {item.actor} · {item.entity}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>
      </div>

      {/* Team Performance Strip */}
      <SectionPanel
        title="Team Performance"
        description="Completed deliveries, on-time rate, and active capacity per editor"
        actions={
          <Link
            href="/admin/workload"
            className="text-xs font-medium text-[#38bdf8] hover:text-white transition-colors whitespace-nowrap"
          >
            Workload view →
          </Link>
        }
        noPadding
      >
        {state.team.length === 0 ? (
          <div className="py-10 px-5 text-center space-y-1.5">
            <div className="text-xs font-medium text-white">No team members recorded yet</div>
            <p className="text-[11px] text-zinc-500">
              Add editors in <Link href="/admin/team" className="text-[#38bdf8] hover:underline">Team Members</Link> to track deliveries and capacity.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
            {state.team.slice(0, 4).map((member) => (
              <div key={member.id} className="p-5 space-y-3 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#007fd4]/25 to-white/[0.04] border border-white/[0.1] text-xs font-semibold text-white flex items-center justify-center shrink-0">
                      {initials(member.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white truncate">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {member.role}
                      </div>
                    </div>
                  </div>
                  <StatusLabel status={member.availability} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div>
                    <span className="text-[11px] text-zinc-500 block">Completed</span>
                    <span className="font-mono tabular-nums text-white font-medium">
                      {member.completedProjects}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-zinc-500 block">On-time</span>
                    <span className="font-mono tabular-nums text-emerald-400 font-medium">
                      {member.onTimeRate}%
                    </span>
                  </div>
                </div>
                <ProgressBar
                  value={member.capacityPercent}
                  color={
                    member.capacityPercent > 85
                      ? "bg-rose-500"
                      : member.capacityPercent > 65
                      ? "bg-amber-400"
                      : "bg-[#007fd4]"
                  }
                />
              </div>
            ))}
          </div>
        )}
      </SectionPanel>

      {/* Quick Create Project Modal */}
      <Modal
        open={projModal}
        onClose={() => setProjModal(false)}
        title="Quick Create Project"
        description="Add a new editing project straight into the studio board."
        footer={
          <>
            <SecondaryButton onClick={() => setProjModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreateProject}>
              Create Project
            </PrimaryButton>
          </>
        }
      >
        <form
          id="quick-proj-form"
          onSubmit={handleCreateProject}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2">
            <Field label="Project Name" required>
              <Input
                value={newProj.name}
                onChange={(e) => setNewProj({ ...newProj, name: e.target.value })}
                placeholder="e.g. Valorant Montage Pack"
                required
              />
            </Field>
          </div>
          <Field label="Client">
            <Select
              value={newProj.clientId}
              onChange={(e) => setNewProj({ ...newProj, clientId: e.target.value })}
            >
              <option value="">Unassigned client</option>
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Service">
            <Input
              value={newProj.service}
              onChange={(e) => setNewProj({ ...newProj, service: e.target.value })}
              placeholder="e.g. Video Editing, Thumbnail"
              list="of-service-options"
            />
            <datalist id="of-service-options">
              {state.services.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Assigned Editor">
            <Select
              value={newProj.editorId}
              onChange={(e) => setNewProj({ ...newProj, editorId: e.target.value })}
            >
              <option value="">Unassigned editor</option>
              {state.team.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Deadline">
            <Input
              type="date"
              value={newProj.deadline}
              onChange={(e) => setNewProj({ ...newProj, deadline: e.target.value })}
            />
          </Field>
          <Field label="Total Price (₹)">
            <Input
              type="number"
              value={newProj.totalPrice}
              onChange={(e) => setNewProj({ ...newProj, totalPrice: e.target.value })}
            />
          </Field>
          <Field label="Advance Paid (₹)">
            <Input
              type="number"
              value={newProj.advance}
              onChange={(e) => setNewProj({ ...newProj, advance: e.target.value })}
            />
          </Field>
          <Field label="Priority">
            <Select
              value={newProj.priority}
              onChange={(e) =>
                setNewProj({ ...newProj, priority: e.target.value as PriorityLevel })
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </Field>
        </form>
      </Modal>

      {/* Quick Add Client Modal */}
      <Modal
        open={clientModal}
        onClose={() => setClientModal(false)}
        title="Quick Add Client"
        description="Register a new creator, streamer, or business account."
        footer={
          <>
            <SecondaryButton onClick={() => setClientModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton onClick={handleCreateClient}>Save Client</PrimaryButton>
          </>
        }
      >
        <form onSubmit={handleCreateClient} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required>
            <Input
              value={newClient.name}
              onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
              placeholder="Creator or contact name"
            />
          </Field>
          <Field label="Channel / Brand">
            <Input
              value={newClient.company}
              onChange={(e) => setNewClient({ ...newClient, company: e.target.value })}
              placeholder="e.g. Nexus Gaming"
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={newClient.email}
              onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
              placeholder="client@example.com"
            />
          </Field>
          <Field label="Phone / WhatsApp">
            <Input
              value={newClient.phone}
              onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
              placeholder="+91 ..."
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Category">
              <Select
                value={newClient.category}
                onChange={(e) =>
                  setNewClient({
                    ...newClient,
                    category: e.target.value as ClientCategory,
                  })
                }
              >
                <option value="YouTuber">YouTuber</option>
                <option value="Streamer">Streamer</option>
                <option value="Business">Business</option>
                <option value="Creator">Creator</option>
                <option value="Agency">Agency</option>
              </Select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <Textarea
                value={newClient.notes}
                onChange={(e) => setNewClient({ ...newClient, notes: e.target.value })}
                placeholder="Preferred style, turnaround expectations..."
              />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
