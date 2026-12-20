"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, CornerDownLeft } from "lucide-react";

export interface NavItemDef {
  label: string;
  href: string;
  group: string;
}

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: NavItemDef[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const extra: NavItemDef[] = [
      { label: "AI Business Assistant", href: "/admin/ai", group: "Quick Jump" },
      { label: "Client Portal", href: "/portal", group: "Quick Jump" },
      { label: "Public Website", href: "/", group: "Quick Jump" },
      { label: "URL Slugs", href: "/admin/slugs", group: "Utilities" },
      { label: "Timeline Manager", href: "/admin/timeline", group: "Utilities" },
      { label: "Workflow Rules", href: "/admin/workflows", group: "Utilities" },
    ];
    const all = [...items, ...extra];
    if (!q) return all;
    return all.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.href.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery("");
      setActiveIdx(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIdx]) {
        e.preventDefault();
        router.push(filtered[activeIdx].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, filtered, activeIdx, router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center pt-[12vh] px-4 bg-black/75 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-lg rounded-2xl bg-[#0C1018]/95 backdrop-blur-xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_30px_80px_-16px_rgba(0,0,0,0.92)] overflow-hidden animate-admin-enter"
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-white/[0.08] bg-white/[0.015]">
          <Search className="w-4 h-4 text-[#38bdf8] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Jump to a module, page, or portal..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="text-[10px] font-mono text-zinc-500 border border-white/[0.1] bg-white/[0.03] rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              No matching pages for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={item.href + item.label}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#007fd4]/15 text-white border border-[#007fd4]/30"
                      : "text-zinc-300 border border-transparent hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{item.label}</div>
                    <div className="text-[11px] text-zinc-500 truncate">{item.group}</div>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      selected ? "text-[#38bdf8]" : "text-zinc-600"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/[0.06] bg-white/[0.015] flex items-center justify-between text-[11px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" /> Open
            </span>
          </div>
          <span className="font-mono tabular-nums">{filtered.length} pages</span>
        </div>
      </div>
    </div>
  );
}
