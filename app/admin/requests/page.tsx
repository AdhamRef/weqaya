import type { Metadata } from "next";
import Link from "next/link";
import { Headset, Hourglass } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { StatusSteps } from "@/components/admin/status-steps";
import { devicesLabel, HELP_STATUS, helpGreeting, routerLabel, timeLabel, type HelpStatus } from "@/components/admin/words";
import { Avatar, ContactButtons, Empty, PageHeader, Panel, PhoneText, TabLinks } from "@/components/app-ui/kit";
import { updateGuidedStatus } from "@/lib/admin-actions";
import { deviceName, latestPhone } from "@/lib/device-stats";
import { normalizePhone } from "@/lib/phone";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";

export const metadata: Metadata = { title: "طلبات المساعدة" };

const EMPTY: Record<HelpStatus | "all", { title: string; text: string }> = {
  new: { title: "لا أحد ينتظر المساعدة الآن", text: "من يطلب أن نركّب له الحماية يظهر هنا، وأطولهم انتظارًا أولًا." },
  contacted: { title: "لا يوجد من تنتظر رده", text: "بعد أن تراسل أحدًا، انقل طلبه إلى «تم التواصل»." },
  scheduled: { title: "لا توجد مواعيد", text: "عندما تتفق مع أحد على موعد، انقل طلبه إلى «مجدول»." },
  done: { title: "لا توجد طلبات منجزة بعد", text: "كل من اكتملت مساعدته يُحفظ هنا." },
  all: { title: "لا توجد طلبات بعد", text: "من يطلب أن نركّب له الحماية يظهر هنا." },
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const asked = (await searchParams).status;
  const tab = asked === "all" ? "all" : (HELP_STATUS.find((s) => s.value === asked)?.value ?? "new");

  // Not swallowed: a failed load must not look like nobody asked.
  const all = await db.guidedRequest.findMany({ orderBy: { createdAt: "desc" } });
  const list = tab === "all" ? all : all.filter((r) => r.status === tab);
  // Whoever has waited longest comes first; the rest reads newest first.
  if (tab === "new") list.reverse();

  // Only adds a link, so failing here changes nothing else.
  const accounts = await db.user
    .findMany({ where: { phone: { in: [...new Set(list.map((r) => normalizePhone(r.phone)))] } }, select: { id: true, phone: true } })
    .catch(() => []);
  const phones = await db.device.findMany({ where: { ownerId: { in: accounts.map((a) => a.id) } } }).catch(() => []);
  const now = nowMs();
  const asks = new Map<string, number>();
  for (const r of all) asks.set(normalizePhone(r.phone), (asks.get(normalizePhone(r.phone)) ?? 0) + 1);

  return (
    <>
      <PageHeader title="طلبات المساعدة" desc="ناس طلبوا أن نركّب لهم الحماية. راسلهم، ثم حدّث الحالة." />
      <TabLinks
        label="حالة الطلبات"
        items={[
          ...HELP_STATUS.map((s) => ({
            href: s.value === "new" ? "/admin/requests" : `/admin/requests?status=${s.value}`,
            label: s.label,
            count: s.value === "done" ? undefined : all.filter((r) => r.status === s.value).length,
            active: tab === s.value,
          })),
          { href: "/admin/requests?status=all", label: "الكل", active: tab === "all" },
        ]}
      />
      <Panel flush className="mt-5">
        {list.length === 0 ? (
          <Empty icon={Headset} title={EMPTY[tab].title}>
            {EMPTY[tab].text}
          </Empty>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((r) => {
              const account = accounts.find((u) => u.phone === normalizePhone(r.phone));
              const phone = account && latestPhone(phones.filter((p) => p.ownerId === account.id));
              return (
                <li key={r.id} className="grid gap-x-10 gap-y-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                  <div className="min-w-0">
                    <div className="flex items-start gap-3">
                      <Avatar name={r.name} />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-extrabold leading-7 text-brand-800">
                          {account ? (
                            <Link href={`/admin/users/${account.id}`} className="hover:underline">
                              {r.name}
                            </Link>
                          ) : (
                            r.name
                          )}
                        </h2>
                        <p className="flex flex-wrap items-center gap-x-4 text-sm leading-6">
                          <PhoneText phone={r.phone} />
                          <span
                            className={
                              "inline-flex items-center gap-1.5 " + (r.status === "new" ? "font-bold text-amber-800" : "text-ink-600")
                            }
                          >
                            {r.status === "new" && <Hourglass className="size-4" />}
                            {timeSince(r.createdAt.toISOString(), now)}
                          </span>
                          {(asks.get(normalizePhone(r.phone)) ?? 0) > 1 && <span className="font-bold text-ink-700">أرسل أكثر من طلب</span>}
                        </p>
                      </div>
                    </div>
                    <dl className="mt-3 grid gap-x-8 gap-y-1.5 text-sm leading-6 sm:grid-cols-2 sm:ps-14">
                      <Fact label="يريد حماية">{devicesLabel(r.devices) || "لم يحدّد أجهزة"}</Fact>
                      {phone && (
                        <Fact label="موبايله">
                          <bdi>{deviceName(phone)}</bdi>
                          {phone.androidVersion && `، أندرويد ${phone.androidVersion}`}
                        </Fact>
                      )}
                      {routerLabel(r.router) && <Fact label="شركة النت">{routerLabel(r.router)}</Fact>}
                      <Fact label="يناسبه">{timeLabel(r.preferredTime) ?? "لم يحدّد وقتًا"}</Fact>
                      {r.email && (
                        <Fact label="البريد" wide>
                          <a href={`mailto:${r.email}`} dir="ltr" className="break-all font-latin hover:underline">
                            {r.email}
                          </a>
                        </Fact>
                      )}
                      {r.note && <Fact label="ملاحظة">{r.note}</Fact>}
                    </dl>
                  </div>
                  <div className="space-y-3 lg:self-center">
                    <div className="grid grid-cols-2 gap-2">
                      <ContactButtons phone={r.phone} message={helpGreeting(r.name)} />
                    </div>
                    <StatusSteps id={r.id} status={r.status} name={r.name} steps={HELP_STATUS} save={updateGuidedStatus} />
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

function Fact({ label, wide = false, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "flex gap-3 sm:col-span-2" : "flex gap-3"}>
      <dt className="w-20 shrink-0 text-ink-600">{label}</dt>
      <dd className="min-w-0 font-bold text-ink-800">{children}</dd>
    </div>
  );
}
