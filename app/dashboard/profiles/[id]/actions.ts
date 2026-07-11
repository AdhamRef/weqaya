"use server";

import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { nextdns, profileExists, isNextDnsConfigured } from "@/lib/nextdns-api";
import { APP_SERVICES } from "@/lib/nextdns";
import {
  parseProfile,
  normalizeSecurity,
  cleanDomain,
  enforceLockedSettings,
  PARENTAL_CATEGORIES,
  PRIVACY_BLOCKLISTS,
  PRIVACY_NATIVES,
  type EditableSettings,
} from "@/lib/nextdns-settings";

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

  const res = await nextdns("GET", `/profiles/${nextDnsId}`);
  if (!res.ok || !res.data) {
    console.error(
      `getNextDnsSettings: NextDNS GET /profiles/${nextDnsId} failed.`,
    );
    return { ok: false, reason: "load-failed" };
  }
  const rawName = (res.data as { name?: unknown }).name;
  return {
    ok: true,
    settings: parseProfile(res.data),
    name: typeof rawName === "string" ? rawName : undefined,
  };
}

const CATEGORY_IDS = new Set(PARENTAL_CATEGORIES.map((o) => o.id));
const SERVICE_IDS = new Set(APP_SERVICES.map((s) => s.id));
const BLOCKLIST_IDS = new Set(PRIVACY_BLOCKLISTS.map((o) => o.id));
const NATIVE_IDS = new Set(PRIVACY_NATIVES.map((o) => o.id));

/** Keep only known ids, de-duplicated. */
function keep(arr: unknown, allowed: Set<string>): string[] {
  const list = Array.isArray(arr) ? arr : [];
  return [
    ...new Set(
      list.filter((x): x is string => typeof x === "string" && allowed.has(x)),
    ),
  ];
}

function cleanDomains(arr: unknown): string[] {
  const list = Array.isArray(arr) ? arr : [];
  const out = new Set<string>();
  for (const x of list) {
    if (typeof x !== "string") continue;
    const d = cleanDomain(x);
    if (d) out.add(d);
    if (out.size >= 200) break;
  }
  return [...out];
}

/**
 * Save the whole editor state to NextDNS. Each section goes to its own endpoint
 * (arrays via PUT to replace, scalar objects via PATCH). Input is untrusted and
 * fully sanitized here. Returns ok only when every section saved.
 */
export async function saveNextDnsSettings(
  nextDnsId: unknown,
  settings: unknown,
): Promise<{ ok: boolean }> {
  if (typeof nextDnsId !== "string" || !(await canManage(nextDnsId)))
    return { ok: false };

  // Force the locked (recovery-critical) protections ON before building the
  // payload — this is the real enforcement point: no client, tampered request,
  // or relapse can ever disable them.
  const s = enforceLockedSettings((settings ?? {}) as Partial<EditableSettings>);
  const base = `/profiles/${nextDnsId}`;

  const results = await Promise.all([
    nextdns(
      "PUT",
      `${base}/parentalControl/categories`,
      keep(s.categories, CATEGORY_IDS).map((id) => ({ id, active: true })),
    ),
    nextdns(
      "PUT",
      `${base}/parentalControl/services`,
      keep(s.services, SERVICE_IDS).map((id) => ({ id, active: true })),
    ),
    nextdns("PATCH", `${base}/parentalControl`, {
      safeSearch: s.safeSearch === true,
      youtubeRestrictedMode: s.youtubeRestrictedMode === true,
      blockBypass: s.blockBypass === true,
    }),
    nextdns("PATCH", `${base}/security`, normalizeSecurity(s.security)),
    nextdns(
      "PUT",
      `${base}/privacy/blocklists`,
      keep(s.blocklists, BLOCKLIST_IDS).map((id) => ({ id })),
    ),
    nextdns(
      "PUT",
      `${base}/privacy/natives`,
      keep(s.natives, NATIVE_IDS).map((id) => ({ id })),
    ),
    nextdns("PATCH", `${base}/privacy`, {
      disguisedTrackers: s.disguisedTrackers === true,
      allowAffiliate: s.allowAffiliate === true,
    }),
    nextdns(
      "PUT",
      `${base}/denylist`,
      cleanDomains(s.denylist).map((id) => ({ id, active: true })),
    ),
    nextdns(
      "PUT",
      `${base}/allowlist`,
      cleanDomains(s.allowlist).map((id) => ({ id, active: true })),
    ),
  ]);

  return { ok: results.every((r) => r.ok) };
}
