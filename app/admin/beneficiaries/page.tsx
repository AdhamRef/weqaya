import type { Metadata } from "next";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "المستفيدون" };

/**
 * Every beneficiary across the platform — the people accounts set up protection
 * for. Their contact is what lets us (and the owner) reach them about important
 * protection updates or issues.
 */
export default async function AdminBeneficiariesPage() {
  const db = getDb();
  const rows = db
    ? await db.beneficiary
        .findMany({
          orderBy: { createdAt: "desc" },
          include: {
            owner: { select: { name: true, phone: true } },
            assessments: { select: { activated: true } },
          },
        })
        .catch(() => [])
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          المستفيدون
        </h1>
        <p className="mt-1 text-ink-500">
          كل من جهّز له مستخدمٌ الحماية — أشخاص وعائلات، مع بيانات التواصل وعدد ملفاتهم.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-12 text-center text-ink-400 shadow-soft">
          لا يوجد مستفيدون بعد.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-border bg-white shadow-soft">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-ink-500">
                <Th>المستفيد</Th>
                <Th>الهاتف</Th>
                <Th>النوع</Th>
                <Th>الملفات</Th>
                <Th>المسؤول (الحساب)</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const active = b.assessments.filter((a) => a.activated).length;
                return (
                  <tr key={b.id} className="border-b border-border/60 last:border-0">
                    <Td>
                      <div className="font-bold text-brand-800">{b.fullName}</div>
                    </Td>
                    <Td>
                      <span className="font-latin" dir="ltr">
                        {b.phone}
                      </span>
                    </Td>
                    <Td>
                      <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-bold text-ink-600">
                        {b.kind === "family" ? "عائلة" : "شخص"}
                      </span>
                    </Td>
                    <Td>
                      <span className="font-bold text-brand-700">
                        {b.assessments.length}
                      </span>
                      {active > 0 && (
                        <span className="ms-2 text-xs font-bold text-mint-700">
                          ({active} مفعّل)
                        </span>
                      )}
                    </Td>
                    <Td>
                      <div className="font-bold text-brand-800">
                        {b.owner?.name ?? "—"}
                      </div>
                      {b.owner?.phone && (
                        <div className="font-latin text-xs text-ink-400" dir="ltr">
                          {b.owner.phone}
                        </div>
                      )}
                    </Td>
                  </tr>
                );
              })}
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
