import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  Ban,
  Clock,
  MonitorSmartphone,
  Activity,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getNextDnsSettings } from "./actions";
import { getProfileInsights, getBlockedCounts } from "@/lib/nextdns-api";
import { PARENTAL_CATEGORIES } from "@/lib/nextdns-settings";
import { RANGES, type RangeKey } from "@/lib/nextdns-analytics";
import { timeSince, nowMs } from "@/lib/protection-status";
import { AreaChart, BarList } from "@/components/dashboard/charts";
import { ProtectedHero } from "@/components/dashboard/protected-hero";

export const metadata: Metadata = { title: "حماية طفلك" };

const CATEGORY_LABEL = new Map(PARENTAL_CATEGORIES.map((c) => [c.id, c.label]));

export default async function ProfileDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  await searchParams;
  // The dashboard now leads with day/week/month/all-time protection counts, so
  // there's no time-span picker — the activity chart uses a fixed 30-day window.
  const range: RangeKey = "30d";
  const now = nowMs();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // getNextDnsSettings gates access (and gives the name + a settings summary).
  const settingsRes = await getNextDnsSettings(id);

  if (!settingsRes.ok || !settingsRes.settings) {
    return (
      <div className="mx-auto max-w-3xl">
        <BackLink />
        <div className="mt-6 flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-6">
          <ShieldAlert className="mt-0.5 size-6 shrink-0 text-amber-500" />
          <div>
            <h2 className="font-extrabold text-amber-900">
              {settingsRes.reason === "not-configured"
                ? "الخدمة غير مهيّأة بعد"
                : "تعذّر فتح هذه الحماية"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-800">
              {settingsRes.reason === "not-configured"
                ? "لم تُضبط الخدمة على هذا الخادم بعد. تواصل معنا وسنساعدك."
                : "قد يكون الملف غير موجود أو لا تملك صلاحية عرضه. تواصل مع الدعم إن استمرّت المشكلة."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const s = settingsRes.settings;

  // Analytics + the owning assessment (child name, activation, guide link) + how
  // many profiles this parent has (to decide whether "all my children" helps).
  const db = getDb();
  const [insights, counts, row, profileCount] = await Promise.all([
    getProfileInsights(id, range).catch(() => null),
    getBlockedCounts(id).catch(() => null),
    db
      ? db.assessment
          .findFirst({ where: { nextDnsId: id, userId: user.id } })
          .catch(() => null)
      : Promise.resolve(null),
    db
      ? db.assessment
          .count({ where: { userId: user.id, nextDnsId: { not: null } } })
          .catch(() => 2)
      : Promise.resolve(2),
  ]);
  const showBack = user.role === "admin" || profileCount > 1;

  const child = row?.beneficiaryName?.trim();
  const title = child ? `حماية ${child}` : settingsRes.name || "الحماية";

  const answers = row ? validateAnswers(row) : null;
  const token = answers ? encodeAnswers(answers) : null;
  const blocked = insights?.totals.blocked ?? 0;
  const deviceCount = insights?.devices.length ?? 0;
  const lastSeen = insights?.lastSeen ?? null;
  const seenMs = lastSeen ? Date.parse(lastSeen) : NaN;
  const stale = !Number.isNaN(seenMs) && now - seenMs > 24 * 3600 * 1000;

  // Any observed DNS traffic proves the setup landed, even if the flag was never
  // written — so we show the "installation guide" label rather than "finish setup".
  const activated =
    (row?.activated ?? false) || !Number.isNaN(seenMs) || blocked > 0;
  const sinceLabel = timeSince(lastSeen, now);

  // What this parent is blocking, in plain words.
  const blockedCategories = s.categories
    .map((c) => CATEGORY_LABEL.get(c))
    .filter((x): x is string => Boolean(x));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {showBack && <BackLink />}

      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span
            className={
              "flex size-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-glow " +
              (stale
                ? "bg-linear-to-br from-amber-400 to-amber-500"
                : "bg-linear-to-br from-mint-400 to-teal-500")
            }
          >
            <ShieldCheck className="size-7" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-brand-800">{title}</h1>
            <HeartbeatPill stale={stale} sinceLabel={sinceLabel} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {token && (
            <Link
              href={`/activate?a=${token}`}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-border bg-white px-4 py-2.5 text-sm font-bold text-brand-700 transition-colors hover:border-brand-200"
            >
              <ShieldCheck className="size-4" />
              {activated ? "دليل التركيب" : "أكمل التركيب"}
            </Link>
          )}
          <Link
            href={`/dashboard/profiles/${id}/settings`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-600"
          >
            <SlidersHorizontal className="size-4" />
            تعديل الحماية
          </Link>
        </div>
      </div>

      {/* Silent for over a day → the parent should check the device. */}
      {stale && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5">
          <ShieldAlert className="mt-0.5 size-6 shrink-0 text-amber-500" />
          <div className="text-sm leading-7 text-amber-800">
            <p className="font-extrabold text-amber-900">
              تحقّق من جهاز {child ?? "طفلك"}
            </p>
            <p className="mt-1">
              آخر نشاط رصدناه كان {sinceLabel}. قد يكون الجهاز مغلقًا، أو أن أحدهم
              أزال إعداد الحماية من الجهاز.{" "}
              {token && (
                <Link href={`/activate?a=${token}`} className="font-bold underline">
                  افتح دليل التركيب وتأكّد من الإعداد.
                </Link>
              )}
            </p>
          </div>
        </div>
      )}

      {/* ── The headline: how many times we protected this child ── */}
      {counts && <ProtectedHero counts={counts} who={child ?? "طفلك"} />}

      {/* ── Two things a parent still cares about ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat
          icon={MonitorSmartphone}
          tone="teal"
          value={String(deviceCount)}
          label="جهاز محمي ونشط"
        />
        <StatState stale={stale} hasData={sinceLabel !== null} />
      </div>

      {/* ── Activity over time ── */}
      <Card
        title="نشاط الإنترنت"
        icon={Activity}
        desc={`إجمالي النشاط وما مُنع خلال ${RANGES[range].label}`}
      >
        {insights ? (
          <AreaChart
            times={insights.series.times}
            total={insights.series.total}
            blocked={insights.series.blocked}
          />
        ) : (
          <Empty />
        )}
      </Card>

      {/* ── Protection at work — privacy-first: we never expose what the child
             tried to open or browses. Only reassurance that it's working. ── */}
      <Card
        title={child ? `${child} في أمان` : "طفلك في أمان"}
        icon={ShieldCheck}
        desc="نطمئنك أن الحماية تعمل — دون كشف تفاصيل تصفّحه"
      >
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-linear-to-br from-mint-50 to-teal-50/60 p-6 text-center sm:flex-row sm:gap-6 sm:text-right">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-glow">
            <ShieldCheck className="size-8" />
          </span>
          <div className="min-w-0">
            <div className="text-lg font-extrabold text-brand-800">
              نحمي خصوصية {child ?? "طفلك"}
            </div>
            <p className="mt-1.5 text-sm leading-7 text-ink-600">
              نطمئنك أن الحماية تعمل دون أن نكشف المواقع التي فتحها أو حاول فتحها.
              نكتفي بحمايته وحفظ خصوصيته — فالثقة والحوار أساس التربية.
            </p>
          </div>
        </div>
      </Card>

      {/* ── Devices ── */}
      {(insights?.devices.length ?? 0) > 0 && (
        <Card title="الأجهزة" icon={MonitorSmartphone} desc="الأجهزة التي تستخدم هذه الحماية">
          <BarList
            color="var(--color-mint-400)"
            items={(insights?.devices ?? []).map((d) => ({
              label: d.name,
              sub: d.model,
              value: d.queries,
            }))}
          />
        </Card>
      )}

      {/* ── What you block (summary → settings) ── */}
      <Card
        title={child ? `ما الذي تحجبه عن ${child}؟` : "ما الذي تحجبه؟"}
        icon={ShieldCheck}
        desc="ملخّص حمايتك الحالية — عدّلها في أي وقت"
      >
        {blockedCategories.length > 0 || s.services.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {blockedCategories.map((label) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-bold text-brand-700"
              >
                <ShieldCheck className="size-3.5" />
                {label}
              </span>
            ))}
            {s.services.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-sm font-bold text-teal-700">
                <Ban className="size-3.5" />
                {s.services.length} تطبيق محجوب
              </span>
            )}
            {s.denylist.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-sm font-bold text-ink-600">
                {s.denylist.length} موقع محجوب يدويًا
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-500">
            لم تختر فئات للحجب بعد — افتح الإعدادات لتحديد ما تريد منعه.
          </p>
        )}
        <Link
          href={`/dashboard/profiles/${id}/settings`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-600"
        >
          <SlidersHorizontal className="size-4" />
          تعديل ما يُحجب
        </Link>
      </Card>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────── */

function BackLink() {
  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-500 transition-colors hover:text-brand-600"
    >
      <ArrowRight className="size-4" />
      كل من تحميهم
    </Link>
  );
}

function HeartbeatPill({
  stale,
  sinceLabel,
}: {
  stale: boolean;
  sinceLabel: string | null;
}) {
  if (!sinceLabel) {
    return (
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-ink-400">
        لا يوجد نشاط في هذه الفترة
      </span>
    );
  }
  if (stale) {
    return (
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-amber-700">
        <ShieldAlert className="size-4" />
        آخر نشاط {sinceLabel}
      </span>
    );
  }
  return (
    <span className="mt-1 inline-flex items-center gap-2 text-sm font-bold text-mint-700">
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-400 opacity-75" />
        <span className="relative inline-flex size-2.5 rounded-full bg-mint-500" />
      </span>
      الحماية تعمل • آخر نشاط {sinceLabel}
    </span>
  );
}

function Stat({
  icon: Icon,
  tone,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "brand" | "teal" | "mint";
  value: string;
  label: string;
}) {
  const toneCls =
    tone === "teal"
      ? "bg-teal-50 text-teal-600"
      : tone === "mint"
        ? "bg-mint-100 text-mint-600"
        : "bg-brand-50 text-brand-500";
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <span className={"flex size-11 items-center justify-center rounded-xl " + toneCls}>
        <Icon className="size-6" />
      </span>
      <div className="mt-3 font-latin text-3xl font-extrabold text-brand-800">{value}</div>
      <div className="text-sm font-bold text-ink-500">{label}</div>
    </div>
  );
}

/** The status tile — a plain "protected / check the device" answer. */
function StatState({ stale, hasData }: { stale: boolean; hasData: boolean }) {
  const ok = hasData && !stale;
  return (
    <div
      className={
        "rounded-2xl border p-5 shadow-soft " +
        (ok ? "border-mint-200 bg-mint-50/60" : "border-amber-200 bg-amber-50/60")
      }
    >
      <span
        className={
          "flex size-11 items-center justify-center rounded-xl text-white " +
          (ok ? "bg-mint-500" : "bg-amber-500")
        }
      >
        {ok ? <ShieldCheck className="size-6" /> : <ShieldAlert className="size-6" />}
      </span>
      <div className="mt-3 text-2xl font-extrabold text-brand-800">
        {ok ? "محمي" : "تحقّق من الجهاز"}
      </div>
      <div className="flex items-center gap-1 text-sm font-bold text-ink-500">
        <Clock className="size-3.5" />
        حالة الحماية الآن
      </div>
    </div>
  );
}

function Card({
  title,
  desc,
  icon: Icon,
  children,
}: {
  title: string;
  desc?: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Icon className="size-5" />
        </span>
        <div>
          <h2 className="font-extrabold text-brand-800">{title}</h2>
          {desc && <p className="text-xs text-ink-400">{desc}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Empty() {
  return (
    <div className="flex h-28 items-center justify-center rounded-2xl bg-surface-muted text-sm font-bold text-ink-400">
      لا يوجد نشاط لعرضه بعد
    </div>
  );
}
