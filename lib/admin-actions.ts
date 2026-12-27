"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { isCode, isKind, knownLink, toCode } from "@/lib/marketing";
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

/* ── Marketing links (lib/marketing.ts) ── */

const MAX_COST = 100_000_000;
const costOf = (v: unknown): number | null => {
  const n = Number(typeof v === "string" && v.trim() === "" ? 0 : (v ?? 0));
  return Number.isInteger(n) && n >= 0 && n <= MAX_COST ? n : null;
};

/** Make a link for an influencer, post or ad. Admin-only. */
export async function createLink(form: FormData): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false };
  const name = String(form.get("name") ?? "").trim().slice(0, 60);
  const kind = form.get("kind");
  const code = toCode(String(form.get("code") ?? ""));
  const cost = costOf(form.get("cost"));
  if (!name) return { ok: false, error: "اكتب اسمًا تعرف به الرابط." };
  if (!isKind(kind)) return { ok: false, error: "اختر نوع الرابط." };
  if (!isCode(code)) return { ok: false, error: "اكتب نهاية الرابط بحروف إنجليزية أو أرقام، حرفين على الأقل. مثال: ahmed-ig" };
  if (cost === null) return { ok: false, error: "اكتب التكلفة رقمًا صحيحًا، أو اتركها فارغة." };
  const db = getDb();
  if (!db) return { ok: false };
  try {
    if (await knownLink(db, code)) return { ok: false, error: "نهاية الرابط هذه مستخدمة. اختر غيرها." };
    await db.campaign.create({ data: { code, name, kind, cost } });
    revalidatePath("/admin/marketing");
    return { ok: true };
  } catch (err) {
    console.error("creating a marketing link failed:", err);
    return { ok: false };
  }
}

async function changeLink(code: unknown, data: { cost: number } | { hidden: boolean }): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (user?.role !== "admin" || !isCode(code)) return { ok: false };
  const db = getDb();
  if (!db) return { ok: false };
  try {
    await db.campaign.update({ where: { code }, data });
    revalidatePath("/admin/marketing");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function setLinkCost(code: unknown, cost: unknown): Promise<{ ok: boolean }> {
  const n = costOf(cost);
  return n === null ? { ok: false } : changeLink(code, { cost: n });
}

/** Out of the way on the dashboard. The link keeps opening and counting. */
export async function hideLink(code: unknown, hidden: unknown): Promise<{ ok: boolean }> {
  return changeLink(code, { hidden: hidden === true });
}
