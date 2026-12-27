import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { otherPhone } from "@/lib/phone";
import { getDb } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { saveVolunteer } from "@/lib/volunteers";

/*
  «تطوّع معنا» in the app. See lib/volunteers.ts.

  POST { ways, note, phone, age, occupation, job, gender, city, hours, skills, skillsNote } → { ok }
  phone: where to reach them. Everything after it is new in 1.12.5; older apps don't send it.
*/
export async function POST(req: Request) {
  const session = await getMobileUser(req);
  if (!session) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  if (!checkRateLimit(`volunteer:${session.id}`, 10, 60 * 60_000).ok) {
    return apiError("rate_limited", "أرسلت طلبات كثيرة. حاول بعد ساعة.", 429);
  }
  try {
    // A deleted account's token still verifies.
    const user = await db.user.findUnique({ where: { id: session.id }, select: { id: true, name: true, phone: true } });
    if (!user) return UNAUTHORIZED();
    const result = await saveVolunteer(
      db,
      { name: user.name, phone: user.phone, userId: user.id, otherPhone: otherPhone(body.phone, user.phone) },
      body,
    );
    return result === "ok" ? Response.json({ ok: true }) : apiError("invalid_request", "اختر كيف تحب أن تساعد.", 400);
  } catch (err) {
    console.error("mobile volunteer failed:", err);
    return apiError("server_error", "تعذّر الإرسال. حاول مرة أخرى.", 500);
  }
}
