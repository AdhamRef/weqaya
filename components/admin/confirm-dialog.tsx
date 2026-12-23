"use client";

import { useEffect, useId, useRef } from "react";
import { CircleAlert, Loader2, TriangleAlert, type LucideIcon } from "lucide-react";
import { btn, IconTile } from "@/components/app-ui/kit";

/**
 * A question before something that can't be undone. A real <dialog>: focus stays
 * inside and returns afterwards, and Escape is a "no". It opens on the safe button.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "تأكيد",
  cancelLabel = "رجوع",
  tone = "danger",
  icon,
  pending = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  icon?: LucideIcon;
  pending?: boolean;
  /** Said inside the dialog: a toast would sit behind it. */
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      cancelRef.current?.focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-m`}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      // The browser may close it on its own after a second Escape.
      onClose={() => open && onCancel()}
      onClick={(e) => e.target === e.currentTarget && !pending && onCancel()}
      className="m-auto w-[calc(100%-2rem)] max-w-md whitespace-normal rounded-2xl bg-white p-0 text-start shadow-lift backdrop:bg-brand-950/50 open:animate-[fade-in_0.18s_ease-out]"
    >
      {/* Nothing to press while it is closed. */}
      {open && (
        <div className="p-5 sm:p-6">
          <IconTile icon={icon ?? TriangleAlert} tone={tone === "danger" ? "bad" : "info"} />
          <h2 id={`${id}-t`} className="mt-4 text-lg font-extrabold text-brand-800">
            {title}
          </h2>
          <div id={`${id}-m`} className="mt-1.5 text-base leading-7 text-ink-700">
            {message}
          </div>
          {error && (
            <p role="alert" className="mt-4 flex items-start gap-2 text-sm font-bold leading-6 text-red-700">
              <CircleAlert className="mt-0.5 size-5 shrink-0" />
              {error}
            </p>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
            <button ref={cancelRef} type="button" onClick={onCancel} disabled={pending} className={btn("outline", "sm:flex-1")}>
              {cancelLabel}
            </button>
            <button type="button" onClick={onConfirm} disabled={pending} className={btn(tone, "sm:flex-1")}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
