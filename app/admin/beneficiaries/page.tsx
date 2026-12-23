import type { Metadata } from "next";
import { HeartHandshake } from "lucide-react";
import { BeneficiariesList } from "@/components/admin/beneficiaries-list";
import { DbNotice } from "@/components/admin/db-notice";
import { fmtDate, type AdminBeneficiaryRow } from "@/components/admin/types";
import { Empty, PageHeader, Panel } from "@/components/app-ui/kit";
import { getDb } from "@/lib/prisma";

export const metadata: Metadata = { title: "المستفيدون" };

/**
 * The people accounts set up protection for. Their number is how we, and the
 * account's owner, reach them about anything that matters to their protection.
 */
export default async function AdminBeneficiariesPage() {
  const db = getDb();
  if (!db) return <DbNotice />;
  const people = await db.beneficiary.findMany({
    orderBy: { createdAt: "desc" },
    include: { assessments: { select: { nextDnsId: true } } },
  });
  // Looked up separately: asking for `owner` with the record fails the whole list
  // when a single account behind one of them no longer exists.
  const owners = new Map(
    (
      await db.user.findMany({
        where: { id: { in: [...new Set(people.map((b) => b.ownerId))] } },
        select: { id: true, name: true, phone: true },
      })
    ).map((u) => [u.id, u]),
  );
  const rows: AdminBeneficiaryRow[] = people.map((b) => ({
    id: b.id,
    name: b.fullName,
    phone: b.phone,
    kind: b.kind === "family" ? "family" : "person",
    notes: b.notes?.trim() || null,
    added: fmtDate(b.createdAt.toISOString()),
    protections: b.assessments.filter((a) => a.nextDnsId).length,
    owner: owners.get(b.ownerId) ?? null,
  }));

  return (
    <>
      <PageHeader title="المستفيدون" desc="أشخاص وعائلات جهّز لهم أحد المستخدمين الحماية." />
      {rows.length === 0 ? (
        <Panel flush>
          <Empty icon={HeartHandshake} title="لا يوجد مستفيدون بعد">
            عندما يجهّز مستخدم الحماية لشخص آخر أو عائلة أخرى، تظهر بياناتهم هنا.
          </Empty>
        </Panel>
      ) : (
        <BeneficiariesList people={rows} />
      )}
    </>
  );
}
