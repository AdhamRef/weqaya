import { ShieldCheck, CalendarDays, CalendarRange, Infinity as InfinityIcon, Sun } from "lucide-react";
import { formatCount } from "@/lib/protection-status";
import type { BlockedCounts } from "@/lib/nextdns-analytics";

/**
 * The headline figure on every dashboard: how many times we protected the
 * child(ren) from harmful content, across day / week / month / all-time. Always
 * positive framing — this is the reassurance the parent opens the app for.
 * Server component (pure presentation).
 */
export function ProtectedHero({
  counts,
  who,
}: {
  counts: BlockedCounts;
  /** Optional name/label ("طفلك", a child's name, "أطفالك"). */
  who?: string | null;
}) {
  const tiles: { key: keyof BlockedCounts; label: string; icon: typeof Sun }[] = [
    { key: "day", label: "اليوم", icon: Sun },
    { key: "week", label: "هذا الأسبوع", icon: CalendarDays },
    { key: "month", label: "هذا الشهر", icon: CalendarRange },
    { key: "all", label: "الإجمالي", icon: InfinityIcon },
  ];

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-brand-600 to-teal-600 p-5 text-white shadow-lift sm:p-6">
      <div className="pointer-events-none absolute -right-10 -top-14 size-48 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 size-52 rounded-full bg-mint-300/20 blur-3xl" />

      <div className="relative flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
          <ShieldCheck className="size-6" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold leading-tight sm:text-xl">
            {who ? `حمينا ${who} من محتوى ضار` : "حميناهم من محتوى ضار"}
          </h2>
          <p className="mt-0.5 text-sm text-mint-50">
            عدد المرات التي منعنا فيها وصول محتوى ضار كان من الممكن أن يراه
          </p>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {tiles.map((t) => (
          <div
            key={t.key}
            className="rounded-2xl bg-white/10 px-2 py-3.5 text-center ring-1 ring-white/15 backdrop-blur sm:py-4"
          >
            <t.icon className="mx-auto size-4 text-mint-100" />
            <div className="mt-1.5 font-latin text-2xl font-extrabold leading-none sm:text-3xl">
              {formatCount(counts[t.key])}
            </div>
            <div className="mt-1.5 text-[11px] font-bold text-mint-50 sm:text-xs">
              {t.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
