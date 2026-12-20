"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, RotateCcw, Plug, Shield, CheckCheck } from "lucide-react";
import { useAdminStore } from "@/lib/admin/store";
import { IntegrationRecord } from "@/lib/admin/types";
import {
  PageHeader,
  SectionPanel,
  PrimaryButton,
  SecondaryButton,
  Field,
  Input,
  Select,
  Switch,
  Modal,
} from "../ui";

export function NotificationsView() {
  const { state, updateState, pushToast } = useAdminStore();
  const s = state.settings;

  const markAll = () => {
    updateState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast("All notifications marked read", "info");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Review studio alerts and choose which events trigger notifications."
        actions={
          <SecondaryButton onClick={markAll}>
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <SectionPanel className="lg:col-span-2" title="Recent Alerts" noPadding>
          <div className="divide-y divide-white/[0.05]">
            {state.notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-4 flex items-start justify-between gap-4 ${n.read ? "opacity-60" : ""}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="w-2 h-2 rounded-full bg-[#007fd4] shrink-0" />}
                    <span className="text-xs font-medium text-white">{n.title}</span>
                    <span className="text-[10px] font-mono text-zinc-500">{n.category}</span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{n.detail}</p>
                  <div className="text-[11px] font-mono text-zinc-500 mt-1">{n.timestamp}</div>
                </div>
                <Link href={n.href} className="text-xs text-[#38bdf8] hover:underline shrink-0">
                  Open
                </Link>
              </div>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel title="Alert Preferences">
          <div className="space-y-4">
            {(
              [
                ["notifyNewLead", "New lead inquiries"],
                ["notifyNewOrder", "New bookings & orders"],
                ["notifyPayment", "Payments received"],
                ["notifyDeadline", "Upcoming deadlines"],
                ["notifyRevision", "Revision requests"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <span className="text-xs text-zinc-300">{label}</span>
                <Switch
                  checked={s[key]}
                  onChange={(next) =>
                    updateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, [key]: next },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </SectionPanel>
      </div>
    </div>
  );
}

export function IntegrationsView() {
  const { state } = useAdminStore();
  const [selected, setSelected] = useState<IntegrationRecord | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description="External service status. Integrations remain marked Not configured until real server environment credentials are supplied."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.integrations.map((item) => (
          <SectionPanel key={item.id}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400 shrink-0">
                    <Plug className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{item.name}</div>
                    <div className="text-[11px] text-zinc-500">{item.category}</div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-medium whitespace-nowrap ${
                    item.configured ? "text-emerald-400" : "text-zinc-500"
                  }`}
                >
                  {item.configured ? "Configured" : "Not configured"}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">{item.description}</p>
              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-[11px]">
                <span className="font-mono text-zinc-500 truncate">{item.envKey}</span>
                <SecondaryButton className="h-7 px-2.5 text-[11px]" onClick={() => setSelected(item)}>
                  Setup Guide
                </SecondaryButton>
              </div>
            </div>
          </SectionPanel>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Integration"}
        description={selected?.endpointLabel}
        footer={<PrimaryButton onClick={() => setSelected(null)}>Done</PrimaryButton>}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-white/[0.03] border border-white/[0.07] p-4 space-y-1.5">
              <div className="text-zinc-400">Status</div>
              <div className="text-white font-medium">
                {selected.configured ? "Configured" : "Not configured — add environment variable on server"}
              </div>
            </div>
            <div className="rounded-lg bg-[#090B10] border border-white/[0.08] p-4 space-y-1">
              <div className="text-zinc-500">Required Environment Key</div>
              <div className="font-mono text-[#38bdf8]">{selected.envKey}</div>
            </div>
            <p className="text-zinc-300 leading-relaxed">{selected.notes}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function SecurityView() {
  const { state, updateState, pushToast } = useAdminStore();
  const s = state.settings;

  const [lookupId, setLookupId] = useState("786249176010194954");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    id: string;
    isSuperAdmin: boolean;
    profileFetched: boolean;
    notice?: string;
    snowflake: {
      id: string;
      createdAtIso: string;
      createdAtUtc: string;
      ageLabel: string;
      workerId: number;
      processId: number;
      increment: number;
    } | null;
    profile?: {
      username: string;
      globalName: string | null;
      discriminator: string;
      avatarUrl: string;
      bannerUrl: string | null;
      accentColor: string | null;
      bot: boolean;
      system: boolean;
      badges: string[];
      guildMember?: {
        nick: string | null;
        joinedAt: string | null;
        roleCount: number;
        inConfiguredGuild: boolean;
      };
    };
  } | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const SUPER_ADMIN_ID = "786249176010194954";

  const adminIds = Array.from(
    new Set([
      SUPER_ADMIN_ID,
      ...s.allowedAdminIds
        .split(/[\s,]+/)
        .map((v) => v.trim())
        .filter((v) => /^\d{17,20}$/.test(v)),
    ])
  );

  const patch = (next: Partial<typeof s>) => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next },
    }));
  };

  const runLookup = async (targetId?: string) => {
    const id = (targetId ?? lookupId).trim();
    if (!/^\d{17,20}$/.test(id)) {
      setLookupError("Enter a valid 17 to 20 digit Discord User ID.");
      setLookupResult(null);
      return;
    }
    setLookupId(id);
    setLookupError("");
    setLookingUp(true);
    try {
      const res = await fetch(`/api/admin/discord-lookup?id=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data?.error || "Lookup failed.");
        setLookupResult(null);
      } else {
        setLookupResult(data);
      }
    } catch {
      setLookupError("Unable to reach Discord lookup endpoint.");
      setLookupResult(null);
    } finally {
      setLookingUp(false);
    }
  };

  const grantAdminPower = (rawId: string) => {
    const id = rawId.trim();
    if (!/^\d{17,20}$/.test(id)) {
      pushToast("Enter a valid Discord User ID first.", "error");
      return;
    }
    if (adminIds.includes(id)) {
      pushToast(
        id === SUPER_ADMIN_ID
          ? "Super Admin already holds immutable full website power."
          : "This Discord ID already has Admin access.",
        "info"
      );
      return;
    }
    const nextList = [...adminIds, id].join(", ");
    updateState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, allowedAdminIds: nextList },
      }),
      {
        actor: s.ownerName || "Super Admin",
        action: "Granted admin access",
        entity: `Discord ID ${id}`,
        category: "System",
      }
    );
    pushToast(`Granted Admin power to ${id}`, "success");
  };

  const revokeAdminPower = (id: string) => {
    if (id === SUPER_ADMIN_ID) {
      pushToast("Super Admin (786249176010194954) is permanently locked and cannot be removed.", "error");
      return;
    }
    const nextList = adminIds.filter((x) => x !== id).join(", ");
    updateState(
      (prev) => ({
        ...prev,
        settings: { ...prev.settings, allowedAdminIds: nextList },
      }),
      {
        actor: s.ownerName || "Super Admin",
        action: "Revoked admin access",
        entity: `Discord ID ${id}`,
        category: "System",
      }
    );
    pushToast(`Removed Admin access for ${id}`, "info");
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    pushToast(`Copied ${label}`, "info");
  };

  const saveSecurityPolicy = async () => {
    setSavingPolicy(true);
    const protectedList = adminIds.join(", ");
    patch({ allowedAdminIds: protectedList });
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactEmail: state.website.contactEmail,
          phone: state.website.contactPhone,
          address: state.website.contactAddress,
          discordUrl: state.website.socialDiscord,
          instagramUrl: state.website.socialInstagram,
          youtubeUrl: state.website.socialYoutube,
          adminDiscordIds: protectedList,
        }),
      });
      if (res.ok) {
        pushToast("Security policy synced to server", "success");
      } else {
        pushToast("Saved locally (connect database to persist server-side)", "info");
      }
    } catch {
      pushToast("Saved locally (server database unavailable)", "info");
    } finally {
      setSavingPolicy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access & Protection"
        title="Security & Discord Admin"
        description="Look up Discord accounts by ID (name, avatar, exact account age, badges) and manage website admin privileges with immutable Super Admin protection."
        actions={
          <PrimaryButton onClick={saveSecurityPolicy} disabled={savingPolicy}>
            <Shield className="w-3.5 h-3.5" />
            {savingPolicy ? "Saving..." : "Save Security Policy"}
          </PrimaryButton>
        }
      />

      {/* Protected Super Admin Banner */}
      <SectionPanel
        title="Protected Super Admin"
        description="This Discord ID holds permanent, non-removable Super Admin authority over OneFrame Studios."
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                <Shield className="w-4 h-4 text-emerald-400" />
                Super Admin (Immutable)
              </span>
              <span className="text-xs font-mono text-[#38bdf8] bg-[#007fd4]/10 border border-[#007fd4]/25 px-2.5 py-0.5 rounded-md">
                {SUPER_ADMIN_ID}
              </span>
            </div>
            <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
              Locked in both server authentication and settings: nobody can remove, demote, or override this account&apos;s permissions. Only this Super Admin manages other administrators.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SecondaryButton onClick={() => copyText(SUPER_ADMIN_ID, "Super Admin ID")}>
              Copy ID
            </SecondaryButton>
            <PrimaryButton onClick={() => runLookup(SUPER_ADMIN_ID)}>
              Inspect Account
            </PrimaryButton>
          </div>
        </div>
      </SectionPanel>

      {/* Discord User ID Lookup Tool */}
      <SectionPanel
        title="Discord User ID Lookup"
        description="Enter any 17–20 digit Discord User ID to decode exact creation date & account age and fetch live profile info when DISCORD_BOT_TOKEN is configured."
      >
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runLookup();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <Input
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="e.g. 786249176010194954"
              className="font-mono flex-1"
            />
            <PrimaryButton type="submit" disabled={lookingUp}>
              {lookingUp ? "Looking up..." : "Lookup Discord ID"}
            </PrimaryButton>
          </form>

          {lookupError && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 px-4 py-2.5 text-xs text-rose-300">
              {lookupError}
            </div>
          )}

          {lookupResult && (
            <div className="rounded-xl bg-[#070A10] border border-white/[0.09] overflow-hidden">
              {lookupResult.profile?.bannerUrl && (
                <div
                  className="h-28 w-full bg-cover bg-center border-b border-white/[0.07]"
                  style={{ backgroundImage: `url(${lookupResult.profile.bannerUrl})` }}
                />
              )}
              {!lookupResult.profile?.bannerUrl && lookupResult.profile?.accentColor && (
                <div
                  className="h-16 w-full border-b border-white/[0.07]"
                  style={{ backgroundColor: lookupResult.profile.accentColor }}
                />
              )}
              <div className="p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {lookupResult.profile?.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={lookupResult.profile.avatarUrl}
                        alt={lookupResult.profile.username}
                        className="w-14 h-14 rounded-xl border border-white/[0.12] object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#007fd4]/15 border border-[#007fd4]/25 flex items-center justify-center text-[#38bdf8] shrink-0">
                        <Shield className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-white truncate">
                          {lookupResult.profile
                            ? lookupResult.profile.globalName || lookupResult.profile.username
                            : `Discord User`}
                        </span>
                        {lookupResult.isSuperAdmin && (
                          <span className="text-[11px] font-medium text-emerald-400">
                            Super Admin
                          </span>
                        )}
                        {!lookupResult.isSuperAdmin && adminIds.includes(lookupResult.id) && (
                          <span className="text-[11px] font-medium text-[#38bdf8]">
                            Admin
                          </span>
                        )}
                        {lookupResult.profile?.bot && (
                          <span className="text-[11px] font-medium text-amber-400">Bot</span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-400 font-mono truncate">
                        {lookupResult.profile
                          ? `@${lookupResult.profile.username}${
                              lookupResult.profile.discriminator && lookupResult.profile.discriminator !== "0"
                                ? `#${lookupResult.profile.discriminator}`
                                : ""
                            } · ${lookupResult.id}`
                          : lookupResult.id}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <SecondaryButton onClick={() => copyText(lookupResult.id, "Discord ID")}>
                      Copy ID
                    </SecondaryButton>
                    {lookupResult.isSuperAdmin ? (
                      <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium">
                        <Shield className="w-3.5 h-3.5" /> Protected Super Admin
                      </span>
                    ) : adminIds.includes(lookupResult.id) ? (
                      <SecondaryButton
                        onClick={() => revokeAdminPower(lookupResult.id)}
                        className="text-rose-400 border-rose-500/25 hover:bg-rose-500/10"
                      >
                        Remove Admin Power
                      </SecondaryButton>
                    ) : (
                      <PrimaryButton onClick={() => grantAdminPower(lookupResult.id)}>
                        Grant Admin Power
                      </PrimaryButton>
                    )}
                  </div>
                </div>

                {lookupResult.snowflake && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Account Age</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-white mt-1">
                        {lookupResult.snowflake.ageLabel}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Created (UTC)</div>
                      <div className="text-xs font-mono text-zinc-200 mt-1">
                        {lookupResult.snowflake.createdAtUtc.replace(" GMT", " UTC")}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Server Status</div>
                      <div className="text-xs font-medium text-white mt-1">
                        {lookupResult.profile?.guildMember
                          ? lookupResult.profile.guildMember.inConfiguredGuild
                            ? `In guild (${lookupResult.profile.guildMember.roleCount} roles)`
                            : "Not in configured guild"
                          : "Unknown (no guild check)"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Snowflake Meta</div>
                      <div className="text-xs font-mono tabular-nums text-zinc-300 mt-1">
                        W{lookupResult.snowflake.workerId} · P{lookupResult.snowflake.processId} · #{lookupResult.snowflake.increment}
                      </div>
                    </div>
                  </div>
                )}

                {lookupResult.profile?.badges && lookupResult.profile.badges.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-zinc-500">Public Discord Badges</div>
                    <div className="flex flex-wrap gap-2 text-xs text-zinc-200">
                      {lookupResult.profile.badges.map((badge) => (
                        <span
                          key={badge}
                          className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08]"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {lookupResult.notice && (
                  <div className="rounded-lg bg-amber-500/8 border border-amber-500/20 px-4 py-2.5 text-[11px] text-amber-200 leading-relaxed">
                    {lookupResult.notice}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SectionPanel>

      {/* Managed Admins Table */}
      <SectionPanel
        noPadding
        title="Website Admin Accounts"
        description="Super Admin cannot be removed or modified by anyone. Add or revoke other Discord IDs below."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.015] text-[11px] text-zinc-500 font-medium">
                <th className="py-2.5 px-5 whitespace-nowrap">Discord User ID</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Power Level</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Protection</th>
                <th className="py-2.5 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-xs">
              {adminIds.map((id) => {
                const isMaster = id === SUPER_ADMIN_ID;
                return (
                  <tr key={id} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-5 font-mono text-white whitespace-nowrap">{id}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={isMaster ? "text-emerald-400 font-medium" : "text-[#38bdf8]"}>
                        {isMaster ? "Super Admin (Full Power)" : "Website Admin"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">
                      {isMaster ? "Locked · Cannot be removed" : "Managed by Super Admin"}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <SecondaryButton className="h-7 px-2.5 text-[11px]" onClick={() => runLookup(id)}>
                          Lookup
                        </SecondaryButton>
                        {!isMaster && (
                          <SecondaryButton
                            className="h-7 px-2.5 text-[11px] text-rose-400 border-rose-500/25 hover:bg-rose-500/10"
                            onClick={() => revokeAdminPower(id)}
                          >
                            Remove
                          </SecondaryButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionPanel>

      {/* Discord Role Gate & Session Policy */}
      <SectionPanel
        title="Discord Role Gate & Session Policy"
        description="Enforced automatically on the server when DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, and ADMIN_AUTH_REQUIRED=true are configured."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Web Admin Role ID" hint="Discord guild role granted Admin access">
            <Input
              value={s.discordRoleId}
              onChange={(e) => patch({ discordRoleId: e.target.value })}
              className="font-mono"
            />
          </Field>
          <Field label="Session Timeout (hours)">
            <Input
              type="number"
              value={s.sessionTimeoutHours}
              onChange={(e) => patch({ sessionTimeoutHours: Number(e.target.value) || 24 })}
            />
          </Field>
        </div>
        <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center gap-3 text-xs text-zinc-400">
          <Shield className="w-4 h-4 text-[#38bdf8] shrink-0" />
          <span>
            Super Admin ID <span className="font-mono text-zinc-200">{SUPER_ADMIN_ID}</span> is enforced server-side in both <span className="font-mono text-zinc-300">auth.ts</span> and <span className="font-mono text-zinc-300">/api/admin/settings</span> so it can never be revoked.
          </span>
        </div>
      </SectionPanel>
    </div>
  );
}

export function GeneralSettingsView() {
  const { state, updateState, pushToast, exportSnapshotJson, resetAllData } = useAdminStore();
  const s = state.settings;

  const patch = (next: Partial<typeof s>) => {
    updateState((prev) => ({ ...prev, settings: { ...prev.settings, ...next } }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="General Settings"
        description="Studio identity, default billing terms, currency, timezone, and workspace data management."
        actions={
          <PrimaryButton onClick={() => pushToast("Settings saved", "success")}>
            Save Settings
          </PrimaryButton>
        }
      />

      <SectionPanel title="Studio Profile">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Studio Name">
            <Input value={s.studioName} onChange={(e) => patch({ studioName: e.target.value })} />
          </Field>
          <Field label="Tagline">
            <Input value={s.tagline} onChange={(e) => patch({ tagline: e.target.value })} />
          </Field>
          <Field label="Owner Name">
            <Input value={s.ownerName} onChange={(e) => patch({ ownerName: e.target.value })} />
          </Field>
          <Field label="Owner Email">
            <Input type="email" value={s.ownerEmail} onChange={(e) => patch({ ownerEmail: e.target.value })} />
          </Field>
          <Field label="Default Currency">
            <Select value={s.currency} onChange={(e) => patch({ currency: e.target.value as "INR" | "USD" })}>
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </Select>
          </Field>
          <Field label="Timezone">
            <Input value={s.timezone} onChange={(e) => patch({ timezone: e.target.value })} />
          </Field>
          <Field label="Default Advance (%)">
            <Input
              type="number"
              value={s.defaultAdvancePercent}
              onChange={(e) => patch({ defaultAdvancePercent: Number(e.target.value) })}
            />
          </Field>
          <Field label="Default Tax / GST (%)">
            <Input
              type="number"
              value={s.defaultTaxPercent}
              onChange={(e) => patch({ defaultTaxPercent: Number(e.target.value) })}
            />
          </Field>
        </div>
      </SectionPanel>

      <SectionPanel title="Workspace Backup & Reset" description="All edits in preview persist in browser localStorage.">
        <div className="flex flex-wrap items-center gap-3">
          <SecondaryButton onClick={exportSnapshotJson}>
            <Download className="w-3.5 h-3.5" /> Export JSON Backup
          </SecondaryButton>
          <SecondaryButton
            onClick={resetAllData}
            className="text-rose-400 border-rose-500/25 hover:bg-rose-500/10"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Default Data
          </SecondaryButton>
        </div>
      </SectionPanel>
    </div>
  );
}
