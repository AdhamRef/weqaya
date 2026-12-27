import { getDb } from "@/lib/prisma";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { introduceDevice } from "@/lib/devices";
import { cleanEvents } from "@/lib/journey";
import { logEvents } from "@/lib/journey-log";

/*
  POST /api/mobile/device { deviceId, manufacturer, model, name, androidVersion, events? }  →  { ok }

  Which phone this is, sent when the app opens, so we can help someone whose
  protection never started. `events`: setup steps they tried (lib/journey.ts).
*/

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  const text = (x: unknown) => (typeof x === "string" ? x : undefined);
  try {
    const saved = await introduceDevice(db, user.id, {
      deviceId: String(body.deviceId ?? ""),
      androidVersion: text(body.androidVersion),
      manufacturer: text(body.manufacturer),
      model: text(body.model),
      name: text(body.name),
    });
    if (saved.ok) {
      await logEvents(db, user.id, cleanEvents(body.events, Date.now()), saved.deviceId);
      return Response.json({ ok: true });
    }
    return saved.reason === "owned_by_another"
      ? apiError("device_conflict", "هذا الجهاز مسجّل على حساب آخر.", 409)
      : apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);
  } catch (err) {
    console.error("mobile device failed:", err);
    return apiError("server_error", "تعذّر حفظ بيانات الجهاز.", 500);
  }
}
