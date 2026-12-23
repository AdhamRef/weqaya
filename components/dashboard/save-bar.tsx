"use client";

import { useState } from "react";
import { ChevronUp, Loader2, Undo2 } from "lucide-react";
import { btn, num } from "@/components/app-ui/kit";
import type { Change } from "@/components/dashboard/settings-changes";
import { cn } from "@/lib/utils";

function howMany(n: number): string {
  if (n === 1) return "تغيير واحد لم يُحفظ";
  if (n === 2) return "تغييران لم يُحفظا";
  return n <= 10 ? `${num(n)} تغييرات لم تُحفظ` : `${num(n)} تغييرًا لم يُحفظ`;
}

/** Here only while something isn't saved: what changed, undo, and save. */
export function SaveBar({
  changes,
  waitsLater,
  pending,
  failed,
  onSave,
  onUndo,
  onUndoAll,
}: {
  changes: Change[];
  /** Something here can't simply be switched off once it's saved. */
  waitsLater: boolean;
  pending: boolean;
  failed: boolean;
  onSave: () => void;
  onUndo: (change: Change) => void;
  onUndoAll: () => void;
}) {
  const [open, setOpen] = useState(false);
  const own = changes.filter((c) => !c.locked);
  const title = own.length > 0 ? howMany(changes.length) : "حماية أساسية لم تعمل بعد";

  return (
    <div
      role="region"
      aria-label="تغييرات لم تُحفظ"
      className="fixed bottom-(--app-bottom) inset-e-0 inset-s-(--app-side) z-30 animate-fade-in border-t border-border bg-white shadow-lift"
    >
      <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6">
        {open && (
          <ul id="unsaved-list" className="mb-2 max-h-[38dvh] divide-y divide-border overflow-y-auto border-b border-border">
            {changes.map((c) => (
              <li key={c.key} className="flex min-h-12 items-center gap-3">
                <span className="min-w-0 flex-1 break-words text-sm font-bold text-ink-700">{c.text}</span>
                {!c.locked && (
                  <button
                    type="button"
                    onClick={() => onUndo(c)}
                    disabled={pending}
                    aria-label={`تراجع عن ${c.text}`}
                    className="min-h-11 shrink-0 px-2 text-sm font-bold text-brand-600 hover:text-brand-800"
                  >
                    تراجع
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 sm:flex-nowrap">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="unsaved-list"
            className="flex min-h-11 min-w-0 basis-full items-center gap-2.5 text-start sm:flex-1 sm:basis-auto"
          >
            <ChevronUp className={cn("size-5 shrink-0 text-ink-500 transition-transform", open && "rotate-180")} />
            <span className="min-w-0">
              <span role="status" className={cn("block font-extrabold", failed ? "text-red-700" : "text-brand-800")}>
                {failed ? "لم تُحفظ كل التغييرات. حاول مرة أخرى" : title}
              </span>
              <span className="block truncate text-sm text-ink-700">{changes.map((c) => c.text).join("، ")}</span>
              {waitsLater && <span className="block text-sm text-ink-600">بعد الحفظ، إيقاف أي حجب يحتاج ٣ أيام</span>}
            </span>
          </button>
          {own.length > 0 && (
            <button type="button" onClick={onUndoAll} disabled={pending} className={btn("outline", "flex-1 sm:flex-none")}>
              <Undo2 className="size-4.5" />
              تراجع
            </button>
          )}
          <button type="button" onClick={onSave} disabled={pending} className={btn("primary", "flex-[1.6] sm:flex-none sm:px-8")}>
            {pending && <Loader2 className="size-4.5 animate-spin" />}
            {pending ? "جارٍ الحفظ" : "احفظ"}
          </button>
        </div>
      </div>
    </div>
  );
}
