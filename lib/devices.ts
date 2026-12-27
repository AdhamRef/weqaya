import type { PrismaClient } from "@prisma/client";
import { cleanSteps } from "./followup";
import { changes } from "./journey";
import { logEvents } from "./journey-log";

/*
  Device-record writes shared by the mobile heartbeat + protection-stopped
  endpoints.

  `deviceId` is generated on the phone, which means it is attacker-controlled:
  any signed-in user can POST any string. Every write therefore goes through
  `claimDevice`, which refuses to move a record between owners.
*/

/** How the app describes itself. All optional — an old build may omit fields. */
export interface DeviceReport {
  deviceId: string;
  nextDnsId?: string;
  vpnRunning?: boolean;
  batteryOptimizationEnabled?: boolean;
  androidVersion?: string;
  manufacturer?: string;
  model?: string;
  name?: string;
  /** Setup steps still open. Checked here: it comes from the phone. */
  openSteps?: unknown;
}

/** Protection is considered stale if we haven't heard from a device this long. */
export const HEARTBEAT_STALE_MS = 15 * 60_000;

export type ClaimResult =
  | { ok: true; deviceId: string; steadySince: Date | null }
  | { ok: false; reason: "invalid" | "owned_by_another" };

/** Free-text from a phone; clamp before it reaches the database. */
function clamp(value: unknown, max = 64): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export function validDeviceId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(value);
}

/**
 * Create or update this user's device row.
 *
 * A `deviceId` already claimed by a *different* account is rejected rather than
 * reassigned. Without that check, sending a guessed id would silently move
 * another person's device onto the caller's account — which would both hide the
 * victim's real protection state from them and let the caller fake it.
 */
export async function claimDevice(
  db: PrismaClient,
  ownerId: string,
  report: DeviceReport,
  state: {
    vpnRunning: boolean;
    startedAt?: Date | null;
    stoppedAt?: Date | null;
    stoppedReason?: string | null;
  },
): Promise<ClaimResult> {
  if (!validDeviceId(report.deviceId)) return { ok: false, reason: "invalid" };

  const existing = await db.device.findUnique({
    where: { deviceId: report.deviceId },
    select: { ownerId: true, protectionStartedAt: true, lastSeenAt: true, vpnRunning: true, openSteps: true },
  });

  if (existing && existing.ownerId !== ownerId) {
    return { ok: false, reason: "owned_by_another" };
  }
  // A token outlives its account: a phone whose account was deleted must not
  // leave a new row behind when it reports in.
  if (!existing && (await db.user.count({ where: { id: ownerId } })) === 0) {
    return { ok: false, reason: "invalid" };
  }

  const now = new Date();
  const shared = {
    nextDnsId: clamp(report.nextDnsId) ?? null,
    vpnRunning: state.vpnRunning,
    batteryOptimizationEnabled:
      typeof report.batteryOptimizationEnabled === "boolean"
        ? report.batteryOptimizationEnabled
        : null,
    androidVersion: clamp(report.androidVersion) ?? null,
    manufacturer: clamp(report.manufacturer) ?? null,
    model: clamp(report.model) ?? null,
    // Older apps don't send it: keep what we know.
    name: clamp(report.name),
    openSteps: cleanSteps(report.openSteps),
    lastSeenAt: now,
  };

  // Preserve the original "connected since" across heartbeats: only stamp a
  // start when protection wasn't already up, so the dashboard shows an uptime
  // rather than the age of the last heartbeat.
  const startedAt =
    state.startedAt !== undefined
      ? state.startedAt
      : state.vpnRunning
        ? (existing?.protectionStartedAt ?? now)
        : null;

  await db.device.upsert({
    where: { deviceId: report.deviceId },
    create: {
      deviceId: report.deviceId,
      ownerId,
      ...shared,
      protectionStartedAt: startedAt,
      protectionStoppedAt: state.stoppedAt ?? null,
      stoppedReason: state.stoppedReason ?? null,
    },
    update: {
      ...shared,
      protectionStartedAt: startedAt,
      ...(state.stoppedAt !== undefined
        ? { protectionStoppedAt: state.stoppedAt }
        : {}),
      ...(state.stoppedReason !== undefined
        ? { stoppedReason: state.stoppedReason }
        : {}),
    },
  });

  await logEvents(db, ownerId, changes(existing, { ...state, openSteps: shared.openSteps }, now.getTime()), report.deviceId);

  // A long silence breaks what we can vouch for, even when the phone never stopped.
  const silent = !existing?.lastSeenAt || now.getTime() - existing.lastSeenAt.getTime() > 24 * 3600_000;
  return { ok: true, deviceId: report.deviceId, steadySince: silent ? null : startedAt };
}

/**
 * Record which phone someone uses, before or without protection. Says nothing about
 * protection: a running one keeps its own state and its own last heartbeat.
 */
export async function introduceDevice(db: PrismaClient, ownerId: string, report: DeviceReport): Promise<ClaimResult> {
  if (!validDeviceId(report.deviceId)) return { ok: false, reason: "invalid" };
  const existing = await db.device.findUnique({
    where: { deviceId: report.deviceId },
    select: { ownerId: true, vpnRunning: true },
  });
  if (!existing) return claimDevice(db, ownerId, report, { vpnRunning: false });
  if (existing.ownerId !== ownerId) return { ok: false, reason: "owned_by_another" };
  await db.device.update({
    where: { deviceId: report.deviceId },
    data: {
      androidVersion: clamp(report.androidVersion),
      manufacturer: clamp(report.manufacturer),
      model: clamp(report.model),
      name: clamp(report.name),
      ...(existing.vpnRunning ? {} : { lastSeenAt: new Date() }),
    },
  });
  return { ok: true, deviceId: report.deviceId, steadySince: null };
}

/**
 * Whether a device's protection is live *right now*.
 *
 * `vpnRunning` alone isn't enough: when an aggressive vendor ROM kills the
 * service outright, the app never gets to report the stop, and the row stays
 * `true` forever. Silence is the signal, so a stale heartbeat counts as down.
 */
export function isProtectionLive(device: {
  vpnRunning: boolean;
  lastSeenAt: Date | null;
}): boolean {
  if (!device.vpnRunning || !device.lastSeenAt) return false;
  return Date.now() - device.lastSeenAt.getTime() < HEARTBEAT_STALE_MS;
}
