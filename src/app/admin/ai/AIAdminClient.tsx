"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, AlertTriangle, MessageSquareText, Copy, Check, ArrowRight, UserPlus } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { formatINR, formatShortDate } from "@/lib/admin/format";
import { PageHeader, SectionPanel, StatCard, PrimaryButton, SecondaryButton, Select, Field, Textarea, StatusLabel } from "@/components/admin/ui";

export default function AIAdminClient() {
  const { state, pushToast } = useAdminStore();
  const [selectedLeadId, setSelectedLeadId] = useState(state.leads[0]?.id ?? "");
  const [tone, setTone] = useState<"Professional" | "Friendly" | "Urgent Follow-up">("Professional");
  const [customDraft, setCustomDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    const activeLeads = state.leads.filter((l) => !["Converted", "Lost"].includes(l.status));
    const hotPipelineValue = activeLeads.reduce((s, l) => s + l.budget, 0);
    const priorityProjects = state.projects.filter(
      (p) => !["Completed", "Delivered", "Cancelled"].includes(p.status) && (p.priority === "High" || p.priority === "Urgent")
    );
    const openRevisions = state.revisions.filter((r) => r.status !== "Approved" && r.status !== "Rejected");
    const unpaidInvoices = state.invoices.filter((i) => i.status !== "Paid" && i.status !== "Cancelled");
    return { activeLeads, hotPipelineValue, priorityProjects, openRevisions, unpaidInvoices };
  }, [state.leads, state.projects, state.revisions, state.invoices]);

  const selectedLead = state.leads.find((l) => l.id === selectedLeadId) ?? state.leads[0];

  const generatedReply = useMemo(() => {
    if (!selectedLead) return "";
    const firstName = selectedLead.name.split(" ")[0];
    const budgetStr = formatINR(selectedLead.budget, state.settings.currency);
    if (tone === "Friendly") {
      return `Hey ${firstName}! Thanks for reaching out to OneFrame Studios about ${selectedLead.service}. We reviewed your brief and would love to lock this in around ${budgetStr}. Should I reserve an editor slot and send the starter link?`;
    }
    if (tone === "Urgent Follow-up") {
      return `Hi ${firstName}, following up on your ${selectedLead.service} inquiry (${budgetStr}). Our editing queue for this week has 1 remaining slot — let us know if you'd like us to start today with a 50% advance.`;
    }
    return `Hello ${firstName},\n\nThank you for connecting with OneFrame Studios regarding ${selectedLead.service}. Based on your scope (${budgetStr}), we can assign a dedicated editor and deliver your first draft within 48 hours.\n\nReply to confirm and we will share your onboarding portal link.\n\nBest,\n${state.settings.ownerName} · OneFrame Studios`;
  }, [selectedLead, tone, state.settings.currency, state.settings.ownerName]);

  const displayReply = customDraft || generatedReply;

  const handleCopy = () => {
    if (!displayReply) return;
    navigator.clipboard?.writeText(displayReply);
    setCopied(true);
    pushToast("Client reply copied to clipboard", "success");
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Business Assistant"
        description="Summarize active leads, spot deadline & revision risks, and generate client replies."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Open Pipeline"
          value={formatINR(summary.hotPipelineValue, state.settings.currency)}
          meta={`${summary.activeLeads.length} active leads`}
          accent="blue"
          icon={<UserPlus className="w-4 h-4" />}
        />
        <StatCard
          label="Priority Projects"
          value={summary.priorityProjects.length}
          meta="High / Urgent deliverables"
          accent="amber"
          icon={<AlertTriangle className="w-4 h-4" />}
        />
        <StatCard
          label="Pending Revisions"
          value={summary.openRevisions.length}
          meta="Awaiting editor action"
          accent="rose"
          icon={<Sparkles className="w-4 h-4" />}
        />
        <StatCard
          label="Open Invoices"
          value={summary.unpaidInvoices.length}
          meta="Ready for follow-up"
          accent="emerald"
          icon={<MessageSquareText className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionPanel title="Client Reply Generator" description="Draft instant WhatsApp or email responses from CRM records.">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Select Lead">
                <Select
                  value={selectedLeadId}
                  onChange={(e) => {
                    setSelectedLeadId(e.target.value);
                    setCustomDraft("");
                  }}
                >
                  {state.leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} · {l.service}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tone">
                <Select
                  value={tone}
                  onChange={(e) => {
                    setTone(e.target.value as typeof tone);
                    setCustomDraft("");
                  }}
                >
                  <option value="Professional">Professional Proposal</option>
                  <option value="Friendly">Friendly Creator DM</option>
                  <option value="Urgent Follow-up">Urgent Follow-up</option>
                </Select>
              </Field>
            </div>

            <Field label="Draft Message">
              <Textarea
                rows={6}
                value={displayReply}
                onChange={(e) => setCustomDraft(e.target.value)}
                className="min-h-[140px]"
              />
            </Field>

            <div className="flex flex-wrap items-center gap-2">
              <PrimaryButton onClick={handleCopy}>
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy Reply"}
              </PrimaryButton>
              <SecondaryButton onClick={() => setCustomDraft("")}>Regenerate</SecondaryButton>
            </div>
          </div>
        </SectionPanel>

        <SectionPanel
          title="Priority Deadlines & Follow-ups"
          description="Projects and leads needing immediate attention"
          noPadding
        >
          <div className="divide-y divide-white/[0.05]">
            {summary.priorityProjects.slice(0, 4).map((p) => (
              <Link
                key={p.id}
                href="/admin/projects"
                prefetch={false}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">
                    {p.code} · {p.name}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    Due {formatShortDate(p.deadline)} · {p.progress}% complete
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusLabel status={p.priority} />
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                </div>
              </Link>
            ))}
            {summary.activeLeads.slice(0, 3).map((l) => (
              <Link
                key={l.id}
                href="/admin/leads"
                prefetch={false}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">
                    Follow up: {l.name} ({l.service})
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    Budget {formatINR(l.budget, state.settings.currency)} · Follow-up {formatShortDate(l.followUpDate)}
                  </div>
                </div>
                <StatusLabel status={l.status} />
              </Link>
            ))}
          </div>
        </SectionPanel>
      </div>
    </div>
  );
}