import type { Metadata } from "next";
import { ListChecks, ShieldCheck } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { FollowList } from "@/components/admin/follow-list";
import { Empty, PageHeader, Panel, TabLinks } from "@/components/app-ui/kit";
import { followUps, waitingCount } from "@/lib/followup";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";

export const metadata: Metadata = { title: "المتابعة" };

export default async function FollowUpPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const setupTab = (await searchParams).show === "setup";
  // Not swallowed: a failed load must not look like everyone is fine.
  const [phones, users, protections] = await Promise.all([
    db.device.findMany(),
    db.user.findMany({ select: { id: true, name: true, phone: true } }),
    db.assessment.findMany({
      where: { nextDnsId: { not: null } },
      select: { userId: true, nextDnsId: true, audience: true, beneficiaryName: true, profileName: true },
    }),
  ]);
  const now = nowMs();
  const owners = new Map(users.map((u) => [u.id, u]));
  // A deleted account has nobody left to write to.
  const { stopped, setup } = followUps(phones.filter((p) => owners.has(p.ownerId)), now);
  const list = setupTab ? setup : stopped;

  return (
    <>
      <PageHeader title="المتابعة" desc="راسل المسؤول عن الحماية على واتساب، ثم اضغط «تم التواصل»." />
      <TabLinks
        label="المتابعة"
        items={[
          { href: "/admin/followup", label: "توقفت الحماية", count: waitingCount(stopped), active: !setupTab },
          { href: "/admin/followup?show=setup", label: "لم يكملوا الإعداد", count: waitingCount(setup), active: setupTab },
        ]}
      />
      <Panel flush className="mt-5">
        {list.length === 0 ? (
          setupTab ? (
            <Empty icon={ListChecks} title="لا أحد عنده خطوة ناقصة">
              من تعمل حمايته يومًا كاملًا وبقيت عنده خطوة أساسية، أو سجّل ولم يشغّلها، يظهر هنا. النسخ القديمة من التطبيق لا تخبرنا بالخطوات.
            </Empty>
          ) : (
            <Empty icon={ShieldCheck} title="لا توجد حماية متوقفة">
              إذا توقفت الحماية على موبايل، أو لم يصلنا خبر منه يومًا كاملًا، يظهر صاحبه هنا.
            </Empty>
          )
        ) : (
          <FollowList list={list} owners={owners} protections={protections} now={now} />
        )}
      </Panel>
    </>
  );
}
