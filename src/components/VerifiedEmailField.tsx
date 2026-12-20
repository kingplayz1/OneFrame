"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";

export type EmailVerifyState = {
  checking: boolean;
  checkedEmail: string;
  valid: boolean | null;
  status?: "valid" | "typo" | "disposable" | "undeliverable" | "invalid" | "unverified";
  message?: string;
  suggestion?: string;
  warning?: string;
};

const QUICK_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface VerifiedEmailFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onStatusChange?: (state: EmailVerifyState) => void;
  placeholder?: string;
  inputClassName?: string;
  labelClassName?: string;
  resetSignal?: number;
}

export default function VerifiedEmailField({
  id,
  label,
  value,
  onChange,
  onStatusChange,
  placeholder = "you@channel.com",
  inputClassName,
  labelClassName,
  resetSignal = 0,
}: VerifiedEmailFieldProps) {
  const [state, setState] = useState<EmailVerifyState>({
    checking: false,
    checkedEmail: "",
    valid: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const lastResetRef = useRef(resetSignal);

  const emit = (next: EmailVerifyState) => {
    setState(next);
    onStatusChange?.(next);
  };

  useEffect(() => {
    if (resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      abortRef.current?.abort();
      emit({ checking: false, checkedEmail: "", valid: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  const runVerify = async (candidate: string) => {
    const trimmed = candidate.trim().toLowerCase();
    if (!trimmed) {
      emit({ checking: false, checkedEmail: "", valid: null });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    emit({
      checking: true,
      checkedEmail: trimmed,
      valid: null,
      message: "Verifying email domain…",
    });

    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (controller.signal.aborted) return;

      emit({
        checking: false,
        checkedEmail: trimmed,
        valid: Boolean(data.valid),
        status: data.status,
        message: typeof data.message === "string" ? data.message : undefined,
        suggestion: typeof data.suggestion === "string" ? data.suggestion : undefined,
        warning: typeof data.warning === "string" ? data.warning : undefined,
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      emit({
        checking: false,
        checkedEmail: trimmed,
        valid: null,
        status: "unverified",
        message: "Could not verify right now — we'll double-check when you submit.",
      });
    }
  };

  // Debounced auto-verify when email looks structurally complete
  useEffect(() => {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) {
      abortRef.current?.abort();
      return;
    }

    if (trimmed === state.checkedEmail) return;
    if (!QUICK_FORMAT_RE.test(trimmed)) return;

    const timer = setTimeout(() => {
      void runVerify(trimmed);
    }, 600);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleInputChange = (nextValue: string) => {
    onChange(nextValue);
    if (!nextValue.trim() && (state.checkedEmail || state.valid !== null || state.checking)) {
      abortRef.current?.abort();
      emit({ checking: false, checkedEmail: "", valid: null });
    }
  };

  const handleBlur = () => {
    const trimmed = value.trim().toLowerCase();
    if (trimmed && trimmed !== state.checkedEmail) {
      void runVerify(trimmed);
    }
  };

  const applySuggestion = () => {
    if (!state.suggestion) return;
    const nextEmail = state.suggestion;
    onChange(nextEmail);
    void runVerify(nextEmail);
  };

  const borderOverride =
    state.valid === true && !state.warning
      ? "border-emerald-500/50 focus:border-emerald-400"
      : state.valid === false
        ? state.status === "typo"
          ? "border-amber-500/60 focus:border-amber-400"
          : "border-red-500/60 focus:border-red-400"
        : "";

  const isCurrent = value.trim().toLowerCase() === state.checkedEmail;
  const showFeedback = Boolean(state.checking || (isCurrent && state.message));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className={labelClassName || "block text-xs font-medium text-zinc-300"}
        >
          {label}
        </label>
        {value.trim().length > 0 && !state.checking && (
          <button
            type="button"
            onClick={() => void runVerify(value)}
            className="text-[11px] font-medium text-[#38bdf8] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {isCurrent && state.valid === true ? "Re-verify" : "Verify"}
          </button>
        )}
      </div>

      <div className="relative">
        <input
          id={id}
          type="email"
          required
          autoComplete="email"
          value={value}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={isCurrent && state.valid === false ? true : undefined}
          aria-describedby={showFeedback ? `${id}-verify-msg` : undefined}
          className={`${
            inputClassName ||
            "w-full h-11 pl-3.5 pr-10 rounded-lg bg-[#030508] border border-white/[0.1] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#007fd4] transition-colors"
          } ${borderOverride}`}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center">
          {state.checking && (
            <Loader2 className="w-4 h-4 text-[#38bdf8] animate-spin" />
          )}
          {!state.checking && isCurrent && state.valid === true && !state.warning && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          {!state.checking && isCurrent && (state.status === "typo" || Boolean(state.warning)) && (
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          )}
          {!state.checking &&
            isCurrent &&
            state.valid === false &&
            state.status !== "typo" && (
              <ShieldAlert className="w-4 h-4 text-red-400" />
            )}
        </div>
      </div>

      {showFeedback && (
        <div
          id={`${id}-verify-msg`}
          aria-live="polite"
          className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-snug ${
            state.checking
              ? "text-zinc-400"
              : state.valid === true && !state.warning
                ? "text-emerald-400"
                : state.status === "typo" || state.warning
                  ? "text-amber-300"
                  : "text-red-300"
          }`}
        >
          <span>{state.checking ? "Checking email domain…" : state.message}</span>
          {!state.checking && state.status === "typo" && state.suggestion && (
            <button
              type="button"
              onClick={applySuggestion}
              className="underline underline-offset-2 font-semibold text-white hover:text-[#38bdf8] cursor-pointer"
            >
              Use {state.suggestion}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
