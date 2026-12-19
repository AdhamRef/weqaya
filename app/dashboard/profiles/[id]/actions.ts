"use server";

import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { profileExists, isNextDnsConfigured } from "@/lib/nextdns-api";
import { type EditableSettings } from "@/lib/nextdns-settings";
import { loadProfileSettings, saveProfileSettings } from "@/lib/nextdns-profile";

/** May the signed-in person manage this NextDNS profile? Admins (the NextDNS
 *  account owner) can manage every profile in the account; a regular user can
 *  only manage a profile that appears on one of their own assessments. */
export async function canManageProfile(nextDnsId: string): Promise<boolean> {
  return canManage(nextDnsId);
}

async function canManage(nextDnsId: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  if (user.role === "admin") return profileExists(nextDnsId);
  const db = getDb();
  if (!db) return false;
  try {
    const row = await db.assessment.findFirst({
      where: { nextDnsId, userId: user.id },
      select: { id: true },
    });
    return Boolean(row);
  } catch {
    return false;
  }
}

/** Why a profile couldn't be loaded — lets the page show an accurate message. */
export type LoadFailReason =
  | "unauthenticated" // no signed-in user
  | "not-configured" // NEXTDNS_API_KEY missing in this environment
  | "unauthorized" // signed in, but not allowed to manage this profile
  | "load-failed"; // NextDNS returned an error / profile not found

/** Load the current settings (and name) for a profile the user may manage. */
export async function getNextDnsSettings(nextDnsId: unknown): Promise<{
  ok: boolean;
  settings?: EditableSettings;
  name?: string;
  reason?: LoadFailReason;
  /** Allowlist entries still waiting to go live. */
  pendingAllowlist?: string[];
}> {
  if (typeof nextDnsId !== "string") return { ok: false, reason: "unauthorized" };

  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "unauthenticated" };

  // Most common production failure: the API key isn't set in this environment
  // (e.g. not added to Vercel). Surface it precisely instead of "not found".
  if (!isNextDnsConfigured()) {
    console.error(
      "getNextDnsSettings: NEXTDNS_API_KEY is not set in this environment.",
    );
    return { ok: false, reason: "not-configured" };
  }

  if (!(await canManage(nextDnsId))) return { ok: false, reason: "unauthorized" };

  const loaded = await loadProfileSettings(nextDnsId);
  if (!loaded.ok) {
    console.error(`getNextDnsSettings: NextDNS GET /profiles/${nextDnsId} failed.`);
    return { ok: false, reason: "load-failed" };
  }
  return {
    ok: true,
    settings: loaded.settings,
    name: loaded.name,
    pendingAllowlist: loaded.pendingAllowlist?.map((p) => p.domain) ?? [],
  };
}

/**
 * Save the whole editor state to NextDNS. Auth + ownership are gated here; the
 * actual writes — and the locked-settings enforcement — live in the shared core
 * so the web and the mobile API can never drift on what "locked" means.
 */
export async function saveNextDnsSettings(
  nextDnsId: unknown,
  settings: unknown,
): Promise<{ ok: boolean }> {
  if (typeof nextDnsId !== "string" || !(await canManage(nextDnsId)))
    return { ok: false };
  return saveProfileSettings(nextDnsId, settings);
}
