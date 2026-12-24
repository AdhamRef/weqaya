"use client";

import { useEffect, useRef } from "react";
import { HourglassIcon, Loader2 } from "lucide-react";
import { btn } from "@/components/app-ui/kit";
import { formatWait, type BlockStep } from "@/lib/block-wait";

/** Switching a saved block off: ask, wait, then confirm. Same steps as the app. */
export function BlockOffDialog({
  name,
  alsoIn,
  leftMs,
  pending,
  error,
  onStep,
  onClose,
}: {
  name: string;
  /** The blocked kind of content that keeps this app blocked anyway. */
  alsoIn?: string;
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
      ? `باقي ${formatWait(leftMs)}، والحماية تعمل. بعدها ارجع هنا خلال ٣ أيام لتأكيد الإيقاف.`
      : "لن يتغيّر شيء قبل ٣ أيام، حتى لا تتوقف الحماية في لحظة ضعف. بعدها ارجع هنا خلال ٣ أيام لتأكيد الإيقاف. يمكنك إلغاء الطلب في أي وقت.";

  const primary = btn("primary", "w-full");
  const secondary = btn("outline", "w-full");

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
        <span className="flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <HourglassIcon className="size-6" />
        </span>
        <h2 id="block-off-title" className="mt-4 text-balance text-xl font-extrabold text-brand-800">
          {title}
        </h2>
        <p className="mt-1.5 leading-7 text-ink-600">{body}</p>
        {alsoIn && (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            حتى بعد إيقافه هنا، سيبقى محجوبًا ضمن «{alsoIn}» في قسم المحتوى.
          </p>
        )}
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
