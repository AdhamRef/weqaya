import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeft,
  Compass,
  Headset,
  BookOpen,
  SlidersHorizontal,
  Sparkles,
  Layers,
  MonitorSmartphone,
  AppWindow,
  Ban,
  Monitor,
  Laptop,
  Smartphone,
  Wifi,
  EyeOff,
  Bug,
  Swords,
  Dices,
  Heart,
  HeartHandshake,
  Phone,
  Users,
  Gamepad2,
  MonitorPlay,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getProvider } from "@/lib/providers";
import {
  listBeneficiariesWithProfiles,
  type BeneficiaryWithProfiles,
} from "@/lib/assessments";
import { listProfiles } from "@/lib/nextdns-api";
import { BLOCK_LABELS, DEVICE_LABELS } from "@/lib/types";
import type { BlockCategory, Device } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "لوحتي" };

/* Icons per blockable category and per device — for at-a-glance coverage. */
const BLOCK_ICON: Record<BlockCategory, React.ComponentType<{ className?: string }>> = {
  pornography: EyeOff,
  malware: Bug,
  violence: Swords,
  gambling: Dices,
  dating: Heart,
  social: Users,
  gaming: Gamepad2,
  streaming: MonitorPlay,
};

const DEVICE_ICON: Record<Device, React.ComponentType<{ className?: string }>> = {
  windows: Monitor,
  mac: Laptop,
  android: Smartphone,
  iphone: Smartphone,
  router: Wifi,
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const db = getDb();

  const [rows, beneficiaries] = await Promise.all([
    user && db
      ? db.assessment
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 12,
          })
          .catch(() => [])
      : Promise.resolve([]),
    user && db
      ? listBeneficiariesWithProfiles(user.id).catch(() => [])
      : Promise.resolve([]),
  ]);

  const latest = rows[0];
  const activated = rows.some((r) => r.activated);

  // Each saved assessment is a protection "profile" — labelled by its name so a
  // person's several profiles stay distinct.
  const profiles = rows.map((row) => {
    const answers = validateAnswers(row);
    return {
      id: row.id,
      nextDnsId: row.nextDnsId,
      name: row.profileName || getProvider(row.recommendedId)?.name || "توصية",
      provider: getProvider(row.recommendedId),
      token: answers ? encodeAnswers(answers) : null,
      isNextDns: Boolean(row.nextDnsId),
      activated: row.activated,
      matchPercent: row.matchPercent,
      block: (row.block as BlockCategory[]) ?? [],
      devices: (row.devices as Device[]) ?? [],
      appsCount: (row.apps ?? []).length,
      audience: row.audience,
      beneficiaryName: row.beneficiaryName,
      beneficiaryPhone: row.beneficiaryPhone,
    };
  });
  const latestToken = profiles[0]?.token ?? null;

  // Aggregate coverage across every profile — powers the stats strip.
  const deviceSet = new Set<string>();
  const appSet = new Set<string>();
  const blockSet = new Set<string>();
  for (const r of rows) {
    r.devices.forEach((d) => deviceSet.add(d));
    (r.apps ?? []).forEach((a) => appSet.add(a));
    r.block.forEach((b) => blockSet.add(b));
  }

  // Admins (the NextDNS account owner) see *every* profile in the account so
  // they can configure any of them — including ones created directly in NextDNS.
  const nextDnsProfiles = user?.role === "admin" ? await listProfiles() : [];

  const status = activated
    ? {
        tone: "mint" as const,
        badge: "محميّ",
        icon: ShieldCheck,
        title: "أنت محمي 🎉",
        text: "حمايتك مفعّلة على أجهزتك. بيتك الرقمي أكثر أمانًا الآن.",
      }
    : latest
      ? {
          tone: "amber" as const,
          badge: "بانتظار التفعيل",
          icon: ShieldAlert,
          title: "خطوة واحدة تفصلك",
          text: "توصيتك جاهزة — أكمل خطوة التفعيل لتصبح محميًا بالكامل.",
        }
      : {
          tone: "brand" as const,
          badge: "لنبدأ",
          icon: Compass,
          title: "لنبدأ رحلة حمايتك",
          text: "أجب عن بضعة أسئلة سريعة لنوصيك بأفضل حماية لعائلتك.",
        };

  const primary = profiles[0];

  return (
    <div className="space-y-8">
      {/* ── Greeting ─────────────────────────────────── */}
      <div className="animate-fade-up">
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          مرحبًا، {user?.name} 👋
        </h1>
        <p className="mt-1 text-ink-500">هذه نظرة سريعة على حالة حمايتك.</p>
      </div>

      {/* ── Hero status ──────────────────────────────── */}
      <section
        className={
          "animate-fade-up relative overflow-hidden rounded-4xl border p-7 shadow-card sm:p-9 " +
          (status.tone === "mint"
            ? "border-mint-200 bg-aurora"
            : status.tone === "amber"
              ? "border-amber-200 bg-linear-to-br from-amber-50 to-white"
              : "border-brand-100 bg-linear-to-br from-brand-50 to-white")
        }
      >
        <div className="pointer-events-none absolute -top-20 -left-16 size-72 rounded-full bg-mint-300/20 blur-3xl" />
        <div className="relative flex flex-col items-start gap-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span
              className={
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold " +
                (status.tone === "mint"
                  ? "bg-mint-100 text-mint-700"
                  : status.tone === "amber"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-brand-100 text-brand-700")
              }
            >
              <status.icon className="size-3.5" />
              {status.badge}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-brand-800 sm:text-3xl">
              {status.title}
            </h2>
            <p className="mt-2 leading-7 text-ink-600">{status.text}</p>

            <div className="mt-5 flex flex-wrap gap-3">
              {!activated &&
                (latest && latestToken ? (
                  <ButtonLink href={`/activate?a=${latestToken}`} className="group">
                    <ShieldCheck className="size-5" />
                    أكمل التفعيل
                    <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/start" className="group">
                    ابدأ الآن
                    <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                  </ButtonLink>
                ))}
              {activated && latestToken && (
                <ButtonLink
                  href={`/result?a=${latestToken}`}
                  variant="white"
                  className="group"
                >
                  عرض توصيتك
                  <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                </ButtonLink>
              )}
              {primary?.isNextDns && primary.nextDnsId && (
                <ButtonLink
                  href={`/dashboard/profiles/${primary.nextDnsId}`}
                  variant="outline"
                >
                  <SlidersHorizontal className="size-4" />
                  اضبط حمايتك
                </ButtonLink>
              )}
            </div>
          </div>

          {/* Match ring / shield medallion */}
          {primary ? (
            <MatchRing percent={primary.matchPercent} tone={status.tone} />
          ) : (
            <div className="relative hidden size-32 shrink-0 place-items-center sm:grid">
              <span className="absolute inset-0 rounded-full bg-brand-200/40 animate-pulse-ring" />
              <span className="relative grid size-28 place-items-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 text-white shadow-glow">
                <ShieldCheck className="size-12" />
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ── Stats strip ──────────────────────────────── */}
      {profiles.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatTile
            icon={Layers}
            value={profiles.length}
            label="ملفات الحماية"
            tone="brand"
          />
          <StatTile
            icon={MonitorSmartphone}
            value={deviceSet.size}
            label="أجهزة محميّة"
            tone="teal"
          />
          <StatTile
            icon={AppWindow}
            value={appSet.size}
            label="تطبيقات محجوبة"
            tone="mint"
          />
          <StatTile
            icon={Ban}
            value={blockSet.size}
            label="فئات محجوبة"
            tone="brand"
          />
        </div>
      )}

      {/* ── Protection profiles ──────────────────────── */}
      {profiles.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-brand-800">ملفات حمايتك</h2>
            <Link
              href="/start"
              className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 transition-colors hover:text-brand-700"
            >
              <Sparkles className="size-4" />
              ملف جديد
            </Link>
          </div>
          <div className="space-y-4">
            {profiles.map((profile, i) => (
              <ProfileCard key={profile.id} profile={profile} featured={i === 0} />
            ))}
          </div>
        </section>
      )}

      {/* ── People you protect (beneficiaries / affiliates) ── */}
      {beneficiaries.length > 0 && (
        <section>
          <h2 className="mb-1 text-lg font-extrabold text-brand-800">
            الأشخاص الذين تحميهم
          </h2>
          <p className="mb-3 text-sm text-ink-500">
            من جهّزت لهم الحماية — نبقى على تواصل معهم أو معك عند أي تحديث مهم أو خلل.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {beneficiaries.map((b) => (
              <BeneficiaryCard key={b.id} b={b} />
            ))}
          </div>
        </section>
      )}

      {/* ── All NextDNS account profiles (admin/owner) ── */}
      {nextDnsProfiles.length > 0 && (
        <section>
          <h2 className="mb-1 text-lg font-extrabold text-brand-800">
            كل ملفاتك على NextDNS
          </h2>
          <p className="mb-3 text-sm text-ink-500">
            جميع ملفات الحماية في حسابك — اضبط أيًّا منها مباشرة.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {nextDnsProfiles.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/profiles/${p.id}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                    <ShieldCheck className="size-5" />
                  </span>
                  <div>
                    <div className="font-bold text-brand-800">{p.name}</div>
                    <code className="font-latin text-xs text-ink-400">{p.id}</code>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-teal-700">
                  <SlidersHorizontal className="size-4" />
                  اضبط
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Quick actions ────────────────────────────── */}
      <section>
        <h2 className="mb-3 text-lg font-extrabold text-brand-800">إجراءات سريعة</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <ActionCard
            href="/start"
            icon={Compass}
            title="اختبار جديد"
            text="احصل على توصية جديدة بإجابات مختلفة."
          />
          <ActionCard
            href="/help"
            icon={Headset}
            title="اطلب المساعدة"
            text="دع فريقنا يكمل الإعداد نيابةً عنك."
          />
          <ActionCard
            href="/#faq"
            icon={BookOpen}
            title="مركز المساعدة"
            text="أدلة وأسئلة شائعة تجيب عن استفساراتك."
          />
        </div>
      </section>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────── */

function MatchRing({
  percent,
  tone,
}: {
  percent: number;
  tone: "mint" | "amber" | "brand";
}) {
  const pct = Math.max(0, Math.min(100, percent));
  const ringColor =
    tone === "mint"
      ? "var(--color-mint-400)"
      : tone === "amber"
        ? "var(--color-amber-400, #fbbf24)"
        : "var(--color-teal-400)";
  return (
    <div
      className="relative grid size-32 shrink-0 place-items-center rounded-full"
      style={{
        background: `conic-gradient(${ringColor} ${pct * 3.6}deg, var(--color-ink-100) 0deg)`,
      }}
    >
      <div className="grid size-24 place-items-center rounded-full bg-white text-center shadow-soft">
        <div>
          <div className="font-latin text-2xl font-extrabold text-brand-800">
            {pct}%
          </div>
          <div className="text-[11px] font-bold text-ink-400">تطابق</div>
        </div>
      </div>
    </div>
  );
}

function StatTile({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  tone: "brand" | "teal" | "mint";
}) {
  const toneCls =
    tone === "teal"
      ? "bg-teal-50 text-teal-600"
      : tone === "mint"
        ? "bg-mint-100 text-mint-600"
        : "bg-brand-50 text-brand-500";
  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-soft">
      <span className={"flex size-10 items-center justify-center rounded-xl " + toneCls}>
        <Icon className="size-5" />
      </span>
      <div className="mt-3 font-latin text-2xl font-extrabold text-brand-800">
        {value}
      </div>
      <div className="text-sm font-bold text-ink-500">{label}</div>
    </div>
  );
}

function ProfileCard({
  profile,
  featured,
}: {
  profile: {
    id: string;
    nextDnsId: string | null;
    name: string;
    provider: { name: string } | null | undefined;
    token: string | null;
    isNextDns: boolean;
    activated: boolean;
    matchPercent: number;
    block: BlockCategory[];
    devices: Device[];
    appsCount: number;
    audience: string;
    beneficiaryName: string | null;
    beneficiaryPhone: string | null;
  };
  featured?: boolean;
}) {
  const forWhom =
    profile.audience === "someone_else"
      ? "لشخص آخر"
      : profile.audience === "another_family"
        ? "لعائلة أخرى"
        : null;
  return (
    <div
      className={
        "rounded-3xl border bg-white p-5 shadow-soft transition-all hover:shadow-card sm:p-6 " +
        (featured ? "border-teal-200 ring-1 ring-teal-100" : "border-border")
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span
            className={
              "flex size-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-soft " +
              (profile.activated
                ? "bg-linear-to-br from-mint-400 to-teal-500"
                : "bg-linear-to-br from-brand-500 to-teal-400")
            }
          >
            <ShieldCheck className="size-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-brand-800">{profile.name}</span>
              {featured && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-600">
                  الأساسي
                </span>
              )}
              {profile.isNextDns && (
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">
                  حماية مخصّصة
                </span>
              )}
              {forWhom && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700">
                  <HeartHandshake className="size-3" />
                  {forWhom}
                </span>
              )}
              {profile.activated ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-mint-700">
                  <ShieldCheck className="size-3" />
                  مفعّل
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
                  غير مفعّل
                </span>
              )}
            </div>
            {profile.provider && (
              <div className="mt-0.5 text-sm text-ink-400">
                {profile.isNextDns
                  ? `أجهزتك على ملف مخصّص · الراوتر على ${profile.provider.name}`
                  : profile.provider.name}
              </div>
            )}
            {profile.beneficiaryName && (
              <div className="mt-1.5 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-brand-50/70 px-2.5 py-1 text-xs font-bold text-brand-700">
                <span className="inline-flex items-center gap-1">
                  <HeartHandshake className="size-3.5 text-brand-400" />
                  {profile.beneficiaryName}
                </span>
                {profile.beneficiaryPhone && (
                  <span className="inline-flex items-center gap-1 font-latin text-ink-500">
                    <Phone className="size-3.5" />
                    {profile.beneficiaryPhone}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <span className="font-latin text-sm font-extrabold text-teal-600">
          {profile.matchPercent}% تطابق
        </span>
      </div>

      {/* Coverage: devices + blocked categories + apps */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {profile.devices.map((d) => {
          const Ico = DEVICE_ICON[d];
          return (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-bold text-ink-600"
              title={DEVICE_LABELS[d]}
            >
              {Ico && <Ico className="size-3.5 text-brand-400" />}
              {DEVICE_LABELS[d]}
            </span>
          );
        })}
        {profile.block.map((b) => {
          const Ico = BLOCK_ICON[b];
          return (
            <span
              key={b}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600"
            >
              {Ico && <Ico className="size-3.5" />}
              {BLOCK_LABELS[b]}
            </span>
          );
        })}
        {profile.appsCount > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">
            <AppWindow className="size-3.5" />
            {profile.appsCount} تطبيق محجوب
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
        {profile.isNextDns && profile.nextDnsId && (
          <Link
            href={`/dashboard/profiles/${profile.nextDnsId}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-600"
          >
            <SlidersHorizontal className="size-4" />
            الإعدادات
          </Link>
        )}
        {profile.token && (
          <>
            <Link
              href={`/result?a=${profile.token}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-4 py-2 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-100"
            >
              عرض التفاصيل
            </Link>
            {!profile.activated && (
              <Link
                href={`/activate?a=${profile.token}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-600"
              >
                <ShieldCheck className="size-4" />
                التفعيل
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function BeneficiaryCard({ b }: { b: BeneficiaryWithProfiles }) {
  const active = b.profiles.filter((p) => p.activated).length;
  const nextDns = b.profiles.find((p) => p.nextDnsId);
  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-soft">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <HeartHandshake className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-brand-800">{b.name}</span>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-ink-500">
              {b.kind === "family" ? "عائلة" : "شخص"}
            </span>
          </div>
          <div className="mt-0.5 inline-flex items-center gap-1 font-latin text-xs text-ink-400" dir="ltr">
            <Phone className="size-3.5" />
            {b.phone}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-600">
              <Layers className="size-3" />
              {b.profiles.length} ملف
            </span>
            {active > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-100 px-2 py-0.5 text-xs font-bold text-mint-700">
                <ShieldCheck className="size-3" />
                {active} مفعّل
              </span>
            )}
          </div>
        </div>
        {nextDns?.nextDnsId && (
          <Link
            href={`/dashboard/profiles/${nextDns.nextDnsId}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 transition-colors hover:bg-teal-100"
          >
            <SlidersHorizontal className="size-3.5" />
            الإعدادات
          </Link>
        )}
      </div>
    </div>
  );
}

function ActionCard({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-3xl border border-border bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 transition-colors group-hover:bg-brand-500 group-hover:text-white">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 font-extrabold text-brand-800">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-ink-500">{text}</p>
    </Link>
  );
}
