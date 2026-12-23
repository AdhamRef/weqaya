"use server";

import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { saveVolunteer } from "@/lib/volunteers";

const NOT_SAVED = "لم يصلنا طلبك بسبب مشكلة عندنا. انتظر دقيقة ثم أرسله مرة أخرى.";
const ERRORS = {
  name: "اكتب اسمك.",
  phone: "اكتب رقم هاتف صحيحًا لنتواصل معك.",
  empty: "اختر كيف تحب أن تساعد، أو اكتبه لنا.",
};

/** Says "received" only when it was really saved. */
export async function volunteer(input: { name?: unknown; phone?: unknown; ways?: unknown; note?: unknown }): Promise<{ ok: boolean; error?: string }> {
  // Signed-in people are identified by their session, never the form.
  const user = await getCurrentUser();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!checkRateLimit(`volunteer:${user?.id ?? ip}`, 10, 60 * 60_000).ok) return { ok: false, error: "أرسلت طلبات كثيرة. حاول بعد ساعة." };
  const db = getDb();
  if (!db) return { ok: false, error: NOT_SAVED };
  try {
    const result = await saveVolunteer(db, user ? { name: user.name, phone: user.phone, userId: user.id } : { name: input?.name, phone: input?.phone }, input ?? {});
    return result === "ok" ? { ok: true } : { ok: false, error: ERRORS[result] };
  } catch (err) {
    console.error("volunteer: saving failed", err);
    return { ok: false, error: NOT_SAVED };
  }
}
