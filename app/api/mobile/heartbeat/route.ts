import { getDb } from "@/lib/prisma";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { claimDevice, HEARTBEAT_STALE_MS, type DeviceReport } from "@/lib/devices";
import { applyDueAllowlist } from "@/lib/nextdns-profile";

/*
  POST /api/mobile/heartbeat  →  { ok, nextHeartbeatMs }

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
  };
  const vpnRunning = body.vpnRunning === true;

  try {
    const claimed = await claimDevice(db, user.id, report, { vpnRunning });

    if (!claimed.ok) {
      return claimed.reason === "owned_by_another"
        ? apiError("device_conflict", "هذا الجهاز مسجّل على حساب آخر.", 409)
        : apiError("invalid_device", "معرّف الجهاز غير صالح.", 400);
    }

    // Allowlist entries whose waiting period is over go live here too, so
    // they don't depend on someone opening the dashboard.
    if (report.nextDnsId) await applyDueAllowlist(report.nextDnsId).catch(() => null);

    // The server owns the cadence, so it can be tuned without an app release.
    // Must stay well under HEARTBEAT_STALE_MS or live devices look dead.
    return Response.json({ ok: true, nextHeartbeatMs: HEARTBEAT_STALE_MS / 3 });
  } catch (err) {
    console.error("mobile heartbeat failed:", err);
    return apiError("server_error", "تعذّر تحديث الحالة.", 500);
  }
}
