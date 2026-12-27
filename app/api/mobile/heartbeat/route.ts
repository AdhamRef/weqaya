import { getDb } from "@/lib/prisma";
import { getMobileUser, renewedToken, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { claimDevice, HEARTBEAT_STALE_MS, type DeviceReport } from "@/lib/devices";
import { applyDueAllowlist } from "@/lib/nextdns-profile";
import { reviewPulse } from "@/lib/reviews";
import { unreadReplyAt } from "@/lib/messages";
import { recordDay } from "@/lib/protected-days";
import { cleanEvents } from "@/lib/journey";
import { logEvents } from "@/lib/journey-log";
import { isNextDnsId } from "@/lib/nextdns";

/** While a request is open, so a decision reaches the phone within a minute or so. */
const WAITING_HEARTBEAT_MS = 60_000;

/*
  POST /api/mobile/heartbeat  →  { ok, nextHeartbeatMs, syncRequests, replyAtMs, days?, token? }

  Called every few minutes while protection is up. This is a liveness ping and
  nothing more: it carries no browsing data, because the app never sees any —
  DNS resolution happens phone → NextDNS directly.
*/

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();

  const body = await readJson(req);
  const report: DeviceReport = {
    deviceId: String(body.deviceId ?? ""),
    nextDnsId: typeof body.nextDnsId === "string" ? body.nextDnsId : undefined,
    batteryOptimizationEnabled:
      typeof body.batteryOptimizationEnabled === "boolean"
        ? body.batteryOptimizationEnabled
        : undefined,
    androidVersion: typeof body.androidVersion === "string" ? body.androidVersion : undefined,
    manufacturer: typeof body.manufacturer === "string" ? body.manufacturer : undefined,
    model: typeof body.model === "string" ? body.model : undefined,
    name: typeof body.name === "string" ? body.name : undefined,
    openSteps: body.openSteps,
  };
  const vpnRunning = body.vpnRunning === true;

  try {
    // Reporting in matters more than this; a failure here only delays an answer.
    const pulse = await reviewPulse(db, user.id, report.deviceId).catch(() => null);
    if (pulse?.accountDeleted) return Response.json({ ok: true, syncRequests: true });

    const claimed = await claimDevice(db, user.id, report, { vpnRunning });

    if (!claimed.ok) {
      return claimed.reason === "owned_by_another"
        ? apiError("device_conflict", "هذا الجهاز مسجّل على حساب آخر.", 409)
        : apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);
    }

    await logEvents(db, user.id, cleanEvents(body.events, Date.now()), report.deviceId);

    // Allowlist entries whose waiting period is over go live here too, so
    // they don't depend on someone opening the dashboard.
    if (report.nextDnsId) await applyDueAllowlist(report.nextDnsId).catch(() => null);

    const days =
      vpnRunning && report.nextDnsId && isNextDnsId(report.nextDnsId)
        ? await recordDay(db, user.id, report.nextDnsId, claimed.steadySince).catch(() => null)
        : null;

    // The server owns the cadence, so it can be tuned without an app release.
    // Must stay well under HEARTBEAT_STALE_MS or live devices look dead.
    return Response.json({
      ok: true,
      nextHeartbeatMs: pulse?.waiting ? WAITING_HEARTBEAT_MS : HEARTBEAT_STALE_MS / 3,
      syncRequests: pulse?.needsSync ?? false,
      replyAtMs: await unreadReplyAt(db, user.id).catch(() => null),
      days: days ?? undefined,
      token: await renewedToken(req, user),
    });
  } catch (err) {
    console.error("mobile heartbeat failed:", err);
    return apiError("server_error", "تعذّر تحديث الحالة.", 500);
  }
}
