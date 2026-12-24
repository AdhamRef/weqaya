import type { Metadata } from "next";
import Link from "next/link";
import { VolunteerStrip } from "@/components/volunteer/volunteer-section";
import { redirect } from "next/navigation";
import { ArrowLeft, Headset, Plus, TriangleAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { validateAnswers, encodeAnswers } from "@/lib/answers";
import { getProfilesHealth, getBlockedCountsForProfiles } from "@/lib/nextdns-api";
import type { BlockedCounts } from "@/lib/nextdns-analytics";
import { waitLeft, type BlockKey, type BlockWait } from "@/lib/block-wait";
import { nowMs, timeSince, type ProfileHealth } from "@/lib/protection-status";
import { Avatar, Notice, PageHeader, Panel, Pill, btn, num } from "@/components/app-ui/kit";
import {
  REQUESTS,
  SAFETY,
  URGENCY,
  addWindows,
  audienceLabel,
  countOf,
  countWindows,
  lastActivity,
  personName,
  protectionOf,
  safetyOf,
  type CountWindows,
  type Safety,
} from "@/components/dashboard/safety";
import { MOOD, SafetyHero, heroBtn } from "@/components/dashboard/safety-hero";
import { waitsLine } from "@/components/dashboard/blocks";
import { WaitingLine } from "@/components/dashboard/waiting-line";
import { StepList, setupSteps } from "@/components/dashboard/step-list";

export const metadata: Metadata = { title: "حماياتي" };

interface Person {
  id: string;
  name: string;
  /** Who it's for, and the protection's own name when that says more. */
  detail: string;
  safety: Safety;
  activity: string;
  since: string | null;
  counts: CountWindows;
  detailsHref: string | null;
  settingsHref: string | null;
  installHref: string | null;
  /** A requested block-off, in a line. */
  waiting: string | null;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const db = getDb();

  // null: couldn't be read. That must never look like an account with nothing in it.
  const rows = db
    ? await db.assessment
        .findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 })
        .catch(() => null)
    : null;

  // A single protection opens straight away; this page is for several. Admins keep it.
  if (user.role !== "admin" && rows?.length === 1 && rows[0].nextDnsId) {
    redirect(`/dashboard/profiles/${rows[0].nextDnsId}`);
  }

  if (!rows) {
    return (
      <>
        <PageHeader title="حماياتي" />
        <Notice
          tone="wait"
          icon={TriangleAlert}
          title="تعذّر تحميل حماياتك الآن"
          action={<a href="/dashboard" className={btn("outline")}>حاول مرة أخرى</a>}
        >
          المشكلة في الصفحة، وليست في الحماية. ما ركّبته على الأجهزة لم يتغيّر.
        </Notice>
      </>
    );
  }
  if (rows.length === 0) return <FirstVisit name={user.name} />;

  const now = nowMs();
  const ids = rows.flatMap((r) => (r.nextDnsId ? [r.nextDnsId] : []));
  const [health, counts, requests] = await Promise.all([
    getProfilesHealth(ids).catch((): Record<string, ProfileHealth | null> => ({})),
    getBlockedCountsForProfiles(ids).catch((): Record<string, BlockedCounts | null> => ({})),
    // Nothing waits for admins. A request for a block that has since gone off is
    // cleared the next time its settings are read.
    db && user.role !== "admin" ? db.blockRequest.findMany({ where: { nextDnsId: { in: ids } } }).catch(() => []) : [],
  ]);
  const waitsOf = (id: string): BlockWait[] =>
    requests
      .filter((r) => r.nextDnsId === id)
      .flatMap((r) => {
        const leftMs = waitLeft(r.requestedAt, now);
        return leftMs === null ? [] : [{ block: r.block as BlockKey, leftMs }];
      });

  const people = rows
    .map((row): Person => {
      const h = (row.nextDnsId && health[row.nextDnsId]) || null;
      const answers = validateAnswers(row);
      const name = personName(row);
      const label = row.profileName?.trim();
      const safety = safetyOf(row, h, now);
      return {
        id: row.id,
        name,
        detail: [audienceLabel(row.audience), label && label !== name ? label : null].filter(Boolean).join("، "),
        safety,
        activity: lastActivity(safety, h, now),
        since: timeSince(h?.lastSeen ?? null, now),
        counts: countWindows((row.nextDnsId && counts[row.nextDnsId]) || null, h),
        detailsHref: row.nextDnsId ? `/dashboard/profiles/${row.nextDnsId}` : null,
        settingsHref: row.nextDnsId ? `/dashboard/profiles/${row.nextDnsId}/settings` : null,
        installHref: answers ? `/activate?a=${encodeAnswers(answers)}` : null,
        waiting: row.nextDnsId ? waitsLine(waitsOf(row.nextDnsId)) : null,
      };
    })
    .sort((a, b) => URGENCY[a.safety] - URGENCY[b.safety]);

  const first = people[0];
  const working = people.filter((p) => p.safety === "working").length;
  // Nothing has ever run yet: show the path instead of zeros.
  const starting = people.every((p) => p.safety === "setup" || p.safety === "waiting");
  const tracked = people.filter((p) => p.detailsHref).map((p) => p.counts);

  return (
    <>
      <PageHeader title="حماياتي">
        <Link href="/start" className={btn("outline")}>
          <Plus className="size-4.5" />
          أضف حماية
        </Link>
      </PageHeader>

      <div className="space-y-5 sm:space-y-6">
        <Overview
          first={first}
          total={people.length}
          working={working}
          today={starting || tracked.length === 0 ? undefined : addWindows(tracked).day}
        />

        {starting && (
          <Panel title="ما بقي حتى تعمل الحماية">
            <StepList steps={setupSteps(first.safety === "setup" ? "install" : "activity")} />
            <HelpLine />
          </Panel>
        )}

        <Panel title="من تحميهم" flush>
          <ul className="divide-y divide-border border-t border-border">
            {people.map((p) => (
              <PersonRow key={p.id} person={p} />
            ))}
          </ul>
        </Panel>

        {/* Asked for only once protection has done something for them. */}
        {working > 0 && <VolunteerStrip />}
      </div>
    </>
  );
}

/** «Is everyone safe?» in words, then the one next step. */
function Overview({ first, total, working, today }: { first: Person; total: number; working: number; today?: number | null }) {
  const eyebrow = total > 1 && working < total ? `${num(working)} من ${num(total)} تعمل الآن` : undefined;
  const install = (label: string) =>
    first.installHref && (
      <Link href={first.installHref} className={heroBtn}>
        {label}
        <ArrowLeft className="size-4.5" />
      </Link>
    );
  const check = first.detailsHref && (
    <Link href={`${first.detailsHref}#check`} className={heroBtn}>
      تحقّق من الجهاز
      <ArrowLeft className="size-4.5" />
    </Link>
  );
  const base = { mood: MOOD[first.safety], eyebrow, today };

  switch (first.safety) {
    case "quiet":
      return (
        <SafetyHero {...base} title={`${protectionOf(first.name)} تحتاج نظرة`} action={check}>
          لم نرَ نشاطًا منها {first.since}. قد يكون الجهاز مغلقًا، أو توقفت الحماية.
        </SafetyHero>
      );
    case "setup":
      return (
        <SafetyHero {...base} title={`أكمل تركيب ${protectionOf(first.name)}`} action={install("أكمل التركيب")}>
          اخترت ما تريد حجبه، وبقي أن تركّبها على الجهاز. لا يُحجب شيء قبل ذلك.
        </SafetyHero>
      );
    case "waiting":
      return (
        <SafetyHero {...base} title={`${protectionOf(first.name)}: في انتظار أول نشاط`} action={check}>
          افتح أي موقع من الجهاز نفسه، ثم تحقّق من وصول النشاط.
        </SafetyHero>
      );
    case "unknown":
      return (
        <SafetyHero {...base} eyebrow={undefined} title="تعذّر معرفة الحالة الآن" action={<a href="/dashboard" className={heroBtn}>حدّث الصفحة</a>}>
          لم نستطع قراءة النشاط. هذا لا يعني أن الحماية توقفت.
        </SafetyHero>
      );
    case "untracked":
      return (
        <SafetyHero {...base} title="تم التركيب">
          بعض حماياتك لا نستطيع متابعة نشاطها من هنا.
        </SafetyHero>
      );
    default:
      return (
        <SafetyHero {...base} title={total > 1 ? "كل الحمايات تعمل" : "الحماية تعمل"}>
          {total > 1 ? "رأينا نشاطًا من كل واحدة منها خلال آخر ٢٤ ساعة." : `${first.activity}.`}
        </SafetyHero>
      );
  }
}

function PersonRow({ person: p }: { person: Person }) {
  const state = SAFETY[p.safety];
  const details = p.detailsHref && { href: p.detailsHref, label: "التفاصيل" };
  const settings = p.settingsHref && { href: p.settingsHref, label: "الإعدادات" };
  const install = p.installHref && {
    href: p.installHref,
    label: p.safety === "setup" ? "أكمل التركيب" : "التركيب",
  };
  const check = p.detailsHref && { href: `${p.detailsHref}#check`, label: "تحقّق من الجهاز" };
  // The main one first.
  const actions = (
    p.safety === "setup"
      ? [install, details, settings]
      : p.safety === "quiet" || p.safety === "waiting"
        ? [check, settings]
        : [details, settings, install]
  ).filter((a) => !!a);
  const day = p.counts.day;

  return (
    <li className="p-4 sm:p-5 lg:flex lg:items-center lg:gap-6">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <Avatar name={p.name.replace(/^حماية\s+/, "")} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h3 className="min-w-0 truncate text-lg font-extrabold text-brand-800">
              {p.detailsHref ? (
                <Link href={p.detailsHref} className="hover:text-brand-600">
                  {p.name}
                </Link>
              ) : (
                p.name
              )}
            </h3>
            <Pill tone={state.tone}>{state.label}</Pill>
          </div>
          {p.detail && <p className="mt-0.5 truncate text-sm text-ink-600">{p.detail}</p>}
          <p className="mt-1.5 text-sm leading-6 text-ink-700">
            {p.activity}
            {p.safety === "working" && day !== null && (
              <span className="block">
                {day > 0 ? `أوقفنا ${countOf(day, REQUESTS)} في آخر ٢٤ ساعة` : "لم نوقف شيئًا في آخر ٢٤ ساعة"}
              </span>
            )}
          </p>
          {p.waiting && p.settingsHref && <WaitingLine text={p.waiting} href={p.settingsHref} className="-ms-14.5 mt-3 sm:ms-0 lg:max-w-md" />}
        </div>
      </div>
      {actions.length > 0 && (
        <div className="mt-4 flex gap-2 lg:mt-0 lg:shrink-0">
          {actions.map((a, i) => (
            <Link
              key={a.href}
              href={a.href}
              aria-label={`${a.label}: ${p.name}`}
              className={btn(i > 0 ? "outline" : p.safety === "setup" ? "primary" : "soft", i > 0 ? "flex-1 px-2.5 lg:px-4" : "flex-[1.35] px-2.5 lg:px-5")}
            >
              {a.label}
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

/** A new account: warm, short, one button. */
function FirstVisit({ name }: { name: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
      <h1 className="sr-only">حماياتي</h1>
      <SafetyHero
        mood="happy"
        eyebrow={`أهلًا ${name}`}
        title="جهّز أول حماية"
        action={
          <Link href="/start" className={heroBtn}>
            ابدأ الآن
            <ArrowLeft className="size-4.5" />
          </Link>
        }
      >
        لك، أو لطفلك، أو لكل من في البيت. وقاية مجانية.
      </SafetyHero>
      <Panel title="ثلاث خطوات فقط">
        <StepList
          steps={[
            { title: "أجب عن أسئلة قصيرة", text: "من تحمي؟ وما الذي تريد حجبه؟", state: "now" },
            { title: "ركّب الحماية على الجهاز", text: "خطوات واضحة على حسب جهازك." },
            { title: "تابعها من هنا", text: "ترى هل تعمل، وتضيف ما تحجبه متى أردت." },
          ]}
        />
        <HelpLine />
      </Panel>
    </div>
  );
}

function HelpLine() {
  return (
    <p className="mt-6 flex flex-wrap items-center gap-x-2 border-t border-border pt-3 text-sm text-ink-600">
      <Headset className="size-4.5 text-ink-500" />
      التركيب صعب عليك؟
      <Link href="/help" className="inline-flex min-h-11 items-center font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800">
        نركّبها معك
      </Link>
    </p>
  );
}
