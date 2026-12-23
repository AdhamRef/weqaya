import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  MonitorSmartphone,
  ClipboardList,
  CircleSlash,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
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
import { ProfileCard } from "@/components/admin/profile-card";
import { RoleToggle } from "@/components/admin/role-toggle";
import { fmtDate, type AdminProfileRow } from "@/components/admin/types";

import { ReviewCard } from "@/components/admin/review-card";
import { listReviews } from "@/lib/admin-reviews";
import { toReviewRows } from "@/lib/review-rows";

export const metadata: Metadata = { title: "تفاصيل المستخدم" };

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();
  if (!db) return <DbNotice />;

  const [me, user] = await Promise.all([
    getCurrentUser(),
    db.user.findUnique({ where: { id } }).catch(() => null),
  ]);
  if (!user) notFound();

  const rows = await db.assessment
    .findMany({ where: { userId: id }, orderBy: { createdAt: "desc" } })
    .catch(() => []);

  const reviews = toReviewRows(await listReviews(db, { userId: id }).catch(() => []));

  const withProfile = rows.filter((r) => r.nextDnsId);
  const incomplete = rows.filter((r) => !r.nextDnsId);
  const ids = withProfile.map((r) => r.nextDnsId as string);

  const health: Record<string, ProfileHealth | null> =
    ids.length > 0 ? await getProfilesHealth(ids).catch(() => ({})) : {};
  const now = nowMs();

  const profiles: AdminProfileRow[] = withProfile.map((r) => {
    const nextDnsId = r.nextDnsId as string;
    const h = health[nextDnsId] ?? null;
    return {
      id: r.id,
      nextDnsId,
      name: r.profileName || getProvider(r.recommendedId)?.name || "الحماية",
      ownerId: user.id,
      ownerName: user.name,
      ownerPhone: user.phone,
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

  const activatedCount = profiles.filter((p) => p.activated).length;
  const deviceTotal = withProfile.reduce((n, r) => n + r.devices.length, 0);

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-500 transition-colors hover:text-brand-600"
      >
        <ArrowRight className="size-4" />
        كل المستخدمين
      </Link>

      {/* Identity header */}
      <div className="rounded-3xl border border-border bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-teal-400 text-xl font-extrabold text-white shadow-soft">
              {user.name.trim().charAt(0) || "؟"}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-xl font-extrabold text-brand-800">
                  {user.name}
                </h1>
                {user.role === "admin" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">
                    <ShieldCheck className="size-3" />
                    مدير
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-latin text-sm text-ink-500" dir="ltr">
                {user.phone}
              </p>
              <p className="mt-0.5 text-xs text-ink-400">
                انضمّ في {fmtDate(user.createdAt.toISOString())}
              </p>
            </div>
          </div>
          <RoleToggle
            userId={user.id}
            role={user.role === "admin" ? "admin" : "user"}
            isSelf={me?.id === user.id}
          />
        </div>

        {/* Mini stats */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <MiniStat icon={ShieldCheck} label="ملفات الحماية" value={profiles.length} />
          <MiniStat icon={ClipboardList} label="مفعّلة" value={activatedCount} tone="mint" />
          <MiniStat icon={MonitorSmartphone} label="إجمالي الأجهزة" value={deviceTotal} />
        </div>
      </div>

      {reviews.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold text-brand-800">طلبات الإيقاف والحذف</h2>
          <div className="space-y-4">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} showUser={false} />
            ))}
          </div>
        </section>
      )}

      {/* Profiles */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-brand-800">
          ملفات الحماية{" "}
          <span className="font-latin text-ink-400">({profiles.length})</span>
        </h2>
        {profiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white/60 p-8 text-center text-sm text-ink-400">
            لا توجد ملفات حماية مُفعّلة لهذا المستخدم.
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {profiles.map((p) => (
              <ProfileCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>

      {/* Incomplete assessments (no NextDNS profile) */}
      {incomplete.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-ink-500">
            <CircleSlash className="size-4" />
            تقييمات دون ملف حماية{" "}
            <span className="font-latin">({incomplete.length})</span>
          </h2>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            {incomplete.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="font-bold text-brand-800">
                  {r.profileName || "تقييم غير مكتمل"}
                </span>
                <span className="text-xs text-ink-400">
                  {fmtDate(r.createdAt.toISOString())}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone?: "mint";
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface-muted/60 p-3 text-center">
      <Icon
        className={
          "mx-auto size-4 " + (tone === "mint" ? "text-mint-500" : "text-brand-400")
        }
      />
      <div className="mt-1 font-latin text-2xl font-extrabold text-brand-800">
        {value}
      </div>
      <div className="text-[11px] font-bold text-ink-500">{label}</div>
    </div>
  );
}
