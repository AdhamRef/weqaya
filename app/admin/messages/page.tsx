import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Hourglass, MessagesSquare, Smartphone } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { Avatar, Empty, PageHeader, Panel, Pill, TabLinks } from "@/components/app-ui/kit";
import { countThreadsWaiting, listThreads } from "@/lib/messages";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";

export const metadata: Metadata = { title: "الرسائل" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const answered = (await searchParams).tab === "answered";
  // Not swallowed: a failed load must not look like nobody wrote.
  const [rows, waiting] = await Promise.all([listThreads(db, !answered), countThreadsWaiting(db)]);
  const now = nowMs();

  return (
    <>
      <PageHeader title="الرسائل" desc="ما يكتبه الناس في «تواصل معنا» داخل التطبيق. ردك يصلهم هناك، ومعه إشعار." />
      <TabLinks
        label="حالة الرسائل"
        items={[
          { href: "/admin/messages", label: "تنتظر ردك", count: waiting, active: !answered },
          { href: "/admin/messages?tab=answered", label: "السابقة", active: answered },
        ]}
      />
      <Panel flush className="mt-5">
        {rows.length === 0 ? (
          answered ? (
            <Empty icon={MessagesSquare} title="لا توجد محادثات سابقة">
              كل رسالة ترد عليها تنتقل إلى هنا.
            </Empty>
          ) : (
            <Empty icon={MessagesSquare} title="لا توجد رسائل تنتظر ردك">
              عندما يكتب أحد في «تواصل معنا» من التطبيق، تظهر رسالته هنا.
            </Empty>
          )
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/messages/${r.id}`} className="flex items-start gap-3.5 px-4 py-4 transition-colors hover:bg-surface-muted sm:px-6">
                  <Avatar name={r.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-extrabold text-brand-800">{r.name}</span>
                      {r.topic && (
                        <Pill tone="info" dot={false}>
                          {r.topic}
                        </Pill>
                      )}
                      <span className={r.waiting ? "inline-flex items-center gap-1.5 text-sm font-bold text-amber-800" : "text-sm text-ink-600"}>
                        {r.waiting && <Hourglass className="size-4" />}
                        {timeSince(r.at.toISOString(), now)}
                      </span>
                    </span>
                    <span className="mt-1 line-clamp-2 break-words leading-7 text-ink-700">
                      {r.fromTeam && <span className="font-bold text-ink-600">ردك: </span>}
                      {r.text}
                    </span>
                    {r.device && (
                      <span className="mt-1 flex items-center gap-1.5 text-sm text-ink-600">
                        <Smartphone className="size-4 shrink-0" />
                        <bdi className="min-w-0 truncate">{r.device}</bdi>
                      </span>
                    )}
                  </span>
                  <ChevronLeft className="mt-3 size-5 shrink-0 text-ink-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
