import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, Hourglass } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { StatusSteps } from "@/components/admin/status-steps";
import { volunteerGreeting } from "@/components/admin/words";
import { Avatar, ContactButtons, Empty, PageHeader, Panel, Pill, ReachOn, TabLinks } from "@/components/app-ui/kit";
import { updateVolunteerStatus } from "@/lib/admin-actions";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";
import { AGES, GENDERS, HOURS, OCCUPATIONS, optionLabel, SKILLS, VOLUNTEER_STATUS, wayLabel } from "@/lib/volunteer-ways";

export const metadata: Metadata = { title: "المتطوعون" };

const EMPTY = {
  new: { title: "لا يوجد متطوعون جدد", text: "من يضغط «تطوّع معنا» في الموقع أو التطبيق يظهر هنا، وأطولهم انتظارًا أولًا." },
  contacted: { title: "لا يوجد من تنتظر رده", text: "بعد أن تراسل أحدًا، انقله إلى «تم التواصل»." },
  active: { title: "لا أحد يساعدنا بعد", text: "عندما يبدأ متطوع معك، انقله إلى «معنا الآن»." },
  closed: { title: "لا أحد هنا", text: "من لم يعد وقته يسمح يُحفظ هنا." },
};

/** «٢٥ إلى ٣٤ سنة · موظف، مدرس · القاهرة · ١ إلى ٣ ساعات في الأسبوع», only what they answered. */
function about(v: { age: string | null; occupation: string | null; job: string | null; gender: string | null; city: string | null; hours: string | null }): string[] {
  const age = optionLabel(AGES, v.age);
  const hours = optionLabel(HOURS, v.hours);
  return [
    age && `${age} سنة`,
    [optionLabel(OCCUPATIONS, v.occupation), v.job].filter(Boolean).join("، "),
    optionLabel(GENDERS, v.gender),
    v.city,
    hours && `${hours} في الأسبوع`,
  ].filter((x): x is string => Boolean(x));
}

export default async function VolunteersPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const asked = (await searchParams).status;
  const tab = VOLUNTEER_STATUS.find((s) => s.value === asked)?.value ?? "new";

  // Not swallowed: a failed load must not look like nobody offered.
  const all = await db.volunteer.findMany({ orderBy: { askedAt: "desc" } });
  const list = all.filter((v) => v.status === tab);
  // Whoever has waited longest comes first; the rest reads newest first.
  if (tab === "new") list.reverse();
  const now = nowMs();

  return (
    <>
      <PageHeader title="المتطوعون" desc="ناس عرضوا أن يساعدوا. راسلهم، ثم حدّث الحالة." />
      <TabLinks
        label="حالة المتطوعين"
        items={VOLUNTEER_STATUS.map((s) => ({
          href: s.value === "new" ? "/admin/volunteers" : `/admin/volunteers?status=${s.value}`,
          label: s.label,
          count: all.filter((v) => v.status === s.value).length,
          active: tab === s.value,
        }))}
      />
      <Panel flush className="mt-5">
        {list.length === 0 ? (
          <Empty icon={HandHeart} title={EMPTY[tab].title}>
            {EMPTY[tab].text}
          </Empty>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((v) => (
              <li key={v.id} className="grid gap-x-10 gap-y-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar name={v.name} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-extrabold leading-7 text-brand-800">
                      {v.userId ? (
                        <Link href={`/admin/users/${v.userId}`} className="hover:underline">
                          {v.name}
                        </Link>
                      ) : (
                        v.name
                      )}
                    </h2>
                    <p className="flex flex-wrap items-center gap-x-4 text-sm leading-6">
                      <ReachOn phone={v.otherPhone} account={v.phone} />
                      <span className={"inline-flex items-center gap-1.5 " + (tab === "new" ? "font-bold text-amber-800" : "text-ink-600")}>
                        {tab === "new" && <Hourglass className="size-4" />}
                        {timeSince(v.askedAt.toISOString(), now)}
                      </span>
                    </p>
                    {about(v).length > 0 && (
                      <p className="mt-2 flex flex-wrap gap-x-2 leading-7 text-ink-700">
                        {about(v).map((fact, i, all) => (
                          <span key={fact} className="break-words">
                            {fact}
                            {i < all.length - 1 && <span aria-hidden="true" className="ms-2 text-ink-400">·</span>}
                          </span>
                        ))}
                      </p>
                    )}
                    {v.age === "under18" && (
                      <p className="mt-1.5 text-sm font-bold text-amber-800">عمره أقل من ١٨: كلّفه بما يناسب سنه، وبعلم والديه.</p>
                    )}
                    {v.ways.length > 0 && (
                      <p className="mt-2.5 flex flex-wrap gap-2">
                        {v.ways.map((w) => (
                          <Pill key={w} tone="good" dot={false}>
                            {wayLabel(w) ?? w}
                          </Pill>
                        ))}
                      </p>
                    )}
                    {(v.skills.length > 0 || v.skillsNote) && (
                      <p className="mt-2.5 break-words leading-7 text-ink-700">
                        <span className="font-bold text-brand-800">مهاراته: </span>
                        {[...v.skills.map((s) => optionLabel(SKILLS, s)), v.skillsNote].filter(Boolean).join("، ")}
                      </p>
                    )}
                    {v.note && <p className="mt-2.5 whitespace-pre-wrap break-words leading-7 text-ink-700">«{v.note}»</p>}
                  </div>
                </div>
                <div className="space-y-3 lg:self-center">
                  <div className="grid grid-cols-2 gap-2">
                    <ContactButtons phone={v.otherPhone ?? v.phone} message={volunteerGreeting(v.name)} />
                  </div>
                  <StatusSteps id={v.id} status={v.status} name={v.name} steps={VOLUNTEER_STATUS} save={updateVolunteerStatus} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
