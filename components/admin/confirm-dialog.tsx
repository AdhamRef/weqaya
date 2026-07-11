"use client";

import { useEffect } from "react";
import { Loader2, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** A focused confirmation modal for destructive admin actions. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onCancel();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, pending, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-brand-950/50 backdrop-blur-sm"
        onClick={() => !pending && onCancel()}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-fade-up relative w-full max-w-md rounded-3xl border border-border bg-white p-6 shadow-lift"
      >
        <button
          type="button"
          onClick={() => !pending && onCancel()}
          aria-label="إغلاق"
          className="absolute left-4 top-4 flex size-8 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-surface-muted hover:text-brand-600"
        >
          <X className="size-4" />
        </button>

        <div className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <TriangleAlert className="size-6" />
        </div>
        <h2 className="mt-4 text-lg font-extrabold text-brand-800">{title}</h2>
        <div className="mt-1.5 text-sm leading-6 text-ink-500">{message}</div>

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-red-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-600 active:scale-[0.98] disabled:opacity-60",
            )}
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="rounded-full border-2 border-border bg-white px-5 py-2.5 text-sm font-bold text-ink-600 transition-colors hover:border-brand-200 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
