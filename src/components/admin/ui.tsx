"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { statusDotColor, statusTone } from "@/lib/admin/format";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
      <div className="min-w-0 space-y-1">
        {eyebrow && (
          <div className="text-[11px] font-medium tracking-wider text-[#38bdf8]">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function StatCard({
  label,
  value,
  meta,
  accent,
  icon,
  delta,
}: {
  label: string;
  value: string | number;
  meta?: string;
  accent?: "blue" | "emerald" | "amber" | "rose";
  icon?: React.ReactNode;
  delta?: { text: string; tone?: "positive" | "negative" | "neutral" };
}) {
  const accentWell =
    accent === "emerald"
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      : accent === "amber"
      ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
      : accent === "rose"
      ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
      : accent === "blue"
      ? "bg-[#007fd4]/12 text-[#38bdf8] border-[#007fd4]/25"
      : "bg-white/[0.05] text-zinc-300 border-white/[0.09]";

  const deltaColor =
    delta?.tone === "positive"
      ? "text-emerald-400"
      : delta?.tone === "negative"
      ? "text-rose-400"
      : "text-zinc-400";

  return (
    <div className="admin-panel rounded-xl px-4 py-4 flex flex-col gap-3 min-w-0 hover:border-white/[0.15] transition-colors duration-200 group">
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-xs font-medium text-zinc-400 truncate group-hover:text-zinc-300 transition-colors">
          {label}
        </span>
        {icon && (
          <span
            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${accentWell}`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="text-xl sm:text-[24px] font-semibold tracking-tight text-white tabular-nums font-mono leading-none truncate">
        {value}
      </div>
      {(meta || delta) && (
        <div className="flex items-center justify-between gap-2 text-[11px] min-w-0">
          {meta && <span className="text-zinc-500 truncate">{meta}</span>}
          {delta && (
            <span className={`font-mono tabular-nums font-medium shrink-0 ${deltaColor}`}>
              {delta.text}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function SectionPanel({
  title,
  description,
  actions,
  children,
  className = "",
  noPadding = false,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section className={`admin-panel rounded-xl overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="px-5 py-4 border-b border-white/[0.065] bg-white/[0.015] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-white tracking-tight truncate">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      )}
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function StatusLabel({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${statusTone(
        status
      )}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDotColor(status)}`}
      />
      {status}
    </span>
  );
}

export function FilterTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-white/[0.07]">
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              active
                ? "text-white"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.025]"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  active ? "text-[#38bdf8]" : "text-zinc-500"
                }`}
              >
                {tab.count}
              </span>
            )}
            {active && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#007fd4] rounded-t-full" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 pl-8 pr-8 rounded-lg bg-[#080B11] border border-white/[0.09] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 transition-all"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#007fd4] hover:bg-[#0b8ce3] active:bg-[#006db8] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_14px_-4px_rgba(0,127,212,0.55)] transition-all cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-white/[0.045] hover:bg-white/[0.085] border border-white/[0.1] hover:border-white/[0.16] disabled:opacity-50 text-zinc-200 hover:text-white text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  type = "button",
  danger,
  disabled,
  className = "",
  title,
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit" | "reset";
  danger?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        danger
          ? "text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
          : "text-zinc-400 hover:text-white hover:bg-white/[0.06]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-zinc-300">
        {label}
        {required && <span className="text-[#38bdf8] ml-0.5">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-zinc-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full h-9 px-3 rounded-lg bg-[#080B11] border border-white/[0.1] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 transition-all";

export const selectCls =
  "w-full h-9 px-3 rounded-lg bg-[#080B11] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 transition-all";

export const textareaCls =
  "w-full px-3 py-2 rounded-lg bg-[#080B11] border border-white/[0.1] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#007fd4] focus:ring-2 focus:ring-[#007fd4]/20 transition-all resize-y min-h-[76px]";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${selectCls} ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${textareaCls} ${props.className ?? ""}`} />;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} max-h-[88vh] flex flex-col rounded-2xl bg-[#0C1018]/95 backdrop-blur-xl border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_28px_70px_-16px_rgba(0,0,0,0.9)] overflow-hidden animate-admin-enter`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/[0.07] bg-white/[0.015]">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white tracking-tight">{title}</h3>
            {description && (
              <p className="text-xs text-zinc-400 mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-white/[0.07] bg-white/[0.02] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  headerActions,
  width = "max-w-3xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[85] flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${width} h-full bg-[#0B0F17]/95 backdrop-blur-xl border-l border-white/[0.1] shadow-2xl flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/[0.07] bg-white/[0.015] shrink-0">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-white tracking-tight truncate">{title}</h3>
            {subtitle && (
              <p className="text-xs text-zinc-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function ProgressBar({ value, color = "bg-[#007fd4]" }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex items-center gap-2.5 min-w-[100px]">
      <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] font-mono tabular-nums text-zinc-400 w-8 text-right">
        {pct}%
      </span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center gap-3">
      <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.09] flex items-center justify-center text-zinc-400">
        {icon}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">{description}</p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 cursor-pointer select-none"
    >
      <span
        className={`relative w-9 h-5 rounded-full transition-colors border ${
          checked
            ? "bg-[#007fd4] border-[#007fd4]"
            : "bg-white/[0.06] border-white/[0.14]"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
      {label && <span className="text-xs text-zinc-300">{label}</span>}
    </button>
  );
}
