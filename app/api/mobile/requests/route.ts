import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { otherPhone } from "@/lib/phone";
import { getDb } from "@/lib/prisma";
import { validDeviceId } from "@/lib/devices";
import { checkRateLimit } from "@/lib/rate-limit";
import { isReviewKind } from "@/lib/review-reasons";
import { acknowledge, cancelReviews, createReview, getReviews } from "@/lib/reviews";

/*
  Asking to stop protection, or to delete the account. See lib/reviews.ts.

  GET  ?deviceId=…                                     → { requests, accountDeleted }
  POST { action: "create", deviceId, kind, reason, … } → the same
  POST { action: "cancel", deviceId, kind }            → the same
  POST { action: "ack", deviceId, id, answeredAtMs }   → the same
*/

const FAILED = () => apiError("server_error", "تعذّر تنفيذ الطلب. حاول مرة أخرى.", 500);

export async function GET(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const deviceId = new URL(req.url).searchParams.get("deviceId");
  if (!validDeviceId(deviceId)) return apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);
  try {
    return Response.json(await getReviews(db, user.id, deviceId));
  } catch (err) {
    console.error("mobile requests failed:", err);
    return FAILED();
  }
}

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  const { deviceId } = body;
  if (!validDeviceId(deviceId)) return apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);

  try {
    if (body.action === "create") {
      if (!checkRateLimit(`review:${user.id}`, 10, 60 * 60_000).ok) {
        return apiError("rate_limited", "أرسلت طلبات كثيرة. حاول بعد ساعة.", 429);
      }
      const account = await db.user.findUnique({ where: { id: user.id }, select: { phone: true } });
      const result = await createReview(db, user.id, body, account && otherPhone(body.phone, account.phone));
      if (!result.ok) {
        return result.reason === "details"
          ? apiError("details_required", "اكتب السبب من فضلك.", 400)
          : apiError("invalid_request", "طلب غير صالح.", 400);
      }
    } else if (body.action === "cancel" && isReviewKind(body.kind)) {
      await cancelReviews(db, user.id, body.kind, deviceId);
    } else if (
      body.action === "ack" &&
      typeof body.id === "string" &&
      /^[a-f0-9]{24}$/i.test(body.id) &&
      Number.isSafeInteger(body.answeredAtMs)
    ) {
      await acknowledge(db, user.id, body.id, body.answeredAtMs as number);
    } else {
      return apiError("invalid_request", "طلب غير صالح.", 400);
    }
    return Response.json(await getReviews(db, user.id, deviceId));
  } catch (err) {
    console.error("mobile request action failed:", err);
    return FAILED();
  }
}
