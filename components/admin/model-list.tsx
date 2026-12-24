import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { counted } from "@/components/admin/words";
import { num, Pill } from "@/components/app-ui/kit";
import type { ModelPhone, ModelRow } from "@/lib/device-stats";
import { timeSince } from "@/lib/protection-status";

const PHONES = { one: "موبايل واحد", two: "موبايلان", few: "موبايلات", many: "موبايلًا" };

const TROUBLES = [
  { key: "wrote", label: "كتب عن مشكلة" },
  { key: "asked", label: "طلب الإيقاف لمشكلة" },
  { key: "stopped", label: "توقفت الحماية وحدها" },
  { key: "silent", label: "لا خبر منه منذ يوم أو أكثر" },
] as const;

/** Phone models, each opening to the people who have one. */
export function ModelList({ rows, names, now }: { rows: ModelRow[]; names: Map<string, string>; now: number }) {
  return (
    <ul className="divide-y divide-border border-t border-border">
      {rows.map((r) => (
        <li key={r.key}>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3.5 px-4 py-4 transition-colors hover:bg-surface-muted sm:px-6 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <bdi className="break-words font-extrabold text-brand-800">{r.label}</bdi>
                  <span className={r.troubled ? "text-sm font-bold text-amber-800" : "text-sm text-ink-600"}>
                    {r.troubled ? `${num(r.troubled)} من ${num(r.phones.length)} عندها مشكلة` : `${counted(r.phones.length, PHONES)}، بلا مشاكل`}
                  </span>
                </span>
                {r.troubled > 0 && (
                  <>
                    <span aria-hidden className="mt-2 block h-2 rounded-full bg-ink-100">
                      <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(r.troubled / r.phones.length) * 100}%` }} />
                    </span>
                    <span className="mt-2 block text-sm leading-6 text-ink-600">
                      {TROUBLES.filter((t) => r[t.key] > 0).map((t) => `${t.label}: ${num(r[t.key])}`).join("، ")}
                    </span>
                  </>
                )}
              </span>
              <ChevronDown className="mt-1 size-5 shrink-0 text-ink-400 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="divide-y divide-border border-t border-border bg-surface-muted">
              {r.phones.map((p) => (
                <Owner key={p.phone.deviceId} p={p} name={names.get(p.phone.ownerId)} now={now} />
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ul>
  );
}

function Owner({ p, name, now }: { p: ModelPhone; name?: string; now: number }) {
  const seen = timeSince(p.phone.lastSeenAt?.toISOString() ?? null, now);
  return (
    <li>
      <Link href={`/admin/users/${p.phone.ownerId}`} className="block px-4 py-3.5 hover:bg-white sm:px-6">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="font-bold text-brand-800">{name ?? "حساب محذوف"}</span>
          {TROUBLES.filter((t) => p[t.key]).map((t) => (
            <Pill key={t.key} tone="wait">
              {t.label}
            </Pill>
          ))}
        </span>
        <span className="mt-0.5 block text-sm leading-6 text-ink-600">
          {[p.phone.androidVersion && `أندرويد ${p.phone.androidVersion}`, seen && `آخر ظهور ${seen}`].filter(Boolean).join("، ")}
        </span>
      </Link>
    </li>
  );
}
