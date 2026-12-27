import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { STATE, Stages, times } from "@/components/admin/journey";
import { greeting } from "@/components/admin/words";
import { ContactButtons, Empty, PageHeader, Panel, PhoneText, Pill, TabLinks, btn } from "@/components/app-ui/kit";
import { listJourneys } from "@/lib/admin-journeys";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";

export const metadata: Metadata = { title: "سجل المشاكل" };

const TABS = [
  { key: "stuck", label: "يحتاج مساعدة", href: "/admin/journeys" },
  { key: "idle", label: "لم يكمل", href: "/admin/journeys?show=idle" },
  { key: "fine", label: "كل شيء يعمل", href: "/admin/journeys?show=fine" },
] as const;

export default async function JourneysPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const now = nowMs();
  const { show: asked } = await searchParams;
  const show = TABS.find((t) => t.key === asked)?.key ?? "stuck";
  const people = await listJourneys(db, now);
  // The freshest first: whoever tried today still remembers what happened.
  const list = people.filter((p) => p.standing.state === show).sort((a, b) => b.standing.since.getTime() - a.standing.since.getTime());

  return (
    <>
      <PageHeader title="سجل المشاكل" desc="أين وصل كل شخص في رحلته مع وقاية، وما الذي أوقفه، وكيف تساعده. الأحدث أولًا." />
      <TabLinks
        label="حالة الناس"
        items={TABS.map((t) => ({ href: t.href, label: t.label, active: t.key === show, count: people.filter((p) => p.standing.state === t.key).length }))}
      />
      <Panel flush className="mt-5">
        {list.length === 0 ? (
          <Empty icon={ShieldCheck} title={show === "stuck" ? "لا أحد واقف على مشكلة الآن" : "لا أحد هنا الآن"}>
            {show === "stuck" ? "من تتوقف حمايته أو لا يستطيع إكمال خطوة يظهر هنا مع السبب." : "يظهر الناس هنا حسب آخر ما وصلنا من أجهزتهم."}
          </Empty>
        ) : (
          <ul className="divide-y divide-border">
            {list.map(({ id, name, phone, standing: s, recent: week }) => {
              const recent = week.filter((m) => m.text !== s.now);
              return (
              <li key={id} className="grid gap-x-10 gap-y-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                    <h2 className="text-lg font-extrabold leading-7 text-brand-800">
                      <Link href={`/admin/users/${id}`} className="hover:underline">
                        {name}
                      </Link>
                    </h2>
                    <Pill tone={STATE[s.state].tone}>{STATE[s.state].label}</Pill>
                    <span className="text-sm text-ink-600">{timeSince(s.since.toISOString(), now)}</span>
                  </div>
                  <PhoneText phone={phone} />
                  <p className="mt-1.5 font-bold leading-7 text-brand-800">{s.now}</p>
                  {s.help && <p className="leading-7 text-ink-700">{s.help}</p>}
                  {recent.length > 0 && (
                    <p className="mt-1.5 text-sm leading-6 text-ink-600">
                      وأيضًا في آخر ٧ أيام:{" "}
                      {recent
                        .slice(0, 3)
                        .map((m) => m.text + times(m.count))
                        .join("، ")}
                    </p>
                  )}
                </div>
                <div className="flex flex-col justify-center gap-3">
                  <Stages reached={s.reached} />
                  <div className="grid grid-cols-2 gap-2">
                    <ContactButtons phone={phone} message={greeting(name)} />
                    <Link href={`/admin/users/${id}`} className={btn("soft", "col-span-2")}>
                      افتح رحلته
                    </Link>
                  </div>
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
