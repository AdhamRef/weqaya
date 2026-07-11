import type { Metadata } from "next";
import { getDb } from "@/lib/prisma";
import { UsersTable, UsersEmpty } from "@/components/admin/users-table";
import { DbNotice } from "@/components/admin/db-notice";
import type { AdminUserRow } from "@/components/admin/types";

export const metadata: Metadata = { title: "المستخدمون" };

export default async function AdminUsersPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  const [users, assessments] = await Promise.all([
    db.user.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
    db.assessment
      .findMany({ select: { userId: true, nextDnsId: true, activated: true } })
      .catch(() => []),
  ]);

  // Aggregate per-user profile + activation counts in one pass.
  const agg = new Map<string, { profiles: number; activated: number }>();
  for (const a of assessments) {
    if (!a.userId) continue;
    const g = agg.get(a.userId) ?? { profiles: 0, activated: 0 };
    if (a.nextDnsId) g.profiles++;
    if (a.activated) g.activated++;
    agg.set(a.userId, g);
  }

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role === "admin" ? "admin" : "user",
    createdAt: u.createdAt.toISOString(),
    profiles: agg.get(u.id)?.profiles ?? 0,
    activated: agg.get(u.id)?.activated ?? 0,
  }));

  const admins = rows.filter((r) => r.role === "admin").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
            المستخدمون
          </h1>
          <p className="mt-1 text-ink-500">
            كل من سجّل في وقاية، وملفات الحماية التي يملكها.
          </p>
        </div>
        <div className="flex gap-2 text-sm font-bold">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-600">
            <span className="font-latin">{rows.length}</span> مستخدم
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-amber-700">
            <span className="font-latin">{admins}</span> مدير
          </span>
        </div>
      </div>

      {rows.length === 0 ? <UsersEmpty /> : <UsersTable users={rows} />}
    </div>
  );
}
