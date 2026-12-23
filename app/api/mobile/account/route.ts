import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { getDb } from "@/lib/prisma";
import { cancelReviews, createReview } from "@/lib/reviews";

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
