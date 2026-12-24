import type { Metadata } from "next";
import { Smartphone } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { ModelList } from "@/components/admin/model-list";
import { counted } from "@/components/admin/words";
import { Empty, num, PageHeader, Panel, Stat } from "@/components/app-ui/kit";
import { modelTrouble } from "@/lib/device-stats";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";

export const metadata: Metadata = { title: "الأجهزة" };

export default async function DevicesPage() {
  const db = getDb();
  if (!db) return <DbNotice />;
  // Not swallowed: a failed load must not look like nothing went wrong.
  const [phones, threads, stops, users] = await Promise.all([
    db.device.findMany(),
    db.supportThread.findMany({ select: { id: true, messages: true } }),
    db.reviewRequest.findMany({ where: { kind: "stop" }, select: { userId: true, deviceId: true, reason: true } }),
    db.user.findMany({ select: { id: true, name: true } }),
  ]);
  const problems = threads.flatMap((t) =>
    t.messages.filter((m) => !m.fromTeam && m.topic === "problem").map((m) => ({ userId: t.id, deviceId: m.deviceId })),
  );
  const now = nowMs();
  const rows = modelTrouble(phones, problems, stops, now);
  const names = new Map(users.map((u) => [u.id, u.name]));
  const total = rows.reduce((n, r) => n + r.phones.length, 0);
  const troubled = rows.reduce((n, r) => n + r.troubled, 0);

  return (
    <>
      <PageHeader title="الأجهزة" desc="موبايلات من فتحوا التطبيق، وأكثرها مشاكل أولًا." />
      {rows.length === 0 ? (
        <Panel flush>
          <Empty icon={Smartphone} title="لا توجد أجهزة بعد">
            كل من يفتح التطبيق بحسابه يظهر موبايله هنا.
          </Empty>
        </Panel>
      ) : (
        <div className="space-y-6">
          <section aria-label="أرقام" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            <Stat label="الموبايلات" value={num(total)} hint={`من ${counted(rows.length, { one: "نوع واحد", two: "نوعين", few: "أنواع", many: "نوعًا" })}`} />
            <Stat label="عندها مشكلة" value={num(troubled)} hint={troubled ? "رسالة أو طلب إيقاف أو توقف" : "لا مشاكل مسجّلة"} />
          </section>
          <Panel flush title="حسب نوع الموبايل" desc="اضغط على النوع لترى أصحابه.">
            <ModelList rows={rows} names={names} now={now} />
          </Panel>
        </div>
      )}
    </>
  );
}
