import type { BlockCategory } from "./types";
import { normalizeApps } from "./nextdns";
import { cleanDomain } from "./nextdns-settings";

/**
 * NextDNS API integration — SERVER ONLY (never import from a client component).
 *
 * Talks to https://api.nextdns.io with a secret `NEXTDNS_API_KEY`. Graceful by
 * design, exactly like the database: with no key configured every call returns a
 * "not ok" result and the journey degrades to a standard public resolver.
 *
 * Docs: https://nextdns.github.io/api/
 */

const API_BASE = "https://api.nextdns.io";

function apiKey(): string | null {
  return process.env.NEXTDNS_API_KEY?.trim() || null;
}

/** Is a NextDNS API key present in this runtime? (env var configured). */
export function isNextDnsConfigured(): boolean {
  return apiKey() !== null;
}

/** Low-level request. Returns { ok, data }; ok is false when no key / network
 *  error / non-2xx — callers decide what to do. Used by the dashboard editor. */
export async function nextdns(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; data?: unknown }> {
  const key = apiKey();
  if (!key) return { ok: false };
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { "X-Api-Key": key, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    let data: unknown;
    try {
      const json = (await res.json()) as { data?: unknown };
      data = json?.data;
    } catch {
      /* empty body */
    }
    return { ok: res.ok, data };
  } catch {
    return { ok: false };
  }
}

/** List every profile in the connected NextDNS account (id + name). */
export async function listProfiles(): Promise<{ id: string; name: string }[]> {
  const res = await nextdns("GET", "/profiles");
  const list = Array.isArray(res.data) ? res.data : [];
  return list.flatMap((p) => {
    if (p && typeof p === "object" && typeof (p as { id?: unknown }).id === "string") {
      const obj = p as { id: string; name?: unknown };
      const name =
        typeof obj.name === "string" && obj.name.trim() ? obj.name : obj.id;
      return [{ id: obj.id, name }];
    }
    return [];
  });
}

/** Does this profile id exist in the connected NextDNS account? */
export async function profileExists(id: string): Promise<boolean> {
  const res = await nextdns("GET", `/profiles/${id}`);
  return res.ok && Boolean(res.data);
}

/**
 * Map each quiz block category onto its NextDNS parental-control category id.
 * This is the fix for "some categories I chose aren't blocked": previously only
 * porn & gambling were mapped, so social/gaming/streaming silently did nothing.
 * (malware is handled by Security; violence has no NextDNS category — the router
 * fallback resolver and Safe Search cover it.)
 */
const PARENTAL_CATEGORY_MAP: Partial<Record<BlockCategory, string>> = {
  pornography: "porn",
  gambling: "gambling",
  dating: "dating",
  social: "social-networks",
  gaming: "gaming",
  streaming: "video-streaming",
};

/** The NextDNS parental-control category ids implied by these block choices. */
export function quizCategoryIds(block: BlockCategory[]): string[] {
  return block
    .map((c) => PARENTAL_CATEGORY_MAP[c])
    .filter((id): id is string => Boolean(id));
}

export interface ProfileConfig {
  block: BlockCategory[];
  apps: string[];
  safeSearch: boolean;
  blockBypass: boolean;
  /** Specific websites to always block (custom denylist, e.g. "example.com"). */
  denylist?: string[];
  /** The account owner's name — always the first part of the NextDNS name. */
  ownerName?: string;
  /** The other person/family's name, when protecting someone else. */
  beneficiaryName?: string;
  /** An extra distinguishing label the person typed for this profile. */
  profileLabel?: string;
}

/** Sanitize + de-duplicate a custom denylist into clean domains (max 200). */
function cleanDomains(raw: string[] | undefined): string[] {
  const out = new Set<string>();
  for (const x of raw ?? []) {
    const d = cleanDomain(x);
    if (d) out.add(d);
    if (out.size >= 200) break;
  }
  return [...out];
}

/**
 * The NextDNS profile name, composed as:
 *   "<owner> - <beneficiary?> - <profile label?> - Weqaya"
 * Empty parts are dropped; the "Weqaya" brand suffix is always last.
 */
function composeProfileName(config: ProfileConfig): string {
  const clean = (s?: string) =>
    (s ?? "").trim().replace(/\s+/g, " ").replace(/\s*-\s*/g, " ").slice(0, 40);
  const parts = [
    clean(config.ownerName),
    clean(config.beneficiaryName),
    clean(config.profileLabel),
  ].filter(Boolean);
  return [...parts, "Weqaya"].join(" - ");
}

/**
 * Create a NextDNS profile fully configured for these answers, in one POST.
 * Returns the new profile id, or null if no key is set / the API failed.
 *
 * Everything the person asked for is applied: every blockable category is mapped
 * (not just porn/gambling), each chosen app is added as a service, malware turns
 * on the full security suite, and sensible privacy defaults (recommended
 * ads/trackers blocklist) are enabled.
 */
export async function createProfile(
  config: ProfileConfig,
): Promise<string | null> {
  if (!apiKey()) return null;

  const apps = normalizeApps(config.apps);
  const wantsMalware = config.block.includes("malware");

  const body = {
    name: composeProfileName(config),
    security: {
      threatIntelligenceFeeds: true,
      aiThreatDetection: true,
      googleSafeBrowsing: true,
      cryptojacking: true,
      dnsRebinding: true,
      idnHomographs: true,
      typosquatting: true,
      dga: true,
      csam: true,
      // Stricter extras when the person explicitly wants malware protection.
      parking: wantsMalware,
      nrd: wantsMalware,
    },
    privacy: {
      blocklists: [{ id: "nextdns-recommended" }],
      disguisedTrackers: true,
    },
    parentalControl: {
      services: apps.map((id) => ({ id, active: true })),
      categories: quizCategoryIds(config.block).map((id) => ({
        id,
        active: true,
      })),
      safeSearch: config.safeSearch,
      youtubeRestrictedMode: config.safeSearch,
      blockBypass: config.blockBypass,
    },
    settings: { blockPage: { enabled: true } },
  };

  const res = await nextdns("POST", "/profiles", body);
  if (!res.ok) return null;
  const id = (res.data as { id?: unknown } | undefined)?.id;
  if (typeof id !== "string") return null;

  // The custom denylist is a separate sub-resource — NextDNS rejects it in the
  // creation POST — so apply it via its own endpoint afterwards. Best-effort:
  // never fail profile creation just because the denylist couldn't be set.
  const denylist = cleanDomains(config.denylist);
  if (denylist.length > 0) {
    await nextdns(
      "PUT",
      `/profiles/${id}/denylist`,
      denylist.map((d) => ({ id: d, active: true })),
    );
  }

  return id;
}
