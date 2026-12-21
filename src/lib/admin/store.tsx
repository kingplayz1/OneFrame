"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { AdminState, ActivityLogRecord } from "./types";
import { initialAdminState, BASE_SEO_ENTRIES } from "./seed-data";
import { makeId } from "./format";
import { enforceSuperAdminInString } from "./super-admin";

const LEGACY_STORAGE_KEY = "oneframe_admin_os_v1";
const STORAGE_KEY = "oneframe_admin_os_v2";

type ToastMsg = { id: string; text: string; tone?: "info" | "success" | "error" };

interface AdminStoreContextValue {
  state: AdminState;
  hydrated: boolean;
  updateState: (updater: (prev: AdminState) => AdminState, log?: Omit<ActivityLogRecord, "id" | "timestamp">) => void;
  pushToast: (text: string, tone?: "info" | "success" | "error") => void;
  resetAllData: () => void;
  exportSnapshotJson: () => void;
}

const AdminStoreContext = createContext<AdminStoreContextValue | null>(null);

function mergeById<T extends { id: string }>(primary: T[], extra?: T[]): T[] {
  if (!extra || extra.length === 0) return primary;
  const seen = new Set(primary.map((item) => item.id));
  return [...primary, ...extra.filter((item) => !seen.has(item.id))];
}

function buildBaseState(initialData?: Partial<AdminState>): AdminState {
  if (!initialData) return initialAdminState;
  return {
    ...initialAdminState,
    ...initialData,
    settings: {
      ...initialAdminState.settings,
      ...(initialData.settings ?? {}),
      allowedAdminIds: enforceSuperAdminInString(initialData.settings?.allowedAdminIds),
    },
    website: {
      ...initialAdminState.website,
      ...(initialData.website ?? {}),
    },
    seo: initialData.seo?.length ? initialData.seo : BASE_SEO_ENTRIES,
    integrations: initialData.integrations ?? initialAdminState.integrations,
    roles: initialData.roles?.length ? initialData.roles : initialAdminState.roles,
  };
}

export function AdminStoreProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: Partial<AdminState>;
}) {
  const baseState = useMemo(() => buildBaseState(initialData), [initialData]);
  const [state, setState] = useState<AdminState>(baseState);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  useEffect(() => {
    try {
      // Purge stale demo cache from v1 if present
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);

      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AdminState>;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState({
          ...baseState,
          ...parsed,
          // Keep live database collections authoritative while preserving local additions
          clients: mergeById(baseState.clients, parsed.clients),
          projects: mergeById(baseState.projects, parsed.projects),
          team: mergeById(baseState.team, parsed.team),
          invoices: mergeById(baseState.invoices, parsed.invoices),
          payments: mergeById(baseState.payments, parsed.payments),
          expenses: mergeById(baseState.expenses, parsed.expenses),
          contacts: mergeById(baseState.contacts, parsed.contacts),
          assets: mergeById(baseState.assets, parsed.assets),
          redirects: mergeById(baseState.redirects, parsed.redirects),
          portfolio: mergeById(baseState.portfolio, parsed.portfolio),
          // Keep live database catalog authoritative so deletions/edits reflect immediately
          services: baseState.services,
          packages: baseState.packages,
          // Preserve real env-derived integration configuration flags
          integrations: baseState.integrations,
          // Preserve admin role/permission edits from v2 storage
          roles: parsed.roles && parsed.roles.length > 0 ? parsed.roles : baseState.roles,
          // Keep base SEO pages populated if storage had empty list
          seo: parsed.seo && parsed.seo.length > 0 ? parsed.seo : baseState.seo,
          settings: {
            ...baseState.settings,
            ...(parsed.settings ?? {}),
            allowedAdminIds: enforceSuperAdminInString(
              parsed.settings?.allowedAdminIds ?? baseState.settings.allowedAdminIds
            ),
          },
          website: {
            ...baseState.website,
            ...(parsed.website ?? {}),
          },
          activePortalClientId:
            parsed.activePortalClientId &&
            mergeById(baseState.clients, parsed.clients).some((c) => c.id === parsed.activePortalClientId)
              ? parsed.activePortalClientId
              : baseState.activePortalClientId || parsed.clients?.[0]?.id || "",
        });
      }
    } catch {
      // Ignore corrupt storage and fall back to live database state
    }
    setHydrated(true);
  }, [baseState]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  const pushToast = useCallback((text: string, tone: "info" | "success" | "error" = "success") => {
    const id = makeId("toast");
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const updateState = useCallback(
    (updater: (prev: AdminState) => AdminState, log?: Omit<ActivityLogRecord, "id" | "timestamp">) => {
      setState((prev) => {
        const rawNext = updater(prev);
        const next: AdminState = {
          ...rawNext,
          settings: {
            ...rawNext.settings,
            allowedAdminIds: enforceSuperAdminInString(rawNext.settings.allowedAdminIds),
          },
        };
        if (!log) return next;
        const now = new Date();
        const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        return {
          ...next,
          activity: [
            { id: makeId("act"), timestamp: stamp, ...log },
            ...next.activity,
          ].slice(0, 120),
        };
      });
    },
    []
  );

  const resetAllData = useCallback(() => {
    setState(baseState);
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    pushToast("Workspace reset to live database records", "info");
  }, [baseState, pushToast]);

  const exportSnapshotJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oneframe-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast("Backup JSON exported", "success");
  }, [state, pushToast]);

  return (
    <AdminStoreContext.Provider value={{ state, hydrated, updateState, pushToast, resetAllData, exportSnapshotJson }}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-lg px-4 py-2.5 text-xs font-medium border backdrop-blur-xl shadow-xl transition-all ${
                t.tone === "error"
                  ? "bg-rose-950/90 border-rose-500/30 text-rose-100"
                  : t.tone === "info"
                  ? "bg-[#111827]/90 border-white/15 text-zinc-100"
                  : "bg-[#0d1926]/95 border-[#007fd4]/40 text-white"
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </AdminStoreContext.Provider>
  );
}

export function useAdminStore() {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) {
    throw new Error("useAdminStore must be used inside AdminStoreProvider");
  }
  return ctx;
}
