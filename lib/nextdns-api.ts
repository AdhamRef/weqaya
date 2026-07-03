import type { BlockCategory } from "./types";
import { normalizeApps } from "./nextdns";

/**
 * NextDNS API integration — SERVER ONLY (never import from a client component).
 *
 * Talks to https://api.nextdns.io with a secret `NEXTDNS_API_KEY`. Graceful by
 * design, exactly like the database: with no key configured, `createProfile`
 * returns null and the journey degrades to a standard public resolver — nothing
 * crashes. With a key, it provisions a personal profile matching the person's
 * choices and returns its id.
 *
 * Docs: https://nextdns.github.io/api/
 */

const API_BASE = "https://api.nextdns.io";

export interface ProfileConfig {
  block: BlockCategory[];
  apps: string[];
  safeSearch: boolean;
  blockBypass: boolean;
  /** Person's name — becomes the profile's name in NextDNS ("وقاية — <name>"). */
  name?: string;
}

/** A tidy, safe profile name for NextDNS. */
function profileName(name?: string): string {
  const clean = (name ?? "").trim().slice(0, 60);
  return clean ? `وقاية — ${clean}` : "وقاية";
}

/** Map our block categories onto NextDNS parental-control category ids. */
function parentalCategories(block: BlockCategory[]) {
  const ids: string[] = [];
  if (block.includes("pornography")) ids.push("porn");
  if (block.includes("gambling")) ids.push("gambling");
  return ids.map((id) => ({ id, active: true }));
}

async function api(
  key: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "X-Api-Key": key,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    // Never let a slow API stall the assessment for long.
    signal: AbortSignal.timeout(8000),
  });
}

/**
 * Create and configure a NextDNS profile for these answers.
 * Returns the new profile id, or null if no key is set / the API failed.
 * The core create must succeed; each configuration PATCH is best-effort so a
 * single failing setting never denies the person their profile.
 */
export async function createProfile(
  config: ProfileConfig,
): Promise<string | null> {
  const key = process.env.NEXTDNS_API_KEY?.trim();
  if (!key) return null;

  const apps = normalizeApps(config.apps);

  let id: string;
  try {
    const res = await api(key, "POST", "/profiles", {
      name: profileName(config.name),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { id?: unknown } };
    if (!json?.data || typeof json.data.id !== "string") return null;
    id = json.data.id;
  } catch {
    return null;
  }

  // Configure parental control (apps + categories + toggles) — best-effort.
  try {
    await api(key, "PATCH", `/profiles/${id}/parentalControl`, {
      services: apps.map((s) => ({ id: s, active: true })),
      categories: parentalCategories(config.block),
      safeSearch: config.safeSearch,
      youtubeRestrictedMode: apps.includes("youtube") ? false : config.safeSearch,
      blockBypass: config.blockBypass,
    });
  } catch {
    /* keep the profile even if tuning failed */
  }

  // Turn on threat protection when malware blocking was requested.
  if (config.block.includes("malware")) {
    try {
      await api(key, "PATCH", `/profiles/${id}/security`, {
        threatIntelligenceFeeds: true,
        googleSafeBrowsing: true,
        aiThreatDetection: true,
      });
    } catch {
      /* best-effort */
    }
  }

  return id;
}
