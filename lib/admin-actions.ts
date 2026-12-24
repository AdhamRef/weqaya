"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { VOLUNTEER_STATUS } from "@/lib/volunteer-ways";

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

/** Note that the team wrote to a phone's responsible person, or take that back. Admin-only. */
export async function markContacted(id: unknown, done: unknown): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false };
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false };
  const db = getDb();
  if (!db) return { ok: false };
  try {
    await db.device.update({ where: { id }, data: { contactedAt: done === true ? new Date() : null } });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Move a volunteer along. Admin-only; validates input. */
export async function updateVolunteerStatus(id: unknown, status: unknown): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false };
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false };
  const to = VOLUNTEER_STATUS.find((s) => s.value === status)?.value;
  const db = getDb();
  if (!to || !db) return { ok: false };
  try {
    await db.volunteer.update({ where: { id }, data: { status: to } });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
