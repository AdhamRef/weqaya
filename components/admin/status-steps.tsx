"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** All four stages side by side: one tap moves the person. */
export function StatusSteps({
  id,
  status,
  name,
  steps,
  save,
}: {
  id: string;
  status: string;
  name: string;
  steps: readonly { value: string; label: string }[];
  /** A server action; it checks who is asking. */
  save: (id: string, status: string) => Promise<{ ok: boolean }>;
}) {
  const [pending, start] = useTransition();
  const [shown, setShown] = useOptimistic(status);
  const router = useRouter();

  function move(to: string) {
    if (to === shown) return;
    start(async () => {
      setShown(to);
      const res = await save(id, to).catch(() => ({ ok: false }));
      if (res.ok) toast(`${name}: ${steps.find((s) => s.value === to)?.label}`);
      else toast("لم تتغيّر الحالة. حاول مرة أخرى.", "error");
      router.refresh();
    });
  }

  return (
    <div role="group" aria-label={`حالة ${name}`} aria-busy={pending} className="grid grid-cols-4 gap-1 rounded-xl bg-ink-100 p-1">
      {steps.map((s) => (
        <button
          key={s.value}
          type="button"
          aria-pressed={s.value === shown}
          disabled={pending}
          onClick={() => move(s.value)}
          className={cn(
            "min-h-11 whitespace-nowrap rounded-lg px-1.5 text-sm font-bold transition-colors sm:px-3",
            s.value === shown
              ? s.value === "new"
                ? "bg-amber-100 text-amber-900 shadow-soft"
                : "bg-white text-brand-800 shadow-soft"
              : "text-ink-600 hover:bg-white/60 hover:text-brand-700",
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
