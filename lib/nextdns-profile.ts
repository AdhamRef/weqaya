/**
 * Auth-free core for reading and writing a NextDNS profile's settings.
 *
 * Extracted so the web dashboard action and the mobile API route share ONE
 * implementation — and, critically, one enforcement point for the locked
 * (recovery-critical) protections. Two copies of that logic is exactly how a
 * relapse-proofing guarantee quietly rots: a fix lands in one and not the other.
 *
 * Neither function checks permissions — every caller must authorize the request
 * and confirm the person may manage `nextDnsId` BEFORE calling in.
 */

import { nextdns } from "@/lib/nextdns-api";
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

/** Read + parse a profile's current settings (and its name). No auth. */
export async function loadProfileSettings(
  nextDnsId: string,
): Promise<{ ok: boolean; settings?: EditableSettings; name?: string }> {
  const res = await nextdns("GET", `/profiles/${nextDnsId}`);
  if (!res.ok || !res.data) return { ok: false };
  const rawName = (res.data as { name?: unknown }).name;
  return {
    ok: true,
    settings: parseProfile(res.data),
    name: typeof rawName === "string" ? rawName : undefined,
  };
}

/**
 * Write the whole settings object to NextDNS. Each section goes to its own
 * endpoint (arrays via PUT to replace, scalars via PATCH). Input is untrusted
 * and fully sanitized here. Returns ok only when every section saved.
 *
 * The locked protections are forced ON first — this is THE enforcement point:
 * no client, tampered request, or relapse can disable them.
 */
export async function saveProfileSettings(
  nextDnsId: string,
  settings: unknown,
): Promise<{ ok: boolean }> {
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
