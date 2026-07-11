import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  Compass,
  Headset,
  SlidersHorizontal,
  Plus,
  ArrowLeft,
  HeartHandshake,
  Users,
  MonitorSmartphone,
  LayoutDashboard,
  ShieldOff,
  ShieldCog,
  Cog,
  Settings,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getProvider } from "@/lib/providers";
import { getProfilesHealth, getBlockedCountsForProfiles } from "@/lib/nextdns-api";
import {
  classifyProtection,
  timeSince,
  formatCount,
  nowMs,
  type ProtectionState,
  type ProfileHealth,
} from "@/lib/protection-status";
import type { BlockedCounts } from "@/lib/nextdns-analytics";
import type { Device } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";
import { ProtectedHero } from "@/components/dashboard/protected-hero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "حسابي" };

interface DashProfile {
  id: string;
  nextDnsId: string | null;
  name: string;
  token: string | null;
  isNextDns: boolean;
  activated: boolean;
  audience: string;
  state: ProtectionState;
  blocked: number;
  /** All-time harmful attempts blocked, when analytics are available. */
  protectedAll: number | null;
  /** Harmful attempts blocked today (falls back to the 24h health figure). */
  protectedToday: number;
  lastSeenLabel: string | null;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const db = getDb();
  const now = nowMs();

  const rows =
    user && db
      ? await db.assessment
          .findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
            take: 12,
          })
          .catch(() => [])
      : [];

  const latest = rows[0];

  // One protection profile → open its dashboard straight away. With several, this
  // page stays as the chooser. (Admins keep the overview to see every profile.)
  if (user && user.role !== "admin" && rows.length === 1 && rows[0].nextDnsId) {
    redirect(`/dashboard/profiles/${rows[0].nextDnsId}`);
  }

  // Live heartbeat for every profile that has a NextDNS id (parallel, graceful).
  const nextDnsIds = rows
    .map((r) => r.nextDnsId)
    .filter((x): x is string => Boolean(x));
  const [health, blockedCounts]: [
    Record<string, ProfileHealth | null>,
    Record<string, BlockedCounts | null>,
  ] =
    user && nextDnsIds.length > 0
      ? await Promise.all([
          getProfilesHealth(nextDnsIds).catch(() => ({})),
          getBlockedCountsForProfiles(nextDnsIds).catch(() => ({})),
        ])
      : [{}, {}];

  const profiles: DashProfile[] = rows.map((row) => {
    const answers = validateAnswers(row);
    const h = row.nextDnsId ? health[row.nextDnsId] ?? null : null;
    const counts = row.nextDnsId ? blockedCounts[row.nextDnsId] ?? null : null;
    return {
      id: row.id,
      nextDnsId: row.nextDnsId,
      name: row.profileName || getProvider(row.recommendedId)?.name || "الحماية",
      token: answers ? encodeAnswers(answers) : null,
      isNextDns: Boolean(row.nextDnsId),
      activated: row.activated,
      audience: row.audience,
      state: classifyProtection(h, row.activated, now),
      blocked: h?.blocked ?? 0,
      protectedAll: counts ? counts.all : null,
      protectedToday: counts ? counts.day : h?.blocked ?? 0,
      lastSeenLabel: timeSince(h?.lastSeen ?? null, now),
    };
  });
  const latestToken = profiles[0]?.token ?? null;

  // "Activated" for the banner means either setup was recorded OR we can see the
  // protection actually working — live DNS traffic proves it regardless of the flag.
  const activated = profiles.some((p) => p.activated || p.state === "active");

  // Aggregate numbers for the compact stats row.
  const deviceSet = new Set<string>();
  for (const r of rows) {
    (r.devices as Device[]).forEach((d) => deviceSet.add(d));
  }
  let totalBlocked = 0;
  const hasLiveData = Object.values(health).some((h) => h !== null);
  for (const id of new Set(nextDnsIds)) {
    const h = health[id];
    if (h) totalBlocked += h.blocked;
  }

  // Headline "how many times we protected them" — summed across every child.
  const protectedTotals: BlockedCounts = { day: 0, week: 0, month: 0, all: 0 };
  let hasProtectedData = false;
  for (const id of new Set(nextDnsIds)) {
    const c = blockedCounts[id];
    if (!c) continue;
    hasProtectedData = true;
    protectedTotals.day += c.day;
    protectedTotals.week += c.week;
    protectedTotals.month += c.month;
    protectedTotals.all += c.all;
  }

  const attention = profiles.find(
    (p) => p.state === "stale" || p.state === "silent",
  );

  // ── One honest status line for the slim banner. ──
  const banner = !latest
    ? {
        tone: "brand" as const,
        icon: Compass,
        title: "لنبدأ بحماية من تحب",
        text: "أجب عن أسئلة سريعة لتجهيز الحماية المناسبة.",
        cta: { href: "/start", label: "ابدأ الآن" },
      }
    : !activated
      ? {
          tone: "amber" as const,
          icon: ShieldAlert,
          title: "خطوة واحدة تفصلك",
          text: "أكمل التركيب على جهاز طفلك لتصبح الحماية فعّالة.",
          cta: latestToken
            ? { href: `/activate?a=${latestToken}`, label: "أكمل التركيب" }
            : { href: "/start", label: "ابدأ الآن" },
        }
      : attention
        ? {
            tone: "amber" as const,
            icon: ShieldAlert,
            title: `تحقّق من حماية ${attention.name}`,
            text:
              attention.state === "stale" && attention.lastSeenLabel
                ? `آخر نشاط ${attention.lastSeenLabel} ,قد يكون الجهاز مغلقًا أو أُوقفت الحماية عليه.`
                : "لم نرصد نشاطًا بعد, تأكّد من إكمال التركيب على جهازه.",
            cta: attention.token
              ? { href: `/activate?a=${attention.token}`, label: "افحص الإعداد" }
              : null,
          }
        : {
            tone: "mint" as const,
            icon: ShieldCheck,
            title: "الجميع محميّون 🎉",
            text: hasLiveData
              ? `جميع الحمايات تعمل, حجبنا ${formatCount(totalBlocked)} محتوي ضار اليوم.`
              : "جميع الحمايات مفعّلة على الأجهزة .",
            cta: null,
          };

  const bannerBg =
    banner.tone === "mint"
      ? "border-mint-200 bg-mint-50/60"
      : banner.tone === "amber"
        ? "border-amber-200 bg-amber-50/70"
        : "border-brand-200 bg-brand-50/60";
  const bannerIconBg =
    banner.tone === "mint"
      ? "bg-mint-500"
      : banner.tone === "amber"
        ? "bg-amber-500"
        : "bg-brand-500";

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* ── Greeting ── */}
      <div className="animate-fade-up">
        <h1 className="text-xl font-extrabold text-brand-800 sm:text-2xl">
          مرحبًا، {user?.name} 👋
        </h1>
        <p className="text-sm text-ink-500">تابع حماية من تحب من مكان واحد.</p>
      </div>

      {/* ── Headline: how many times we protected them from harmful content ── */}
      {hasProtectedData && <ProtectedHero counts={protectedTotals} />}

      {/* ── Slim status banner ── */}
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between",
          bannerBg,
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl text-white shadow-soft",
              bannerIconBg,
            )}
          >
            <banner.icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-extrabold text-brand-800">{banner.title}</p>
            <p className="mt-0.5 text-sm leading-6 text-ink-600">{banner.text}</p>
          </div>
        </div>
        {banner.cta && (
          <ButtonLink href={banner.cta.href} className="group shrink-0" size="sm">
            {banner.cta.label}
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          </ButtonLink>
        )}
      </div>

      {/* ── Compact stats ── */}
      {profiles.length > 0 && (
        <div className="grid grid-cols-2 divide-x divide-x-reverse divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <Stat icon={Users} value={profiles.length} label="من تحميهم" />
          <Stat icon={MonitorSmartphone} value={deviceSet.size} label="أجهزة" />
        </div>
      )}

      {/* ── Children ── */}
      {profiles.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-brand-800">حماياتك</h2>
            <Link
              href="/start"
              className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 transition-colors hover:text-brand-700"
            >
              <Plus className="size-4" />
              أضف حماية
            </Link>
          </div>
          <div className="space-y-2.5">
            {profiles.map((p) => (
              <ProfileRow key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}

      {/* ── Help ── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
            <Headset className="size-5" />
          </span>
          <div>
            <p className="font-bold text-brand-800">تحتاج مساعدة؟</p>
            <p className="text-sm text-ink-500">دع فريقنا يكمل الإعداد أو يجيب أسئلتك.</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href="/help"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-600"
          >
            اطلب المساعدة
          </Link>
          <Link
            href="/#faq"
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-ink-100"
          >
            الأسئلة الشائعة
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ── Pieces ───────────────────────────────────────── */

function Stat({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number | string;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center px-2 py-3.5 text-center">
      <Icon className="size-4 text-brand-400" />
      <div className="mt-1 font-latin text-xl font-extrabold text-brand-800">
        {value}
      </div>
      <div className="text-xs font-bold text-ink-500">{label}</div>
    </div>
  );
}

/** A child card: identity + status on top, then three clear actions —
 *  open the protection dashboard, edit settings, and set up all devices. */
function ProfileRow({ profile }: { profile: DashProfile }) {
  const activateHref = profile.token ? `/activate?a=${profile.token}` : null;
  const dashHref = profile.nextDnsId
    ? `/dashboard/profiles/${profile.nextDnsId}`
    : null;
  const settingsHref = profile.nextDnsId
    ? `/dashboard/profiles/${profile.nextDnsId}/settings`
    : null;

  // Live DNS traffic counts as activated even if the flag was never written.
  const effectivelyActive = profile.activated || profile.state === "active";
  const needsSetup = !effectivelyActive;

  const forWhom =
    profile.audience === "someone_else"
      ? "لشخص آخر"
      : profile.audience === "another_family"
        ? "لعائلة أخرى"
        : null;

  const status = statusFor(profile);
  const isActive = profile.state === "active";
  const avatarBg = isActive
    ? "from-mint-400 to-teal-500"
    : profile.state === "stale"
      ? "from-amber-400 to-amber-500"
      : "from-brand-500 to-teal-400";
  const avatarRing = isActive
    ? "ring-2 ring-mint-200"
    : profile.state === "stale"
      ? "ring-2 ring-amber-200"
      : "ring-1 ring-border";

  // The reassurance figure: how many harmful attempts we've blocked for this
  // child. Prefer all-time analytics; fall back to the live 24h count.
  const protectedNum = profile.protectedAll ?? profile.blocked;

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card",
        profile.state === "stale" || (needsSetup && profile.token)
          ? "border-amber-200"
          : isActive
            ? "border-mint-100"
            : "border-border",
      )}
    >
      {/* Soft ambient glow — only for live, protecting profiles. */}
      {isActive && (
        <div className="pointer-events-none absolute -left-10 -top-12 size-32 rounded-full bg-mint-200/25 blur-3xl" />
      )}

      {/* Identity + status, with the reassurance figure inline. */}
      <div className="relative flex items-center gap-3">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-soft",
            avatarBg,
            avatarRing,
          )}
        >
          <ShieldCheck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-extrabold text-brand-800">
              {profile.name}
            </span>
            {forWhom && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand-600">
                <HeartHandshake className="size-3" />
                {forWhom}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="relative flex size-2 shrink-0">
              {isActive && (
                <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-mint-400" />
              )}
              <span
                className={cn(
                  "relative inline-flex size-2 rounded-full",
                  status.dot,
                )}
              />
            </span>
            <span className={cn("truncate text-sm font-bold", status.textCls)}>
              {status.text}
            </span>
          </div>
        </div>

        {/* One glanceable number: harmful attempts blocked. */}
        {!needsSetup && protectedNum > 0 && (
          <div className="shrink-0 text-center leading-none">
            <div className="font-latin text-2xl font-extrabold text-mint-600 sm:text-3xl">
              {formatCount(protectedNum)}
            </div>
            <div className="mt-1 text-[10px] font-bold text-ink-400">
              محتوي ضار حجب
            </div>
          </div>
        )}
        {!needsSetup && protectedNum === 0 && isActive && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mint-50 px-2.5 py-1 text-[11px] font-bold text-mint-600 ring-1 ring-mint-100">
            <ShieldCheck className="size-3" />
            آمن
          </span>
        )}
      </div>

      {/* Actions — الإعدادات leads. */}
      <div className="relative mt-4 grid grid-cols-3 gap-2">
        <ProfileAction
          href={settingsHref}
          icon={Settings}
          label="تعديل"
          primary
        />
        <ProfileAction
          href={dashHref}
          icon={LayoutDashboard}
          label="إحصائيات"
        />
        <ProfileAction
          href={activateHref}
          icon={MonitorSmartphone}
          label={needsSetup ? "التركيب" : "التركيب"}
        />
      </div>
    </div>
  );
}

/** One action button in a child card. Renders disabled (non-clickable) when its
 *  destination isn't available yet (e.g. no profile id before setup). */
function ProfileAction({
  href,
  icon: Icon,
  label,
  primary,
}: {
  href: string | null;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  primary?: boolean;
}) {
  const cls = cn(
    "inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition-colors sm:text-sm",
    !href
      ? "cursor-not-allowed bg-surface-muted text-ink-300"
      : primary
        ? "bg-mint-600 hover:bg-mint-500 text-white"
        : "border-2 hover:bg-brand-50/50 border-border bg-white text-brand-700 hover:border-brand-200",
  );
  const inner = (
    <>
      <Icon className="size-4 shrink-0" />
      {label}
    </>
  );
  if (!href)
    return (
      <span className={cls} aria-disabled>
        {inner}
      </span>
    );
  return (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** The single-line status shown under a child's name. */
function statusFor(p: DashProfile): {
  dot: string;
  text: string;
  textCls: string;
} {
  switch (p.state) {
    case "active":
      // Live DNS traffic — the surest sign it's working, flag or no flag.
      return {
        dot: "bg-mint-500",
        text: `تعمل الآن • آخر نشاط ${p.lastSeenLabel ?? "الآن"}`,
        textCls: "text-mint-700",
      };
    case "stale":
      return {
        dot: "bg-amber-400",
        text: "تحقّق من الجهاز",
        textCls: "text-amber-700",
      };
    case "silent":
      // Setup completed, waiting for the first query to arrive.
      return {
        dot: "bg-brand-400",
        text: "تم التركيب • بانتظار أول نشاط",
        textCls: "text-brand-600",
      };
    default:
      // No live traffic and no completed setup: lean on the flag for the copy.
      return p.activated
        ? { dot: "bg-mint-500", text: "مفعّلة", textCls: "text-mint-700" }
        : {
            dot: "bg-amber-400",
            text: "غير مفعّلة بعد",
            textCls: "text-amber-700",
          };
  }
}
