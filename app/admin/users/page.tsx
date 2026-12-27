import type { Metadata } from "next";
import { CloudOff } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { protectionOfUser, toProfileRows } from "@/components/admin/profile-rows";
import { fmtDate, type AdminUserRow } from "@/components/admin/types";
import { UsersEmpty, UsersTable } from "@/components/admin/users-table";
import { Notice, PageHeader } from "@/components/app-ui/kit";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";

export const metadata: Metadata = { title: "المستخدمون" };

// The state is asked once per protection, so it is bounded. The rest say it is unknown.
const HEALTH_LIMIT = 150;
const WEEK = 7 * 24 * 3600_000;

export default async function AdminUsersPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  // Not swallowed: without the second list everyone would look unprotected.
  const [users, protections] = await Promise.all([
    db.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, phone: true, role: true, createdAt: true } }),
    db.assessment.findMany({ where: { nextDnsId: { not: null } }, orderBy: { createdAt: "desc" } }),
  ]);
  const owners = new Map(users.map((u) => [u.id, u]));
  const states = await toProfileRows(
    protections.map((record) => ({ record, owner: owners.get(record.userId ?? "") ?? null })),
    HEALTH_LIMIT,
  );
  const dark = states.length > 0 && !states.some((p) => p.measured);

  const now = nowMs();
  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role === "admin" ? "admin" : "user",
    joined: fmtDate(u.createdAt.toISOString()),
    joinedAt: u.createdAt.getTime(),
    isNew: now - u.createdAt.getTime() < WEEK,
    protection: protectionOfUser(states.filter((p) => p.ownerId === u.id)),
  }));

  return (
    <>
      <PageHeader title="المستخدمون وحماياتهم" desc="كل من أنشأ حسابًا في وقاية، وهل تعمل حمايته الآن. اضغط على أي اسم لترى رحلته وتغيّر إعدادات حمايته." />
      {dark && (
        <div className="mb-5">
          <Notice tone="bad" icon={CloudOff} title="لا نعرف أي الحمايات تعمل الآن">
            خدمة الحجب لم ترد. حدّث الصفحة بعد قليل، فقد تكون تعمل.
          </Notice>
        </div>
      )}
      {rows.length === 0 ? <UsersEmpty /> : <UsersTable users={rows} />}
    </>
  );
}
