/** What a person would lose if their account is deleted. Read only, server only. */
import type { PrismaClient } from "@prisma/client";
import { toProfileRows } from "@/components/admin/profile-rows";
import type { AdminProfileRow } from "@/components/admin/types";
import type { AdminReview } from "@/lib/admin-reviews";

/** Each protection costs calls to the filtering service, so only this many show a live state. */
const PROBE = 30;

/**
 * The protections of everyone waiting for a deletion, by user id. Null when they
 * can't be read: an irreversible decision must not look like it costs nothing.
 */
export async function protectionsAtStake(db: PrismaClient, reviews: AdminReview[]): Promise<Map<string, AdminProfileRow[]> | null> {
  const ids = [...new Set(reviews.flatMap((r) => (r.kind === "delete" && r.status === "pending" && r.user ? [r.user.id] : [])))];
  const byUser = new Map<string, AdminProfileRow[]>(ids.map((id) => [id, []]));
  if (ids.length === 0) return byUser;
  try {
    const records = await db.assessment.findMany({
      where: { userId: { in: ids }, nextDnsId: { not: null } },
      orderBy: { createdAt: "desc" },
    });
    const rows = await toProfileRows(
      records.map((record) => ({ record, owner: { id: record.userId ?? "", name: "", phone: "" } })),
      PROBE,
    );
    for (const p of rows) byUser.get(p.ownerId)?.push(p);
    return byUser;
  } catch (err) {
    console.error("admin reviews, protections at stake:", err);
    return null;
  }
}
