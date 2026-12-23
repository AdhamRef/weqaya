import type { Metadata } from "next";
import { DbNotice } from "@/components/admin/db-notice";
import { fmtDate, type AdminUserRow } from "@/components/admin/types";
import { UsersEmpty, UsersTable } from "@/components/admin/users-table";
import { PageHeader } from "@/components/app-ui/kit";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";

export const metadata: Metadata = { title: "المستخدمون" };

const WEEK = 7 * 24 * 3600_000;

export default async function AdminUsersPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  // Not swallowed: without the second list everyone would look unprotected.
  const [users, protections] = await Promise.all([
    db.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, phone: true, role: true, createdAt: true } }),
    db.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { userId: true } }),
  ]);

  const byUser = new Map<string, number>();
  for (const { userId } of protections) if (userId) byUser.set(userId, (byUser.get(userId) ?? 0) + 1);

  const now = nowMs();
  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role === "admin" ? "admin" : "user",
    joined: fmtDate(u.createdAt.toISOString()),
    joinedAt: u.createdAt.getTime(),
    isNew: now - u.createdAt.getTime() < WEEK,
    profiles: byUser.get(u.id) ?? 0,
  }));

  return (
    <>
      <PageHeader title="المستخدمون" desc="كل من أنشأ حسابًا في وقاية. اضغط على أي اسم لترى حماياته وطلباته." />
      {rows.length === 0 ? <UsersEmpty /> : <UsersTable users={rows} />}
    </>
  );
}
