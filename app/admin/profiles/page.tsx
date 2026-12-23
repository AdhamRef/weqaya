import type { Metadata } from "next";
import { CloudOff, ShieldCheck } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { toProfileRows } from "@/components/admin/profile-rows";
import { ProfilesTable } from "@/components/admin/profiles-table";
import { Empty, Notice, num, PageHeader, Panel } from "@/components/app-ui/kit";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "ملفات الحماية" };

// Live state asks the filtering service once per protection, so it is bounded.
// Beyond this a protection still shows, with the state from our own record.
const HEALTH_LIMIT = 120;
const ROW_LIMIT = 400;

export default async function AdminProfilesPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  const records = await db.assessment.findMany({
    where: { nextDnsId: { not: null } },
    orderBy: { createdAt: "desc" },
    take: ROW_LIMIT,
    include: { user: { select: { id: true, name: true, phone: true } } },
  });
  const profiles = await toProfileRows(
    records.map((record) => ({ record, owner: record.user })),
    HEALTH_LIMIT,
  );
  const dark = profiles.length > 0 && !profiles.some((p) => p.measured);

  return (
    <>
      <PageHeader title="ملفات الحماية" desc="كل حماية جهّزها مستخدم، وهل تعمل الآن. افتحها لترى نشاطها أو تغيّر إعداداتها." />
      <div className="space-y-5">
        {dark && (
          <Notice tone="bad" icon={CloudOff} title="لا نعرف أي الحمايات تعمل الآن">
            خدمة الحجب لم ترد. تظهر الحمايات هنا حسب آخر ما سجّلناه، وقد تكون تعمل.
          </Notice>
        )}
        {profiles.length === 0 ? (
          <Panel flush>
            <Empty icon={ShieldCheck} title="لا توجد حمايات بعد">
              تظهر هنا كل حماية يجهّزها مستخدم من الموقع أو التطبيق.
            </Empty>
          </Panel>
        ) : (
          <ProfilesTable profiles={profiles} />
        )}
        {profiles.length > HEALTH_LIMIT && (
          <p className="text-sm leading-6 text-ink-600">
            {profiles.length >= ROW_LIMIT && `تظهر أحدث ${num(ROW_LIMIT)} حماية. `}
            نسأل عن حالة أحدث {num(HEALTH_LIMIT)} حماية فقط، والباقي حسب آخر ما سجّلناه.
          </p>
        )}
      </div>
    </>
  );
}
