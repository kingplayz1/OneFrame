"use client";

import React, { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X, Printer } from "lucide-react";
import { PrimaryButton, SecondaryButton } from "./ui";

const emptySubscribe = () => () => {};

export function PrintableDocumentModal({
  open,
  onClose,
  title,
  toolbarExtra,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  toolbarExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm overflow-y-auto p-4 sm:p-8 flex flex-col items-center print-document-backdrop">
      {/* Top Toolbar (hidden on print) */}
      <div className="w-full max-w-[794px] mb-3 flex flex-wrap items-center justify-between gap-2 bg-[#0D111A] border border-white/[0.1] rounded-xl px-4 py-2.5 shadow-xl print-hidden">
        <span className="text-xs font-semibold text-white truncate">{title}</span>
        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          <PrimaryButton onClick={() => window.print()} className="h-8 text-xs">
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </PrimaryButton>
          <SecondaryButton onClick={onClose} className="h-8 text-xs px-2.5" aria-label="Close preview">
            <X className="w-3.5 h-3.5" />
          </SecondaryButton>
        </div>
      </div>

      {/* Crisp A4 White Paper Sheet */}
      <div className="w-full max-w-[794px] bg-white text-zinc-900 rounded-xl shadow-2xl border border-zinc-200 p-8 sm:p-10 print-document print-document-shell">
        {children}
      </div>
    </div>,
    document.body
  );
}
