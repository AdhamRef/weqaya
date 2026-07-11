import Link from "next/link";
import {
  ShieldCheck,
  HeartHandshake,
  LayoutDashboard,
  SlidersHorizontal,
  MonitorSmartphone,
  CalendarDays,
  Ban,
} from "lucide-react";
import { DeleteProfileButton } from "@/components/admin/delete-profile-button";
import { stateBadge, fmtDate, type AdminProfileRow } from "@/components/admin/types";
import { formatCount } from "@/lib/protection-status";
import { cn } from "@/lib/utils";

/** A single protection profile with admin controls (analytics, settings, delete). */
export function ProfileCard({ p }: { p: AdminProfileRow }) {
  const badge = stateBadge(p.state, p.activated);
  const dashHref = `/dashboard/profiles/${p.nextDnsId}`;

  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-soft transition-shadow hover:shadow-card">
      {/* Identity + status */}
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-soft",
            p.state === "active"
              ? "from-mint-400 to-teal-500"
              : p.state === "stale"
                ? "from-amber-400 to-amber-500"
                : "from-brand-500 to-teal-400",
          )}
        >
          <ShieldCheck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-extrabold text-brand-800">{p.name}</span>
            {p.forWhom && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand-600">
                <HeartHandshake className="size-3" />
                {p.forWhom}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1",
                badge.cls,
              )}
            >
              <span className={cn("size-1.5 rounded-full", badge.dot)} />
              {badge.label}
            </span>
            {p.blocked !== null && p.blocked > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-500">
                <Ban className="size-3.5 text-mint-500" />
                <span className="font-latin">{formatCount(p.blocked)}</span> محجوبة اليوم
              </span>
            )}
          </div>
        </div>
        <span className="shrink-0 font-latin text-[11px] text-ink-300" dir="ltr">
          {p.nextDnsId}
        </span>
      </div>

      {/* Meta */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-bold text-ink-400">
        <span className="inline-flex items-center gap-1">
          <MonitorSmartphone className="size-3.5" />
          <span className="font-latin">{p.devices}</span> أجهزة
        </span>
        <span>{p.audience}</span>
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-3.5" />
          {fmtDate(p.createdAt)}
        </span>
        {p.lastSeenLabel && (
          <span className="text-ink-400">آخر نشاط {p.lastSeenLabel}</span>
        )}
      </div>

      {/* Actions */}
      <div className="mt-3.5 flex items-center gap-2">
        <Link
          href={dashHref}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-600 sm:text-sm"
        >
          <LayoutDashboard className="size-4" />
          التحليلات
        </Link>
        <Link
          href={`${dashHref}/settings`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-border bg-white px-3 py-2 text-xs font-bold text-brand-700 transition-colors hover:border-brand-200 sm:text-sm"
        >
          <SlidersHorizontal className="size-4" />
          الإعدادات
        </Link>
        <DeleteProfileButton nextDnsId={p.nextDnsId} name={p.name} />
      </div>
    </div>
  );
}
