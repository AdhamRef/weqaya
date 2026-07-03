"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";

const STATUSES = new Set(["new", "contacted", "scheduled", "done"]);

/** Update a guided-request's status. Admin-only; validates input. */
export async function updateGuidedStatus(
  id: unknown,
  status: unknown,
): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false };

  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false };
  if (typeof status !== "string" || !STATUSES.has(status)) return { ok: false };

  const db = getDb();
  if (!db) return { ok: false };

  try {
    await db.guidedRequest.update({ where: { id }, data: { status } });
    revalidatePath("/admin/requests");
    revalidatePath("/admin");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
