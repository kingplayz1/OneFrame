"use client";

import React, { useMemo, useState } from "react";
import { Download, TrendingUp, Users, Layers, IndianRupee, Activity } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { exportToCsv, formatINR } from "@/lib/admin/format";
import {
  PageHeader,
  StatCard,
  SectionPanel,
  FilterTabs,
  SearchInput,
  SecondaryButton,
  EmptyState,
} from "../ui";
import { RevenueAreaChart, SimpleBarChart } from "../Charts";

export function AnalyticsView() {
  const { state } = useAdminStore();

  const stats = useMemo(() => {
    const rev = state.payments
      .filter((p) => p.type !== "Refund")
      .reduce((s, p) => s + p.amount, 0);
    const avgProject =
      state.projects.length > 0
        ? Math.round(
            state.projects.reduce((s, p) => s + p.totalPrice, 0) /
              state.projects.length
          )
        : 0;
    const conversionRate =
      state.leads.length > 0
        ? Math.round(
            (state.leads.filter((l) => l.status === "Converted").length /
              state.leads.length) *
              100
          )
        : 0;
    const paidInvoices = state.invoices.filter((i) => i.status === "Paid").length;
    return { rev, avgProject, conversionRate, paidInvoices };
  }, [state]);

  const byService = useMemo(() => {
    const map = new Map<string, number>();
    state.projects.forEach((p) => {
      const label = p.service || "Unspecified";
      map.set(label, (map.get(label) ?? 0) + p.totalPrice);
    });
    return Array.from(map.entries())
      .map(([label, value]) => ({ label: label.replace(" Editing", ""), value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [state.projects]);

  const leadSources = useMemo(() => {
    const map = new Map<string, number>();
    state.leads.forEach((l) => {
      const key = l.source || "Direct";
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [state.leads]);

  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const points: { label: string; revenue: number; profit: number }[] = [];
    for (let m = 5; m >= 0; m -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const revenue = state.payments
        .filter((p) => p.date.startsWith(key))
        .reduce((s, p) => s + (p.type === "Refund" ? -p.amount : p.amount), 0);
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
  }, [state.payments, state.expenses]);

  const hasTrendData = monthlyTrend.some((d) => d.revenue !== 0 || d.profit !== 0);

  const editorOutput = state.team.map((t) => ({
    label: t.name.split(" ")[0],
    value: t.completedProjects,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Performance"
        title="Analytics"
        description="Live revenue performance, service mix, lead conversion, and editor delivery output."
        actions={
          <SecondaryButton
            onClick={() =>
              exportToCsv(
                "oneframe-analytics-services.csv",
                ["Service", "Total Project Value (INR)"],
                byService.map((s) => [s.label, s.value])
              )
            }
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Collected Revenue"
          value={formatINR(stats.rev)}
          meta="All recorded payments"
          accent="blue"
          icon={<IndianRupee className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Avg Project Value"
          value={formatINR(stats.avgProject)}
          meta={`${state.projects.length} total projects`}
          accent="emerald"
          icon={<Layers className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Lead Conversion"
          value={`${stats.conversionRate}%`}
          meta={`${state.leads.length} total leads tracked`}
          accent="amber"
          icon={<TrendingUp className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Paid Invoices"
          value={`${stats.paidInvoices}/${state.invoices.length}`}
          meta="Settled in full"
          icon={<Users className="w-3.5 h-3.5" />}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionPanel title="6-Month Revenue & Profit" description="Calculated strictly from recorded payments and expenses">
          {hasTrendData ? (
            <RevenueAreaChart data={monthlyTrend} height={270} />
          ) : (
            <div className="h-[270px] flex items-center justify-center">
              <EmptyState
                icon={<IndianRupee className="w-5 h-5" />}
                title="No payments recorded yet"
                description="Once real payments or expenses are recorded, your 6-month trend will plot here."
              />
            </div>
          )}
        </SectionPanel>

        <SectionPanel title="Revenue by Service" description="Derived from active and completed projects">
          {byService.length > 0 ? (
            <SimpleBarChart data={byService} height={270} currency labelName="Project Value" />
          ) : (
            <div className="h-[270px] flex items-center justify-center">
              <EmptyState
                icon={<Layers className="w-5 h-5" />}
                title="No project values yet"
                description="Add projects with budgets to compare service revenue."
              />
            </div>
          )}
        </SectionPanel>

        <SectionPanel title="Lead Sources" description="Acquisition channel breakdown">
          {leadSources.length > 0 ? (
            <SimpleBarChart data={leadSources} height={240} barColor="#38bdf8" labelName="Leads" />
          ) : (
            <div className="h-[240px] flex items-center justify-center">
              <EmptyState
                icon={<TrendingUp className="w-5 h-5" />}
                title="No leads recorded yet"
                description="Incoming inquiries added to Leads & CRM will break down by channel here."
              />
            </div>
          )}
        </SectionPanel>

        <SectionPanel title="Completed Projects by Editor" description="Lifetime studio throughput">
          {editorOutput.length > 0 ? (
            <SimpleBarChart data={editorOutput} height={240} barColor="#10b981" labelName="Completed" />
          ) : (
            <div className="h-[240px] flex items-center justify-center">
              <EmptyState
                icon={<Users className="w-5 h-5" />}
                title="No editors in directory yet"
                description="Add editors in Team Members to monitor project completion throughput."
              />
            </div>
          )}
        </SectionPanel>
      </div>
    </div>
  );
}

export function ActivityLogsView() {
  const { state } = useAdminStore();
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");

  const categories = ["All", "CRM", "Project", "Finance", "Team", "CMS", "System"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.activity.filter((a) => {
      if (tab !== "All" && a.category !== tab) return false;
      if (!q) return true;
      return (
        a.actor.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.entity.toLowerCase().includes(q)
      );
    });
  }, [state.activity, tab, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit Trail"
        title="Activity Logs"
        description="Chronological audit trail of studio updates across CRM, projects, finance, roles, and settings."
        actions={
          <SecondaryButton
            onClick={() =>
              exportToCsv(
                "oneframe-activity-logs.csv",
                ["Timestamp", "Category", "Actor", "Action", "Entity"],
                filtered.map((a) => [a.timestamp, a.category, a.actor, a.action, a.entity])
              )
            }
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </SecondaryButton>
        }
      />

      <FilterTabs
        tabs={categories.map((c) => ({
          id: c,
          label: c,
          count: c === "All" ? state.activity.length : state.activity.filter((a) => a.category === c).length,
        }))}
        value={tab}
        onChange={setTab}
      />

      <SectionPanel
        noPadding
        actions={
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search actor, action, or record..."
            className="w-64"
          />
        }
        title={`${filtered.length} events`}
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Activity className="w-5 h-5" />}
            title="No activity events logged"
            description="Actions across clients, projects, invoices, and role permissions will be recorded here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500 font-medium">
                  <th className="py-2.5 px-5 whitespace-nowrap">Timestamp</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Actor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Action</th>
                  <th className="py-2.5 px-5 whitespace-nowrap">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-5 font-mono tabular-nums text-zinc-400 whitespace-nowrap">
                      {a.timestamp}
                    </td>
                    <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{a.category}</td>
                    <td className="py-3 px-4 text-white font-medium whitespace-nowrap">{a.actor}</td>
                    <td className="py-3 px-4 text-zinc-200">{a.action}</td>
                    <td className="py-3 px-5 text-zinc-400">{a.entity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionPanel>
    </div>
  );
}
