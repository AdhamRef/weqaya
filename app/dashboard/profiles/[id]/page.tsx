import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock, Monitor, SlidersHorizontal, Smartphone, TriangleAlert, Wrench } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getNextDnsSettings } from "./actions";
import { getBlockedCounts, getProfileInsights, getProfilesHealth } from "@/lib/nextdns-api";
import { PARENTAL_CATEGORIES, type EditableSettings } from "@/lib/nextdns-settings";
import { APP_SERVICES } from "@/lib/nextdns";
import type { DeviceCount, Series } from "@/lib/nextdns-analytics";
import { nowMs, timeSince } from "@/lib/protection-status";
import { counted } from "@/components/admin/words";
import { loadHomeMarks } from "@/lib/home-checklist";
import { cairoDay, weekDays } from "@/lib/protected-days";
import { Notice, PageHeader, Panel, btn, num } from "@/components/app-ui/kit";
import { ActivityChart } from "@/components/dashboard/charts";
import {
  REQUESTS,
  audienceLabel,
  cairoDate,
  countOf,
  countWindows,
  lastActivity,
  personName,
  protectionOf,
  safetyOf,
} from "@/components/dashboard/safety";
import { MOOD, SafetyHero, heroBtn } from "@/components/dashboard/safety-hero";
import { waitsLine } from "@/components/dashboard/blocks";
import { CheckNow } from "@/components/dashboard/check-now";
import { HomeChecklist } from "@/components/dashboard/home-checklist";
import { WaitingLine } from "@/components/dashboard/waiting-line";
import { StepList, checkSteps, setupSteps } from "@/components/dashboard/step-list";

export const metadata: Metadata = { title: "تفاصيل الحماية" };

const DAY = 24 * 3_600_000;

export default async function ProfileDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isAdmin = user.role === "admin";

  // Gates access, and gives the settings for the summary below.
  const settingsRes = await getNextDnsSettings(id);
  if (!settingsRes.ok || !settingsRes.settings) {
    return <CantOpen reason={settingsRes.reason} href={`/dashboard/profiles/${id}`} back={isAdmin ? ADMIN_BACK : BACK} />;
  }

  const db = getDb();
  const now = nowMs();
  const [insights, counts, health, row, own, kept, homeMarks] = await Promise.all([
    getProfileInsights(id, "30d").catch(() => null),
    getBlockedCounts(id).catch(() => null),
    getProfilesHealth([id]).then((r) => r[id] ?? null).catch(() => null),
    db
      ? db.assessment
          .findFirst({ where: isAdmin ? { nextDnsId: id } : { nextDnsId: id, userId: user.id }, include: { user: { select: { name: true } } } })
          .catch(() => null)
      : null,
    db ? db.assessment.count({ where: { userId: user.id, nextDnsId: { not: null } } }).catch(() => 2) : 2,
    db ? db.protectedDays.findMany({ where: isAdmin ? { nextDnsId: id } : { nextDnsId: id, userId: user.id } }).catch(() => []) : [],
    loadHomeMarks(id).catch(() => null),
  ]);
  const days = kept.find((d) => d.userId === row?.userId);

  const mine = row?.userId === user.id;
  const back = isAdmin && !mine ? ADMIN_BACK : own > 1 || isAdmin ? BACK : undefined;
  const owner = row && !mine ? row.user?.name : undefined;
  const label = row?.profileName?.trim();
  const name = row?.beneficiaryName?.trim() || label || owner || (row ? personName(row) : settingsRes.name) || "الحماية";
  const answers = row && mine ? validateAnswers(row) : null;
  const installHref = answers ? `/activate?a=${encodeAnswers(answers)}` : null;
  const settingsHref = `/dashboard/profiles/${id}/settings`;

  const safety = safetyOf({ nextDnsId: id, activated: row?.activated ?? false }, health, now);
  const windows = countWindows(counts, health);
  const started = safety !== "setup" && safety !== "waiting";
  // The figures come without saying whether loading them failed. Activity somewhere
  // else means an empty answer here is a failure, not a quiet month.
  const expectsActivity = !health || health.queries > 0 || (windows.month ?? 1) > 0;

  const since = timeSince(health?.lastSeen ?? null, now);
  const install = (label: string) =>
    installHref && (
      <Link href={installHref} className={heroBtn}>
        {label}
        <ArrowLeft className="size-4.5" />
      </Link>
    );
  const hero = {
    working: { title: "الحماية تعمل", text: `${lastActivity(safety, health, now)}.`, action: null },
    quiet: {
      title: `لا نرى نشاطًا ${since ?? ""}`,
      text: "قد يكون الجهاز مغلقًا، أو توقفت الحماية عليه. ثلاث خطوات تعرّفك.",
      action: null,
    },
    waiting: {
      title: "في انتظار أول نشاط",
      text: "اكتمل التركيب، ولم يصلنا نشاط من الجهاز بعد.",
      action: null,
    },
    setup: {
      title: "بقي تركيب الحماية",
      text: "اخترت ما تريد حجبه، وبقي أن تركّبها على الجهاز. لا يُحجب شيء قبل ذلك.",
      action: install("أكمل التركيب"),
    },
    unknown: {
      title: "تعذّر معرفة الحالة الآن",
      text: "لم نستطع قراءة النشاط. هذا لا يعني أن الحماية توقفت.",
      action: <a href={`/dashboard/profiles/${id}`} className={heroBtn}>حدّث الصفحة</a>,
    },
    untracked: { title: "تم التركيب", text: "", action: null },
  }[safety];

  const needsCheck = safety === "quiet" || safety === "waiting";
  const reinstall = installHref && (
    <Link href={installHref} className={btn("outline", "w-full sm:w-auto")}>
      <Wrench className="size-4.5" />
      {safety === "quiet" ? "أعد التركيب" : "راجع خطوات التركيب"}
    </Link>
  );
  const waiting = waitsLine(settingsRes.blockWaits ?? []);

  const detail = [
    owner ? `حساب ${owner}` : row && audienceLabel(row.audience),
    label && label !== name ? label : null,
  ]
    .filter(Boolean)
    .join("، ");

  return (
    <>
      <PageHeader title={protectionOf(name)} desc={detail || undefined} back={back}>
        <Link href={settingsHref} className={btn(hero.action || needsCheck ? "outline" : "primary")}>
          <SlidersHorizontal className="size-4.5" />
          الإعدادات
        </Link>
        {installHref && !hero.action && !needsCheck && (
          <Link href={installHref} className={btn("outline")}>
            <Wrench className="size-4.5" />
            خطوات التركيب
          </Link>
        )}
      </PageHeader>

      <div className="space-y-5 sm:space-y-6">
        <SafetyHero mood={MOOD[safety]} title={hero.title} action={hero.action} counts={started ? windows : undefined}>
          {hero.text}
        </SafetyHero>

        {days && (
          <Panel>
            <p className="text-xl font-extrabold text-brand-800">أيام الحماية: {counted(days.total, DAYS)}</p>
            <p className="mt-1 leading-7 text-ink-700">
              عملت على الموبايل {weekLine(weekDays(days, cairoDay(now)))} في آخر ٧ أيام. لو توقفت، يقف العدّ ولا يضيع منه شيء.
            </p>
          </Panel>
        )}

        {waiting && <WaitingLine text={waiting} href={settingsHref} />}

        {safety === "quiet" && (
          <div id="check" className="scroll-mt-20 lg:scroll-mt-6">
            <Panel title="تحقّق من الجهاز">
              <StepList steps={checkSteps(<CheckNow />, reinstall)} />
            </Panel>
          </div>
        )}

        {!started && (
          <div id="check" className="scroll-mt-20 lg:scroll-mt-6">
            <Panel title="ما بقي حتى تعمل الحماية">
              <StepList
                steps={setupSteps(
                  safety === "setup" ? "install" : "activity",
                  safety === "waiting" && (
                    <>
                      <CheckNow />
                      {reinstall && <div className="mt-2.5">{reinstall}</div>}
                    </>
                  ),
                )}
              />
            </Panel>
          </div>
        )}

        {/* The ticks are the owner's own word, so nobody else gets to set them. */}
        {mine && <HomeChecklist nextDnsId={id} marks={homeMarks} guidesHref={installHref} />}

        <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          {started && (
            <div className="min-w-0 space-y-5 sm:space-y-6">
              <Panel title="النشاط في آخر ٣٠ يومًا">
                <Activity series={insights?.series} now={now} expectsActivity={expectsActivity} />
              </Panel>
              <Panel title="الأجهزة" desc="الأكثر نشاطًا على هذه الحماية في آخر ٣٠ يومًا." flush>
                <Devices devices={insights?.devices ?? []} total={insights?.totals.queries ?? 0} expectsActivity={expectsActivity} />
              </Panel>
            </div>
          )}
          <div className={started ? "min-w-0 space-y-5 sm:space-y-6" : "contents"}>
            <Panel title="ما يُحجب">
              <Blocked settings={settingsRes.settings} />
              <Link href={settingsHref} className={btn("outline", "mt-5 w-full")}>
                غيّر ما يُحجب
              </Link>
            </Panel>
            <Panel title="الخصوصية">
              <p className="text-sm leading-7 text-ink-700">
                لا نعرض هنا المواقع التي فُتحت. لكن خدمة الحجب تعالج أسماء المواقع لتعمل، وتحتفظ بسجل لها.{" "}
                <Link href="/privacy" className="font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800">
                  سياسة الخصوصية
                </Link>
              </p>
              {started && (
                <p className="mt-3 text-sm leading-7 text-ink-700">
                  الطلبات الموقوفة تشمل ما ترسله التطبيقات والمواقع من نفسها، فالرقم لا يعني أن أحدًا حاول فتح شيء.
                </p>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

const DAYS = { one: "يوم واحد", two: "يومان", few: "أيام", many: "يومًا" };
const weekLine = (n: number) => (n === 0 ? "صفر أيام" : n === 7 ? "كل يوم" : counted(n, { ...DAYS, one: "يومًا واحدًا", two: "يومين" }));

const BACK = { href: "/dashboard", label: "حماياتي" };
const ADMIN_BACK = { href: "/admin/profiles", label: "ملفات الحماية" };

function CantOpen({ reason, href, back }: { reason?: string; href: string; back: typeof BACK }) {
  const temporary = reason === "load-failed" || reason === "not-configured";
  return (
    <>
      <PageHeader title="تفاصيل الحماية" back={back} />
      <Notice
        tone="wait"
        icon={temporary ? TriangleAlert : Lock}
        title={temporary ? "تعذّر تحميل هذه الحماية الآن" : "لا يمكنك فتح هذه الحماية"}
        action={
          <>
            {temporary && (
              <a href={href} className={btn("outline")}>
                حاول مرة أخرى
              </a>
            )}
            <Link href="/help" className={btn("outline")}>
              اطلب المساعدة
            </Link>
          </>
        }
      >
        {temporary
          ? "المشكلة عندنا، وليست في الأجهزة. ما ركّبته عليها لم يتغيّر."
          : "قد يكون الرابط غير صحيح، أو أنها تخص حسابًا آخر."}
      </Notice>
    </>
  );
}

function Activity({ series, now, expectsActivity }: { series?: Series; now: number; expectsActivity: boolean }) {
  const n = series?.total.length ?? 0;
  if (!series || n === 0) return <Missing failed={!series || expectsActivity} />;

  const days = series.total.map((total, i) => {
    const t = Date.parse(series.times[i] ?? "");
    return {
      label: cairoDate(Number.isNaN(t) ? now - (n - 1 - i) * DAY : t),
      total,
      blocked: series.blocked[i] ?? 0,
    };
  });
  const active = days.filter((d) => d.total > 0).length;
  if (active === 0) return <Missing failed={expectsActivity} />;
  const top = days.reduce((a, b) => (b.blocked > a.blocked ? b : a));
  const stopped = top.blocked > 0 ? `أكثر يوم أوقفنا فيه طلبات كان ${top.label}: ${countOf(top.blocked, REQUESTS)}.` : "لم نوقف أي طلب.";
  const summary =
    active === n ? `رأينا نشاطًا كل يوم. ${stopped}` : `رأينا نشاطًا في ${num(active)} من ${num(n)} يومًا. ${stopped}`;
  return <ActivityChart days={days} summary={summary} />;
}

function Devices({ devices, total, expectsActivity }: { devices: DeviceCount[]; total: number; expectsActivity: boolean }) {
  if (devices.length === 0) {
    return (
      <div className="px-5 pb-5">
        <Missing failed={expectsActivity} />
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border border-t border-border">
      {devices.map((d) => {
        const Icon = /windows|mac|pc|laptop/i.test(`${d.model ?? ""} ${d.name}`) ? Monitor : Smartphone;
        const share = total > 0 ? Math.min(100, Math.round((d.queries / total) * 100)) : null;
        return (
          <li key={d.id} className="flex items-center gap-3.5 px-5 py-3.5">
            <Icon className="size-5 shrink-0 text-ink-500" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 truncate font-bold text-brand-800">
                  <bdi>{d.name}</bdi>
                  {d.model && (
                    <span className="ms-2 text-sm font-normal text-ink-500">
                      <bdi>{d.model}</bdi>
                    </span>
                  )}
                </p>
                {share !== null && (
                  <span className="shrink-0 text-sm text-ink-600">{share < 1 ? "أقل من ١٪" : `${num(share)}٪`} من النشاط</span>
                )}
              </div>
              {share !== null && (
                <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-teal-400" style={{ width: `${share}%` }} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Missing({ failed }: { failed: boolean }) {
  return (
    <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm leading-6 text-ink-600">
      {failed ? "تعذّر تحميل هذه الأرقام الآن. حدّث الصفحة بعد قليل." : "لا يوجد نشاط في آخر ٣٠ يومًا."}
    </p>
  );
}

function Blocked({ settings: s }: { settings: EditableSettings }) {
  const apps = APP_SERVICES.filter((a) => s.services.includes(a.id)).map((a) => a.label);
  const groups = [
    { title: "المحتوى", items: PARENTAL_CATEGORIES.filter((c) => s.categories.includes(c.id)).map((c) => c.label), ltr: false },
    { title: "التطبيقات", items: apps, ltr: true },
    { title: "مواقع مضافة", items: s.denylist, ltr: true },
  ];
  return (
    <dl className="space-y-4">
      {groups.map(({ title, items, ltr }) => (
        <div key={title}>
          <dt className="text-sm font-bold text-ink-600">{title}</dt>
          <dd className="mt-1.5 flex flex-wrap gap-1.5">
            {items.slice(0, 8).map((x) => (
              <span key={x} dir={ltr ? "ltr" : undefined} className="max-w-full truncate rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-bold text-brand-700">
                {x}
              </span>
            ))}
            {items.length > 8 && <span className="px-1 py-1 text-sm text-ink-600">و{num(items.length - 8)} غيرها</span>}
            {items.length === 0 && <span className="text-sm text-ink-600">لا شيء بعد</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
