import { getDb } from "@/lib/prisma";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { claimDevice, type DeviceReport } from "@/lib/devices";

/*
  POST /api/mobile/protection-stopped  →  { ok }

  Sent the moment the local VPN goes down, so the account owner can be told
  protection lapsed instead of discovering it later.

  Best-effort by nature: a force-stopped app never gets to call this. The
  dashboard must therefore treat a stale heartbeat as "down" too — see
  `isProtectionLive` in lib/devices.ts. This endpoint only makes the common
  cases (user toggled it off, system revoked the VPN) fast to detect.
*/

/** Why protection ended, as reported by the app. */
const REASONS = new Set(["user", "revoked", "killed", "error"]);

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();

  const body = await readJson(req);
  const report: DeviceReport = {
    deviceId: String(body.deviceId ?? ""),
    nextDnsId: typeof body.nextDnsId === "string" ? body.nextDnsId : undefined,
    androidVersion: typeof body.androidVersion === "string" ? body.androidVersion : undefined,
    manufacturer: typeof body.manufacturer === "string" ? body.manufacturer : undefined,
    model: typeof body.model === "string" ? body.model : undefined,
    name: typeof body.name === "string" ? body.name : undefined,
  };
  const reason = REASONS.has(String(body.reason)) ? String(body.reason) : "error";

  try {
    const claimed = await claimDevice(db, user.id, report, {
      vpnRunning: false,
      startedAt: null,
      stoppedAt: new Date(),
      stoppedReason: reason,
    });

    if (!claimed.ok) {
      return claimed.reason === "owned_by_another"
        ? apiError("device_conflict", "هذا الجهاز مسجّل على حساب آخر.", 409)
        : apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);
    }

    // Where a future parent-alert (push/SMS) fans out from — the stop is now
    // durable, so a notifier can safely read it off the device row.
    return Response.json({ ok: true });
  } catch (err) {
    console.error("mobile protection-stopped failed:", err);
    return apiError("server_error", "تعذّر تسجيل توقّف الحماية.", 500);
  }
}
