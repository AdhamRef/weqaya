"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A tiny, dependency-free toast.
 *
 * `toast("...")` can be called from ANY client component — it publishes to a
 * module-level list of listeners, so there's no context to thread through the
 * tree. `<Toaster />` (mounted once in the root layout) subscribes and renders
 * the stack via a portal on `document.body`, above everything else.
 */

export type ToastVariant = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

let listeners: ((t: ToastItem) => void)[] = [];
let counter = 0;

/** Show a toast. Defaults to a success (green) toast. */
export function toast(message: string, variant: ToastVariant = "success") {
  const item: ToastItem = { id: (counter += 1), message, variant };
  listeners.forEach((notify) => notify(item));
}

const DURATION = 4000;

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const notify = (t: ToastItem) => {
      setToasts((prev) => [...prev, t]);
      window.setTimeout(
        () => setToasts((prev) => prev.filter((x) => x.id !== t.id)),
        DURATION,
      );
    };
    listeners.push(notify);
    return () => {
      listeners = listeners.filter((l) => l !== notify);
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto flex max-w-[92vw] animate-fade-up items-center gap-2.5 rounded-full border border-border bg-white px-5 py-2.5 text-sm font-bold text-brand-800 shadow-lift"
        >
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full text-white",
              t.variant === "success" ? "bg-mint-400" : "bg-red-500",
            )}
          >
            {t.variant === "success" ? (
              <Check className="size-4" strokeWidth={3} />
            ) : (
              <X className="size-4" strokeWidth={3} />
            )}
          </span>
          <span className="line-clamp-2">{t.message}</span>
        </div>
      ))}
    </div>,
    document.body,
  );
}
