import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, ChevronLeft, CircleAlert, Users } from "lucide-react";
import { Suspense } from "react";
import { Dangers } from "@/components/admin/dangers";
import { DbNotice } from "@/components/admin/db-notice";
import { fmtDate } from "@/components/admin/types";
import { UserLink } from "@/components/admin/users-table";
import { counted, devicesLabel, helpGreeting, PEOPLE, timeLabel, volunteerGreeting } from "@/components/admin/words";
import { btn, ContactButtons, Empty, Notice, num, PageHeader, Panel, PhoneText, Pill, Stat } from "@/components/app-ui/kit";
import { listReviews } from "@/lib/admin-reviews";
import { followUps, waitingCount } from "@/lib/followup";
import { listThreads } from "@/lib/messages";
import { nowMs, timeSince } from "@/lib/protection-status";
import { getDb } from "@/lib/prisma";
import { waysLabel } from "@/lib/volunteer-ways";
import { BLOCK_LABELS, type BlockCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ShieldFace } from "@/components/ui/shield-face";

export const metadata: Metadata = { title: "اليوم" };

const WEEK = 7 * 24 * 3600_000;
const QUEUE_LIMIT = 8;

/** Null means "we couldn't tell", which must never read as zero. */
const load = <T,>(what: string, query: Promise<T>): Promise<T | null> =>
  query.catch((err) => {
    console.error(`admin today, ${what}:`, err);
    return null;
  });

export default async function AdminTodayPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  const [reviews, help, messages, volunteers, users, protections, asked, phones] = await Promise.all([
    load("reviews", listReviews(db, { status: "pending" })),
    load("help", db.guidedRequest.findMany({ where: { status: "new" }, orderBy: { createdAt: "asc" }, take: 200 })),
    load("messages", listThreads(db, true)),
    load("volunteers", db.volunteer.findMany({ where: { status: "new" }, orderBy: { askedAt: "asc" }, take: 200 })),
    load(
      "users",
      db.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, phone: true, role: true, createdAt: true } }),
    ),
    load("protections", db.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { userId: true } })),
    load("asked", db.assessment.findMany({ orderBy: { createdAt: "desc" }, take: 500, select: { block: true } })),
    load("phones", db.device.findMany()),
  ]);
  const now = nowMs();
  const owners = new Set(users?.map((u) => u.id));
  const follow = phones && users ? followUps(phones.filter((p) => owners.has(p.ownerId)), now) : null;
  const down = follow ? waitingCount(follow.stopped) : 0;
  const unfinished = follow ? waitingCount(follow.setup) : 0;

  // One queue, whoever has waited longest first.
  const queue: Waiting[] = [
    ...(reviews ?? []).map((r) => ({
      id: r.id,
      kind: r.kind,
      name: r.user?.name ?? "حساب محذوف",
      phone: r.user?.phone ?? "",
      note: r.details || r.reason,
      quoted: Boolean(r.details),
      at: r.createdAt,
    })),
    ...(help ?? []).map((g) => ({
      id: g.id,
      kind: "help" as const,
      name: g.name,
      phone: g.phone,
      note: [devicesLabel(g.devices), g.preferredTime && `يناسبه الاتصال: ${timeLabel(g.preferredTime)}`].filter(Boolean).join("، "),
      quoted: false,
      at: g.createdAt.toISOString(),
    })),
    ...(messages ?? []).map((m) => ({
      id: m.id,
      kind: "message" as const,
      name: m.name,
      phone: m.phone,
      note: m.text,
      quoted: true,
      at: m.at.toISOString(),
    })),
    ...(volunteers ?? []).map((v) => ({
      id: v.id,
      kind: "volunteer" as const,
      name: v.name,
      phone: v.phone,
      note: waysLabel(v.ways) || v.note || "",
      quoted: false,
      at: v.askedAt.toISOString(),
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  // One person may have asked for two things.
  const people = new Set(queue.map((w) => w.phone || w.id)).size;
  const blind = reviews === null || help === null || messages === null || volunteers === null;

  const own = new Set(protections?.flatMap((p) => p.userId ?? []));
  const fresh = users?.filter((u) => now - u.createdAt.getTime() < WEEK).length;
  const bare = users && protections ? users.filter((u) => u.role !== "admin" && !own.has(u.id)).length : null;

  const demand = new Map<string, number>();
  for (const r of asked ?? []) for (const b of r.block) demand.set(b, (demand.get(b) ?? 0) + 1);
  const topBlocks = [...demand].sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <>
      <PageHeader
        title="اليوم"
        desc={new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" }).format(now)}
      />

      <div className="space-y-6 sm:space-y-8">
        {blind && (
          <Notice
            tone="bad"
            icon={CircleAlert}
            title={
              [reviews, help, messages, volunteers].filter((x) => x === null).length > 1
                ? "تعذّر تحميل قائمة المنتظرين"
                : reviews === null
                  ? "تعذّر تحميل طلبات الإيقاف والحذف"
                  : help === null
                    ? "تعذّر تحميل طلبات المساعدة"
                    : messages === null
                      ? "تعذّر تحميل الرسائل"
                      : "تعذّر تحميل المتطوعين"
            }
            action={
              // A plain link on purpose: it asks the server again.
              <a href="/admin" className={btn("outline")}>
                أعد المحاولة
              </a>
            }
          >
            قد يكون هناك من ينتظرك ولا يظهر هنا.
          </Notice>
        )}

        {(queue.length > 0 || !blind) && <Queue items={queue} people={people} reviews={reviews?.length ?? 0} help={help?.length ?? 0} messages={messages?.length ?? 0} volunteers={volunteers?.length ?? 0} now={now} />}

        {!follow && (
          <Notice tone="bad" icon={CircleAlert} title="تعذّر معرفة من توقفت حمايته">
            حدّث الصفحة بعد قليل.
          </Notice>
        )}
        {down + unfinished > 0 && (
          <Notice
            tone="wait"
            icon={BellRing}
            title={down > 0 ? `توقفت الحماية على ${counted(down, PHONES)}` : `لم يكتمل الإعداد على ${counted(unfinished, PHONES)}`}
            action={
              <Link href={down > 0 ? "/admin/followup" : "/admin/followup?show=setup"} className={btn("outline")}>
                افتح المتابعة
              </Link>
            }
          >
            {down > 0 && unfinished > 0 && `ولم يكتمل الإعداد على ${counted(unfinished, PHONES)}. `}
            رسالة قصيرة على واتساب قد تكفي.
          </Notice>
        )}

        <section aria-label="أرقام" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat label="المستخدمون" value={figure(users?.length)} hint={users ? "كل من أنشأ حسابًا" : MISSING} href="/admin/users" />
          <Stat
            label="جدد هذا الأسبوع"
            value={figure(fresh)}
            hint={users ? "سجّلوا في آخر ٧ أيام" : MISSING}
            href="/admin/users?show=new"
          />
          <Stat label="جهّزوا حمايتهم" value={figure(protections ? own.size : null)} hint={protections ? "حماية واحدة لكل حساب" : MISSING} href="/admin/users" />
          <Stat
            label="بدون حماية"
            value={figure(bare)}
            hint={bare === null ? MISSING : "سجّلوا ولم يجهّزوا حماية"}
            href="/admin/users?show=none"
          />
        </section>

        <Suspense fallback={<Panel title="أخطار أوقفناها"><p role="status" className="py-10 text-center text-ink-600">نعدّها الآن…</p></Panel>}>
          <Dangers />
        </Suspense>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <Panel
            flush
            title="أحدث المسجّلين"
            action={
              <Link href="/admin/users" className="-my-2 inline-flex min-h-11 items-center text-sm font-bold text-brand-600 hover:underline">
                كل المستخدمين
              </Link>
            }
          >
            {!users ? (
              <Failed />
            ) : users.length === 0 ? (
              <Empty icon={Users} title="لا يوجد مستخدمون بعد" />
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {users.slice(0, 5).map((u) => (
                  <li key={u.id}>
                    {protections ? (
                      <UserLink
                        u={{
                          id: u.id,
                          name: u.name,
                          phone: u.phone,
                          role: u.role === "admin" ? "admin" : "user",
                          joined: timeSince(u.createdAt.toISOString(), now) ?? fmtDate(u.createdAt.toISOString()),
                          protection: own.has(u.id) ? { label: "جهّز حمايته", tone: "quiet", group: "unmeasured", seen: null } : null,
                        }}
                      />
                    ) : (
                      <Link href={`/admin/users/${u.id}`} className="block px-5 py-4 font-bold text-brand-800 hover:bg-surface-muted">
                        {u.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="أكثر ما يطلبون حجبه"
            desc={asked && topBlocks.length > 0 ? `من اختيارات الناس في آخر ${counted(asked.length, TIMES)}` : undefined}
          >
            {!asked ? (
              <Failed />
            ) : topBlocks.length === 0 ? (
              <p className="py-6 text-center text-ink-600">لم يختر أحد شيئًا بعد.</p>
            ) : (
              <ul className="space-y-4">
                {topBlocks.map(([id, n]) => (
                  <li key={id}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-bold text-brand-800">{BLOCK_LABELS[id as BlockCategory] ?? id}</span>
                      <span className="shrink-0 text-ink-600">{counted(n, TIMES)}</span>
                    </div>
                    <div aria-hidden className="mt-1.5 h-2 rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-teal-400" style={{ width: `${(n / asked.length) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

const MISSING = "تعذّر التحميل";
const PHONES = { one: "موبايل واحد", two: "موبايلين", few: "موبايلات", many: "موبايلًا" };
const TIMES = { one: "مرة واحدة", two: "مرتين", few: "مرات", many: "مرة" };
const figure = (n: number | null | undefined) => (n === null || n === undefined ? "—" : num(n));

interface Waiting {
  id: string;
  kind: "stop" | "delete" | "help" | "message" | "volunteer";
  name: string;
  phone: string;
  note: string;
  /** Their own words, not a choice from our list. */
  quoted: boolean;
  at: string;
}

const KIND = {
  stop: { label: "إيقاف الحماية", tone: "wait" },
  delete: { label: "حذف الحساب", tone: "bad" },
  help: { label: "مساعدة", tone: "info" },
  message: { label: "رسالة", tone: "info" },
  volunteer: { label: "تطوع", tone: "good" },
} as const;

/** The page's one hero: how many people wait, then the people. */
function Queue({
  items,
  people,
  reviews,
  help,
  messages,
  volunteers,
  now,
}: {
  items: Waiting[];
  people: number;
  reviews: number;
  help: number;
  messages: number;
  volunteers: number;
  now: number;
}) {
  const first = items[0];
  const shown = items.slice(0, QUEUE_LIMIT);
  return (
    <section aria-label="من ينتظر ردك" className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
      <div className="relative bg-brand-800 px-5 py-6 text-white sm:px-7 sm:py-7">
        <div className="bg-stars pointer-events-none absolute inset-0" />
        {first ? (
          <div className="relative">
            <h2 className="text-2xl font-extrabold leading-tight sm:text-3xl">
              {counted(people, PEOPLE)} {people === 1 ? "ينتظر" : people === 2 ? "ينتظران" : "ينتظرون"} ردك
            </h2>
            <p className="mt-2 leading-7 text-brand-100">
              {people === 1 ? "" : "الأطول انتظارًا: "}
              {first.name}، {timeSince(first.at, now)}.
              {items.some((i) => i.kind === "stop") && " من طلب إيقاف الحماية لا يتغيّر شيء عنده قبل ردك."}
            </p>
          </div>
        ) : (
          <div className="relative flex items-center gap-4">
            <ShieldFace mood="wink" className="h-16 w-auto shrink-0" />
            <div>
              <h2 className="text-xl font-extrabold sm:text-2xl">لا أحد ينتظر ردك الآن</h2>
              <p className="mt-1 leading-7 text-brand-100">من يطلب إيقاف الحماية أو حذف حسابه أو المساعدة، ومن يراسلنا أو يتطوع معنا، يظهر هنا أولًا.</p>
            </div>
          </div>
        )}
      </div>

      {first && (
        <>
          <ul className="divide-y divide-border">
            {shown.map((w, i) => (
              <li key={w.kind + w.id} className="flex flex-col gap-3 px-4 py-4 sm:px-7 md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <h3 className="font-extrabold text-brand-800">{w.name}</h3>
                    <Pill tone={KIND[w.kind].tone} dot={false}>
                      {KIND[w.kind].label}
                    </Pill>
                    <span className="text-sm text-ink-600">{timeSince(w.at, now)}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 break-words leading-7 text-ink-700">{w.quoted ? `«${w.note}»` : w.note}</p>
                  {(w.kind === "help" || w.kind === "volunteer") && <PhoneText phone={w.phone} />}
                </div>
                <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-2">
                  {w.kind === "help" || w.kind === "volunteer" ? (
                    <ContactButtons phone={w.phone} message={w.kind === "help" ? helpGreeting(w.name) : volunteerGreeting(w.name)} />
                  ) : (
                    <Link href={w.kind === "message" ? `/admin/messages/${w.id}` : `/admin/reviews#r-${w.id}`} className={btn(i === 0 ? "primary" : "soft", "flex-1 md:min-w-42")}>
                      {w.kind === "message" ? "افتح الرسالة وردّ" : "اقرأ الطلب وردّ"}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-col border-t border-border bg-surface-muted/60 sm:flex-row sm:flex-wrap sm:gap-x-8 sm:px-7">
            {messages > 0 && <More href="/admin/messages" label="الرسائل" n={messages} />}
            {reviews > 0 && <More href="/admin/reviews" label="طلبات الإيقاف والحذف" n={reviews} className={cn(messages > 0 && "border-t border-border sm:border-0")} />}
            {help > 0 && <More href="/admin/requests" label="طلبات المساعدة" n={help} className={cn(reviews + messages > 0 && "border-t border-border sm:border-0")} />}
            {volunteers > 0 && <More href="/admin/volunteers" label="المتطوعون" n={volunteers} className={cn(reviews + messages + help > 0 && "border-t border-border sm:border-0")} />}
          </div>
        </>
      )}
    </section>
  );
}

function More({ href, label, n, className }: { href: string; label: string; n: number; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex min-h-12 items-center gap-1.5 px-4 text-sm font-bold text-brand-600 hover:underline sm:px-0", className)}
    >
      {label} ({num(n)})
      <ChevronLeft className="ms-auto size-4.5 sm:ms-0" />
    </Link>
  );
}

function Failed() {
  return (
    <p className="flex items-center justify-center gap-2 px-5 py-8 font-bold text-red-700">
      <CircleAlert className="size-5" />
      تعذّر التحميل. حدّث الصفحة.
    </p>
  );
}
