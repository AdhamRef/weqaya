"use client";

import { useEffect, useRef } from "react";
import { HourglassIcon, Loader2 } from "lucide-react";
import { formatWait, type BlockStep } from "@/lib/block-wait";

/** Switching a saved block off: ask, wait, then confirm. Same steps as the app. */
export function BlockOffDialog({
  name,
  leftMs,
  pending,
  error,
  onStep,
  onClose,
}: {
  name: string;
  /** Time left on the request; null when none was made. */
  leftMs: number | null;
  pending: boolean;
  error: string | null;
  onStep: (step: BlockStep) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const waiting = leftMs !== null && leftMs > 0;
  const ready = leftMs !== null && leftMs <= 0;
  const title = ready ? "انتهت مدة الانتظار" : waiting ? `طلبت إيقاف «${name}»` : `إيقاف «${name}»؟`;
  const body = ready
    ? `يمكنك إيقاف «${name}» الآن، أو الاستمرار.`
    : waiting
      ? `باقي ${formatWait(leftMs)}، والحماية تعمل حتى ذلك الوقت.`
      : "لن يتغيّر شيء قبل ٣ أيام، حتى لا تتوقف حمايتك في لحظة ضعف. بعدها ارجع هنا لتأكيد الإيقاف. يمكنك إلغاء الطلب في أي وقت.";

  const primary =
    "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-5 py-2.5 font-bold text-white transition-colors hover:bg-brand-600 disabled:opacity-60";
  const secondary =
    "min-h-11 w-full rounded-full border-2 border-border bg-white px-5 py-2.5 font-bold text-ink-600 transition-colors hover:border-brand-200 disabled:opacity-60";

  return (
    <dialog
      ref={ref}
      aria-labelledby="block-off-title"
      onClose={onClose}
      // Escape: close through state, not through the browser's own close event.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border bg-white p-0 shadow-lift backdrop:bg-brand-950/50"
    >
      <div className="p-6">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <HourglassIcon className="size-6" />
        </span>
        <h2 id="block-off-title" className="mt-4 text-lg font-extrabold text-brand-800">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-7 text-ink-600">{body}</p>
        {error && (
          <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 space-y-2.5">
          {leftMs === null ? (
            <>
              <button type="button" className={primary} disabled={pending} onClick={() => onStep("request")}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                ابدأ مدة الانتظار
              </button>
              <button type="button" className={secondary} disabled={pending} onClick={onClose}>
                إبقاء الحماية
              </button>
            </>
          ) : (
            <>
              <button type="button" className={primary} disabled={pending} onClick={() => onStep("keep")}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                إلغاء الطلب وإبقاء الحماية
              </button>
              {ready ? (
                <button type="button" className={secondary} disabled={pending} onClick={() => onStep("finish")}>
                  إيقاف الآن
                </button>
              ) : (
                <button type="button" className={secondary} onClick={onClose}>
                  إغلاق
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
