import type { Metadata } from "next";
import { getDb } from "@/lib/prisma";
import { getProvider } from "@/lib/providers";
import { DEVICE_LABELS, type Device } from "@/lib/types";
import { GuidedStatus } from "@/components/admin/guided-status";

export const metadata: Metadata = { title: "طلبات المساعدة" };

const TIME_LABELS: Record<string, string> = {
  morning: "صباحًا",
  afternoon: "بعد الظهر",
  evening: "مساءً",
};

export default async function RequestsPage() {
  const db = getDb();
  const requests = db
    ? await db.guidedRequest
        .findMany({ orderBy: { createdAt: "desc" } })
        .catch(() => [])
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          طلبات التفعيل الموجّه
        </h1>
        <p className="mt-1 text-ink-500">
          كل من طلب مساعدة بشرية لإتمام الإعداد — لا تترك أحدًا عالقًا.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-12 text-center text-ink-400 shadow-soft">
          لا توجد طلبات بعد.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-border bg-white shadow-soft">
          <table className="w-full min-w-[720px] text-right text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-ink-500">
                <Th>الاسم</Th>
                <Th>الهاتف</Th>
                <Th>الأجهزة</Th>
                <Th>الراوتر</Th>
                <Th>الوقت المفضل</Th>
                <Th>التوصية</Th>
                <Th>الحالة</Th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-border/60 last:border-0">
                  <Td>
                    <div className="font-bold text-brand-800">{r.name}</div>
                    {r.email && (
                      <div className="font-latin text-xs text-ink-400" dir="ltr">
                        {r.email}
                      </div>
                    )}
                  </Td>
                  <Td>
                    <span className="font-latin" dir="ltr">
                      {r.phone}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-ink-500">
                      {r.devices.length
                        ? r.devices
                            .map((d) => DEVICE_LABELS[d as Device] ?? d)
                            .join("، ")
                        : "—"}
                    </span>
                  </Td>
                  <Td>{r.router || "—"}</Td>
                  <Td>{r.preferredTime ? TIME_LABELS[r.preferredTime] ?? r.preferredTime : "—"}</Td>
                  <Td>{r.recommendedId ? getProvider(r.recommendedId)?.name ?? "—" : "—"}</Td>
                  <Td>
                    <GuidedStatus id={r.id} status={r.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 font-bold">{children}</th>;
}
function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-3 align-top text-ink-600">{children}</td>;
}
