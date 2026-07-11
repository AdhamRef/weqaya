import type { Metadata } from "next";
import { ShieldCheck, Activity, MonitorSmartphone } from "lucide-react";
import { getDb } from "@/lib/prisma";
import { getProfilesHealth } from "@/lib/nextdns-api";
import { getProvider } from "@/lib/providers";
import { AUDIENCE_LABELS } from "@/lib/types";
import {
  classifyProtection,
  timeSince,
  nowMs,
  type ProfileHealth,
} from "@/lib/protection-status";
import { DbNotice } from "@/components/admin/db-notice";
import { ProfilesTable } from "@/components/admin/profiles-table";
import type { AdminProfileRow } from "@/components/admin/types";

export const metadata: Metadata = { title: "ملفات الحماية" };

// Live-health lookups hit the NextDNS API per profile, so bound how many we
// probe on one page load. Beyond this the table still lists the profile (status
// falls back to the stored activation flag).
const HEALTH_LIMIT = 120;

export default async function AdminProfilesPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  const rows = await db.assessment
    .findMany({
      where: { nextDnsId: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 400,
      include: { user: { select: { id: true, name: true, phone: true } } },
    })
    .catch(() => []);

  const healthIds = [
    ...new Set(rows.slice(0, HEALTH_LIMIT).map((r) => r.nextDnsId as string)),
  ];
  const health: Record<string, ProfileHealth | null> =
    healthIds.length > 0 ? await getProfilesHealth(healthIds).catch(() => ({})) : {};
  const now = nowMs();

  const profiles: AdminProfileRow[] = rows.map((r) => {
    const nextDnsId = r.nextDnsId as string;
    const h = health[nextDnsId] ?? null;
    return {
      id: r.id,
      nextDnsId,
      name: r.profileName || getProvider(r.recommendedId)?.name || "الحماية",
      ownerId: r.user?.id ?? "",
      ownerName: r.user?.name ?? "—",
      ownerPhone: r.user?.phone ?? "",
      audience: AUDIENCE_LABELS[r.audience as keyof typeof AUDIENCE_LABELS] ?? r.audience,
      forWhom: r.beneficiaryName?.trim() || null,
      devices: r.devices.length,
      activated: r.activated,
      createdAt: r.createdAt.toISOString(),
      state: classifyProtection(h, r.activated, now),
      blocked: h ? h.blocked : null,
      lastSeenLabel: timeSince(h?.lastSeen ?? null, now),
    };
  });

  const liveCount = profiles.filter((p) => p.state === "active").length;
  const activatedCount = profiles.filter((p) => p.activated).length;
  const deviceTotal = rows.reduce((n, r) => n + r.devices.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
            ملفات الحماية
          </h1>
          <p className="mt-1 text-ink-500">
            كل ملفات NextDNS عبر جميع المستخدمين — بالتحليلات والإعدادات والحذف.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi icon={ShieldCheck} label="إجمالي الملفات" value={profiles.length} tone="brand" />
        <Kpi icon={Activity} label="تعمل الآن" value={liveCount} tone="mint" />
        <Kpi icon={ShieldCheck} label="مفعّلة" value={activatedCount} tone="teal" />
        <Kpi icon={MonitorSmartphone} label="إجمالي الأجهزة" value={deviceTotal} tone="brand" />
      </div>

      {rows.length >= 400 && (
        <p className="text-xs text-ink-400">
          يعرض أحدث ٤٠٠ ملف. الحالة الحيّة تُقاس لأول {HEALTH_LIMIT} ملفًا.
        </p>
      )}

      <ProfilesTable profiles={profiles} />
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone: "brand" | "mint" | "teal";
}) {
  const toneClass =
    tone === "mint"
      ? "bg-mint-100 text-mint-700"
      : tone === "teal"
        ? "bg-teal-100 text-teal-700"
        : "bg-brand-50 text-brand-600";
  return (
    <div className="rounded-3xl border border-border bg-white p-4 shadow-soft sm:p-5">
      <span className={"flex size-10 items-center justify-center rounded-2xl " + toneClass}>
        <Icon className="size-5" />
      </span>
      <div className="mt-3 font-latin text-2xl font-extrabold text-brand-800 sm:text-3xl">
        {value}
      </div>
      <div className="text-xs font-bold text-ink-500 sm:text-sm">{label}</div>
    </div>
  );
}
