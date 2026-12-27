import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert, ShieldOff } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { DeleteAccountButton } from "@/components/admin/delete-account-button";
import { JourneyPanel } from "@/components/admin/journey";
import { PhoneFacts } from "@/components/admin/phones";
import { ProfileCard } from "@/components/admin/profile-card";
import { toProfileRows } from "@/components/admin/profile-rows";
import { ReleaseButton } from "@/components/admin/release-button";
import { releaseState } from "@/components/admin/release-state";
import { ReviewCard } from "@/components/admin/review-card";
import { RoleToggle } from "@/components/admin/role-toggle";
import { coverage, fmtDate } from "@/components/admin/types";
import { devicesLabel, greeting, helpStatusLabel, timeLabel } from "@/components/admin/words";
import { Avatar, ContactButtons, Empty, Notice, PageHeader, Panel, PhoneText, Pill, ReachOn } from "@/components/app-ui/kit";
import { listReviews } from "@/lib/admin-reviews";
import { getCurrentUser } from "@/lib/auth";
import { deviceName } from "@/lib/device-stats";
import { standing, timeline } from "@/lib/journey";
import { normalizePhone } from "@/lib/phone";
import { getDb } from "@/lib/prisma";
import { nowMs, timeSince } from "@/lib/protection-status";
import { toReviewRows } from "@/lib/review-rows";

export const metadata: Metadata = { title: "صفحة المستخدم" };

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  if (!db) return <DbNotice />;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();

  const [me, user] = await Promise.all([getCurrentUser(), db.user.findUnique({ where: { id } })]);
  if (!user) notFound();

  const [records, found, help, phones, thread, log] = await Promise.all([
    db.assessment.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" } }),
    listReviews(db, { userId: id }).catch((err) => {
      console.error("admin user, reviews:", err);
      return null;
    }),
    // Help requests carry no account, only the phone.
    db.guidedRequest
      .findMany({ where: { phone: { in: [...new Set([user.phone, normalizePhone(user.phone)])] } }, orderBy: { createdAt: "desc" } })
      .catch(() => []),
    db.device.findMany({ where: { ownerId: id }, orderBy: { lastSeenAt: "desc" } }).catch((err) => {
      console.error("admin user, devices:", err);
      return null;
    }),
    db.supportThread.findUnique({ where: { id } }).catch(() => null),
    db.journeyEvent.findMany({ where: { userId: id }, orderBy: { lastAt: "desc" }, take: 200 }).catch((err) => {
      console.error("admin user, journey:", err);
      return null;
    }),
  ]);
  // Whoever still waits for an answer comes first.
  const reviews = toReviewRows(found ?? []).sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const profiles = await toProfileRows(records.map((record) => ({ record, owner: user })));
  // What they last wrote to us, in a message or a request, says where to reach them.
  const [last] = [
    ...(thread?.messages ?? []).filter((m) => !m.fromTeam).map((m) => ({ at: m.at.getTime(), phone: m.phone })),
    ...(found ?? []).filter((r) => !r.byTeam).map((r) => ({ at: Date.parse(r.createdAt), phone: r.phone })),
  ].sort((a, b) => b.at - a.at);
  const reach = last?.phone && last.at > (user.phoneChangedAt?.getTime() ?? 0) ? last.phone : null;
  const unfinished = records.filter((r) => !r.nextDnsId);
  const now = nowMs();
  const known = {
    joinedAt: user.createdAt,
    protectionAt: records.findLast((r) => r.nextDnsId)?.createdAt ?? null,
    phones: phones ?? [],
    messages: thread?.messages.filter((m) => !m.fromTeam).map((m) => m.at),
    requests: (found ?? []).filter((r) => !r.byTeam).map((r) => ({ at: new Date(r.createdAt), kind: r.kind })),
    help: help.map((g) => g.createdAt),
  };

  return (
    <>
      <PageHeader
        back={{ href: "/admin/users", label: "كل المستخدمين" }}
        title={
          <span className="flex items-center gap-3.5">
            <Avatar name={user.name} className="size-14 text-xl" />
            <span className="min-w-0">
              {user.name}
              {user.role === "admin" && (
                <span className="ms-2.5 inline-flex align-middle">
                  <Pill tone="info" dot={false}>
                    مدير
                  </Pill>
                </span>
              )}
              <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm font-normal leading-6 text-ink-600">
                <ReachOn phone={reach} account={user.phone} />
                <span>سجّل في {fmtDate(user.createdAt.toISOString())}</span>
              </span>
              {user.phoneChangedAt && user.oldPhones.length > 0 && (
                <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm font-normal leading-6 text-ink-600">
                  <span>غيّر رقمه من التطبيق في {fmtDate(user.phoneChangedAt.toISOString())}، وكان</span>
                  {[...new Set(user.oldPhones)].reverse().map((p) => (
                    <PhoneText key={p} phone={p} />
                  ))}
                </span>
              )}
            </span>
          </span>
        }
      >
        <ContactButtons phone={reach ?? user.phone} message={greeting(user.name)} />
      </PageHeader>

      <div className="space-y-6">
        {found === null && (
          <Notice tone="bad" icon={CircleAlert} title="تعذّر تحميل طلبات الإيقاف والحذف">
            قد يكون لهذا الشخص طلب ينتظرك. حدّث الصفحة.
          </Notice>
        )}
        {reviews.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-extrabold text-brand-800">طلبات الإيقاف والحذف</h2>
            <div className="space-y-4">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} protections={profiles} showUser={false} />
              ))}
            </div>
          </section>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
          {log && phones ? (
            <JourneyPanel
              standing={standing(known, log, now, profiles.some((p) => p.state === "active"))}
              moments={timeline(known, log)}
              phones={new Map(phones.map((p) => [p.deviceId, deviceName(p)]))}
              now={now}
            />
          ) : (
            <Notice tone="bad" icon={CircleAlert} title="تعذّر تحميل رحلته">
              حدّث الصفحة بعد قليل.
            </Notice>
          )}
          <Panel flush title={profiles.length > 1 ? "حماياته" : "حمايته"}>
            {profiles.length === 0 ? (
              <Empty icon={ShieldOff} title="ليست عنده حماية بعد">
                سجّل ولم يجهّز حماية. رسالة قصيرة قد تساعده على البدء.
              </Empty>
            ) : (
              <div className="divide-y divide-border border-t border-border">
                {profiles.map((p) => (
                  <ProfileCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="موبايلاته">
              {!phones ? (
                <p className="text-sm text-ink-700">تعذّر تحميلها. حدّث الصفحة.</p>
              ) : phones.length === 0 ? (
                <p className="text-sm leading-6 text-ink-600">لم يفتح التطبيق بحسابه على أي موبايل بعد.</p>
              ) : (
                <ul className="-my-3 divide-y divide-border">
                  {phones.map((p) => (
                    <li key={p.id} className="py-3">
                      <PhoneFacts phone={p} now={now} />
                      <ReleaseButton id={p.id} phone={deviceName(p)} state={releaseState(p, found ?? [])} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            {help.length > 0 && (
              <Panel title="طلبات المساعدة">
                <ul className="-my-3 divide-y divide-border">
                  {help.map((g) => (
                    <li key={g.id} className="py-3 text-sm leading-6 text-ink-600">
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-bold text-brand-800">{devicesLabel(g.devices) || "بدون أجهزة محددة"}</span>
                        <Pill tone={g.status === "new" ? "wait" : g.status === "done" ? "good" : "info"}>{helpStatusLabel(g.status)}</Pill>
                      </span>
                      {[timeSince(g.createdAt.toISOString(), now), timeLabel(g.preferredTime)].filter(Boolean).join("، ")}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {unfinished.length > 0 && (
              <Panel title="بدأها ولم يكملها" desc="أجاب عن الأسئلة ولم تُنشأ له حماية.">
                <ul className="space-y-2 text-sm">
                  {unfinished.map((r) => (
                    <li key={r.id} className="flex justify-between gap-3">
                      <span className="font-bold text-brand-800">{r.profileName || "بدون اسم"}</span>
                      <span className="shrink-0 text-ink-600">{fmtDate(r.createdAt.toISOString())}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            <Panel title="الصلاحية" desc={user.role === "admin" ? "مدير: يفتح لوحة الإدارة." : "مستخدم: يرى حمايته فقط."}>
              <RoleToggle userId={user.id} name={user.name} role={user.role === "admin" ? "admin" : "user"} isSelf={me?.id === user.id} />
            </Panel>
            {me?.id !== user.id && (
              <Panel title="حذف الحساب" desc="يُحذف الآن، بدون انتظار طلب منه.">
                {user.role === "admin" ? (
                  <p className="text-sm leading-6 text-ink-600">لا يمكن حذف حساب مدير. أزل صلاحية الإدارة عنه أولًا.</p>
                ) : (
                  <DeleteAccountButton userId={user.id} name={user.name} protections={profiles.map((p) => `${p.name} (${coverage(p)})`)} />
                )}
              </Panel>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
