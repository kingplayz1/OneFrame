"use client";

import React, { useMemo, useState } from "react";
import { Send } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { makeId } from "@/lib/admin/format";
import { PageHeader, FilterTabs, PrimaryButton, Input, SectionPanel } from "../ui";

export function MessagesView() {
  const { state, updateState, pushToast } = useAdminStore();
  const [channel, setChannel] = useState("All");
  const [selectedId, setSelectedId] = useState<string>(state.threads[0]?.id ?? "");
  const [reply, setReply] = useState("");

  const clientName = (id: string) => state.clients.find((c) => c.id === id)?.name ?? "Client";

  const channels = ["All", "Portal", "WhatsApp", "Email", "Instagram", "Discord"];

  const filtered = useMemo(
    () =>
      state.threads.filter((t) => (channel === "All" ? true : t.channel === channel)),
    [state.threads, channel]
  );

  const active = filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

  const sendReply = () => {
    if (!active || !reply.trim()) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    updateState(
      (prev) => ({
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === active.id
            ? {
                ...t,
                unread: false,
                updatedAt: `${now.toISOString().slice(0, 10)} ${hhmm}`,
                messages: [
                  ...t.messages,
                  {
                    id: makeId("msg"),
                    sender: "team",
                    senderName: prev.settings.ownerName,
                    text: reply.trim(),
                    time: hhmm,
                  },
                ],
              }
            : t
        ),
      }),
      { actor: state.settings.ownerName, action: "Replied to message", entity: active.subject, category: "CRM" }
    );
    setReply("");
    pushToast("Reply sent", "success");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages & Support"
        description="Unified client inbox synced with the Client Portal."
      />

      <FilterTabs
        tabs={channels.map((c) => ({
          id: c,
          label: c,
          count: c === "All" ? state.threads.length : state.threads.filter((t) => t.channel === c).length,
        }))}
        value={channel}
        onChange={setChannel}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[480px]">
        <SectionPanel title="Threads" noPadding>
          <div className="divide-y divide-white/[0.05]">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedId(t.id);
                  if (t.unread) {
                    updateState((prev) => ({
                      ...prev,
                      threads: prev.threads.map((x) => (x.id === t.id ? { ...x, unread: false } : x)),
                    }));
                  }
                }}
                className={`w-full text-left px-5 py-3.5 hover:bg-white/[0.03] cursor-pointer transition-colors ${
                  active?.id === t.id ? "bg-[#007fd4]/10" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white truncate">{clientName(t.clientId)}</span>
                  {t.unread && <span className="w-2 h-2 rounded-full bg-[#007fd4] shrink-0" />}
                </div>
                <div className="text-xs text-zinc-300 truncate mt-0.5">{t.subject}</div>
                <div className="text-[11px] text-zinc-500 mt-1 flex items-center justify-between">
                  <span>{t.channel}</span>
                  <span className="font-mono">{t.updatedAt.slice(11)}</span>
                </div>
              </button>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel
          className="lg:col-span-2 flex flex-col"
          title={active?.subject ?? "Select a conversation"}
          description={active ? `${clientName(active.clientId)} · ${active.channel}` : undefined}
          noPadding
        >
          {active ? (
            <div className="flex flex-col h-[460px]">
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {active.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col max-w-[82%] ${
                      m.sender === "team" ? "ml-auto items-end" : "items-start"
                    }`}
                  >
                    <div className="text-[10px] text-zinc-500 mb-1">
                      {m.senderName} · <span className="font-mono">{m.time}</span>
                    </div>
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                        m.sender === "team"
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
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendReply()}
                  placeholder="Write a reply..."
                />
                <PrimaryButton onClick={sendReply}>
                  <Send className="w-3.5 h-3.5" /> Send
                </PrimaryButton>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-zinc-500">No threads in this channel.</div>
          )}
        </SectionPanel>
      </div>
    </div>
  );
}
