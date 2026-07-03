"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateGuidedStatus } from "@/lib/admin-actions";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "scheduled", label: "مجدول" },
  { value: "done", label: "منجز" },
];

export function GuidedStatus({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="inline-flex items-center gap-2">
      {pending && <Loader2 className="size-4 animate-spin text-ink-400" />}
      <select
        defaultValue={status}
        disabled={pending}
        onChange={(e) =>
          startTransition(async () => {
            await updateGuidedStatus(id, e.target.value);
          })
        }
        className={cn(
          "rounded-full border-2 border-border bg-white px-3 py-1.5 text-sm font-bold text-brand-700 outline-none transition-colors focus:border-teal-400",
          pending && "opacity-60",
        )}
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
