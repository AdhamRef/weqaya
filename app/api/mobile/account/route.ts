import { updateAccount, type AccountError } from "@/lib/account";
import { getMobileUser, signMobileToken, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { getDb } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { cancelReviews, createReview } from "@/lib/reviews";

/*
  Changing one's own details, from 1.12.3. See lib/account.ts.

  PATCH { name, phone, password?, currentPassword? } → { token, user }
*/

/** Never 401: the app takes that for an ended session and signs the person out. */
const REFUSED: Record<Exclude<AccountError, "gone">, [message: string, status: number]> = {
  invalid_name: ["الاسم مطلوب.", 400],
  invalid_phone: ["رقم هاتف غير صحيح.", 400],
  weak_password: ["كلمة المرور يجب ألا تقل عن ٨ أحرف.", 400],
  wrong_password: ["كلمة المرور الحالية غير صحيحة.", 403],
  phone_taken: ["هذا الرقم مسجّل بحساب آخر.", 409],
};

export async function PATCH(req: Request) {
  const session = await getMobileUser(req);
  if (!session) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  // Slow to guess the password with, as sign-in is.
  if (!checkRateLimit(`account:${session.id}`, 8, 15 * 60_000).ok) {
    return apiError("too_many_attempts", "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.", 429);
  }
  try {
    const result = await updateAccount(db, session.id, body);
    if (result.ok) return Response.json({ token: await signMobileToken(result.user), user: result.user });
    return result.error === "gone" ? UNAUTHORIZED() : apiError(result.error, ...REFUSED[result.error]);
  } catch (err) {
    console.error("mobile account update failed:", err);
    return apiError("server_error", "تعذّر الحفظ. حاول مرة أخرى.", 500);
  }
}

/*
  Account deletion for app versions up to 1.5.1, which ask here without a reason
  and expect a countdown. Newer ones use /api/mobile/requests. A request made here
  joins the same review list; there is no countdown any more, so `deletion` is null.
*/

export async function GET(req: Request) {
  if (!(await getMobileUser(req))) return UNAUTHORIZED();
  return Response.json({ deletion: null });
}

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  try {
    if (body.action === "delete") {
      await createReview(db, user.id, {
        kind: "delete",
        reason: "other",
        details: "أُرسل من إصدار قديم من التطبيق، بدون سبب.",
      });
    } else if (body.action === "cancel") {
      await cancelReviews(db, user.id, "delete");
    } else {
      return apiError("invalid_action", "طلب غير صالح.", 400);
    }
    return Response.json({ deletion: null });
  } catch (err) {
    console.error("mobile account action failed:", err);
    return apiError("server_error", "تعذّر تنفيذ الطلب. حاول مرة أخرى.", 500);
  }
}
