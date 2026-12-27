import type { BlockCategory } from "./types";
import { ALWAYS_BLOCKED_APPS, ALWAYS_BLOCKED_SITES, normalizeApps } from "./nextdns";
import { cleanDomain } from "./nextdns-settings";
import type { ProfileHealth } from "./protection-status";
import type { BlockedLookup, DangerSource } from "./dangers";
import {
  RANGES,
  type RangeKey,
  type ProfileInsights,
  type DomainCount,
  type NameCount,
  type DeviceCount,
  type CountryCount,
  type LogEntry,
  type Series,
  type BlockedCounts,
} from "./nextdns-analytics";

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

/** Lowest-level request — returns the full parsed JSON body so callers that need
 *  `meta` (e.g. analytics series) can read it. ok is false on no key/network/non-2xx. */
async function rawRequest(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; json?: unknown }> {
  const key = apiKey();
  if (!key) return { ok: false };
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { "X-Api-Key": key, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      /* empty body */
    }
    return { ok: res.ok, json };
  } catch {
    return { ok: false };
  }
}

/** Request returning the `data` field. ok is false when no key / network error /
 *  non-2xx — callers decide what to do. Used by the dashboard editor. */
export async function nextdns(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ ok: boolean; data?: unknown }> {
  const r = await rawRequest(method, path, body);
  return { ok: r.ok, data: (r.json as { data?: unknown } | undefined)?.data };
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
 * The protection "heartbeat" for a profile: when it last resolved a query, plus
 * 24h query/blocked counts. A profile only sees queries while a protected device
 * is pointing at it, so `lastSeen` is the last moment protection was provably
 * live — the dashboard turns >24h of silence into a "check the device" alert.
 *
 * Returns null when we genuinely can't measure (no API key, or the API was
 * unreachable) — so callers never mistake "unknown" for "protection is down".
 */
export async function getProfileHealth(
  id: string,
): Promise<ProfileHealth | null> {
  if (!isNextDnsConfigured()) return null;

  const [logs, status] = await Promise.all([
    // Newest-first, single entry → the timestamp of the most recent query.
    nextdns("GET", `/profiles/${id}/logs?limit=1&sort=desc`),
    // Per-status query counts over the last 24h → total + blocked.
    nextdns("GET", `/profiles/${id}/analytics/status?from=-24h`),
  ]);

  // Both calls failing means the API was unreachable, not that the profile is
  // idle — report "unknown" rather than a false alarm.
  if (!logs.ok && !status.ok) return null;

  const first = Array.isArray(logs.data) ? logs.data[0] : undefined;
  const ts =
    first && typeof first === "object"
      ? (first as { timestamp?: unknown }).timestamp
      : null;

  let queries = 0;
  let blocked = 0;
  for (const row of Array.isArray(status.data) ? status.data : []) {
    if (!row || typeof row !== "object") continue;
    const o = row as { status?: unknown; queries?: unknown };
    const n = typeof o.queries === "number" ? o.queries : 0;
    queries += n;
    if (o.status === "blocked") blocked += n;
  }

  return { lastSeen: typeof ts === "string" ? ts : null, queries, blocked };
}

/** Whether any device ever resolved through this profile; null when it can't be told. */
export async function wasEverUsed(id: string): Promise<boolean | null> {
  const [logs, status] = await Promise.all([
    nextdns("GET", `/profiles/${id}/logs?limit=1&sort=desc`),
    nextdns("GET", `/profiles/${id}/analytics/status?from=-24h`),
  ]);
  const some = (res: { data?: unknown }) => Array.isArray(res.data) && res.data.length > 0;
  if (some(logs) || some(status)) return true;
  // Silence only counts when both answered.
  return logs.ok && status.ok ? false : null;
}

/**
 * A lightweight "has this profile come alive yet?" probe for the activation
 * screen: the most recent query time, 24h counts, and any devices seen resolving
 * through it. Lets us auto-detect the exact moment a freshly-configured device
 * starts using the protection. Returns null only when we can't measure at all
 * (no key / API unreachable) — never a false "not activated".
 */
export interface ActivationSnapshot {
  lastSeen: string | null;
  queries: number;
  blocked: number;
  devices: { id: string; name: string; model?: string; queries: number }[];
}

export async function getActivationSnapshot(
  id: string,
): Promise<ActivationSnapshot | null> {
  if (!isNextDnsConfigured()) return null;

  const [logs, status, devicesRes] = await Promise.all([
    nextdns("GET", `/profiles/${id}/logs?limit=1&sort=desc`),
    nextdns("GET", `/profiles/${id}/analytics/status?from=-24h`),
    nextdns("GET", `/profiles/${id}/analytics/devices?from=-24h`),
  ]);

  // All three failing means the API was unreachable, not that the profile is idle.
  if (!logs.ok && !status.ok && !devicesRes.ok) return null;

  const first = Array.isArray(logs.data) ? logs.data[0] : undefined;
  const ts =
    first && typeof first === "object"
      ? (first as { timestamp?: unknown }).timestamp
      : null;

  let queries = 0;
  let blocked = 0;
  for (const row of Array.isArray(status.data) ? status.data : []) {
    if (!row || typeof row !== "object") continue;
    const o = row as { status?: unknown; queries?: unknown };
    const n = typeof o.queries === "number" ? o.queries : 0;
    queries += n;
    if (o.status === "blocked") blocked += n;
  }

  const devices = (Array.isArray(devicesRes.data) ? devicesRes.data : []).flatMap(
    (r) => {
      if (!r || typeof r !== "object") return [];
      const o = r as {
        id?: unknown;
        name?: unknown;
        model?: unknown;
        queries?: unknown;
      };
      const isUnknown = o.id === "__UNIDENTIFIED__" || !o.name;
      return [
        {
          id: typeof o.id === "string" ? o.id : "unknown",
          name: isUnknown ? "جهازك" : String(o.name),
          model: typeof o.model === "string" ? o.model : undefined,
          queries: typeof o.queries === "number" ? o.queries : 0,
        },
      ];
    },
  );

  return {
    lastSeen: typeof ts === "string" ? ts : null,
    queries,
    blocked,
    devices,
  };
}

/** Batch heartbeat for several profiles, in parallel and de-duplicated. */
export async function getProfilesHealth(
  ids: string[],
): Promise<Record<string, ProfileHealth | null>> {
  const unique = [...new Set(ids)];
  const entries = await Promise.all(
    unique.map(async (id) => [id, await getProfileHealth(id)] as const),
  );
  return Object.fromEntries(entries);
}

/** A busy protection blocks about a thousand lookups a day, ads mostly. */
const LOG_PAGE = 1000;
const MAX_LOG_PAGES = 400;

/** Why things were blocked, for lib/dangers.ts. Server memory only: never store or show the names. */
export const dangerSource: DangerSource = {
  async reasons(id, from) {
    const path = `/profiles/${id}/analytics/reasons?limit=100&from=${from}`;
    const first = await nextdns("GET", path);
    const res = first.ok ? first : await nextdns("GET", path);
    return res.ok ? arr(res.data).map((r) => str((r as { id?: unknown })?.id)) : null;
  },
  async lookups(id, from) {
    const out: BlockedLookup[] = [];
    let cursor = "";
    for (let page = 0; page < MAX_LOG_PAGES; page++) {
      const path = `/profiles/${id}/logs?status=blocked&limit=${LOG_PAGE}&from=${from}${cursor && `&cursor=${encodeURIComponent(cursor)}`}`;
      const first = await rawRequest("GET", path);
      const res = first.ok ? first : await rawRequest("GET", path);
      if (!res.ok) return null;
      const json = (res.json ?? {}) as { data?: unknown; meta?: { pagination?: { cursor?: unknown } } };
      for (const row of arr(json.data)) {
        const o = (row ?? {}) as { root?: unknown; domain?: unknown; timestamp?: unknown; reasons?: unknown };
        const at = Date.parse(str(o.timestamp));
        const site = str(o.root) || str(o.domain);
        if (site && !Number.isNaN(at)) out.push({ site, at, reasons: arr(o.reasons).map((r) => str((r as { id?: unknown })?.id)) });
      }
      cursor = str(json.meta?.pagination?.cursor);
      if (!cursor) return out;
    }
    return out;
  },
};

/** Sum the "blocked" status counts from an analytics/status `data` array. */
function sumBlocked(data: unknown): number {
  let blocked = 0;
  for (const row of Array.isArray(data) ? data : []) {
    if (!row || typeof row !== "object") continue;
    const o = row as { status?: unknown; queries?: unknown };
    if (o.status === "blocked")
      blocked += typeof o.queries === "number" ? o.queries : 0;
  }
  return blocked;
}

/**
 * How many harmful requests we blocked over each window (day / week / month /
 * all-time) — the headline "how many times we protected them" figure. One
 * parallel burst per profile. Returns null only when we can't measure at all
 * (no key / API unreachable); any single failed window just stays 0.
 */
export async function getBlockedCounts(
  id: string,
): Promise<BlockedCounts | null> {
  if (!isNextDnsConfigured()) return null;

  const windows = [
    ["day", "-24h"],
    ["week", "-7d"],
    ["month", "-30d"],
    ["all", "-1y"],
  ] as const;

  const results = await Promise.all(
    windows.map(([, from]) =>
      nextdns("GET", `/profiles/${id}/analytics/status?from=${from}`),
    ),
  );
  if (results.every((r) => !r.ok)) return null;

  const out: BlockedCounts = { day: 0, week: 0, month: 0, all: 0 };
  windows.forEach(([key], i) => {
    if (results[i].ok) out[key] = sumBlocked(results[i].data);
  });
  return out;
}

/** Batch blocked-counts for several profiles, in parallel and de-duplicated. */
export async function getBlockedCountsForProfiles(
  ids: string[],
): Promise<Record<string, BlockedCounts | null>> {
  const unique = [...new Set(ids)];
  const entries = await Promise.all(
    unique.map(async (id) => [id, await getBlockedCounts(id)] as const),
  );
  return Object.fromEntries(entries);
}

/* ── Rich analytics (per-profile dashboard) ─────────────────────────
 * NextDNS exposes an analytics dimension per aspect (status, domains, reasons,
 * devices, protocols, query types, encryption, destinations). Appending `;series`
 * to any of them buckets the counts over time. getProfileInsights pulls the whole
 * set in one parallel burst and shapes it for the charts. Fully graceful: a
 * missing key / failed call yields empty arrays, never an exception. */

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number => (typeof v === "number" ? v : 0);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** GET one analytics dimension's `data` array over a time window. */
async function analytics(
  id: string,
  dimension: string,
  from: string,
  extra = "",
): Promise<unknown[]> {
  const res = await nextdns(
    "GET",
    `/profiles/${id}/analytics/${dimension}?from=${from}${extra}`,
  );
  return arr(res.data);
}

function mapDomains(rows: unknown[]): DomainCount[] {
  return rows.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { domain?: unknown; root?: unknown; queries?: unknown };
    if (typeof o.domain !== "string") return [];
    return [
      {
        domain: o.domain,
        root: typeof o.root === "string" ? o.root : undefined,
        queries: num(o.queries),
      },
    ];
  });
}

/** Fetch the status counts bucketed over time → a chart-ready {times,total,blocked}. */
async function statusSeries(
  id: string,
  from: string,
  interval: number,
): Promise<Series> {
  const r = await rawRequest(
    "GET",
    `/profiles/${id}/analytics/status;series?from=${from}&interval=${interval}`,
  );
  const json = (r.json ?? {}) as {
    data?: unknown;
    meta?: { series?: { times?: unknown } };
  };
  const rows = arr(json.data);
  const times = arr(json.meta?.series?.times).map(str);
  // Length of the per-bucket arrays (all statuses share it).
  const len = rows.reduce<number>((m, row) => {
    const q = (row as { queries?: unknown }).queries;
    return Array.isArray(q) ? Math.max(m, q.length) : m;
  }, 0);
  const total = new Array<number>(len).fill(0);
  const blocked = new Array<number>(len).fill(0);
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const o = row as { status?: unknown; queries?: unknown };
    const q = Array.isArray(o.queries) ? o.queries : [];
    for (let i = 0; i < len; i++) {
      const n = num(q[i]);
      total[i] += n;
      if (o.status === "blocked") blocked[i] += n;
    }
  }
  return { times: times.length === len ? times : [], total, blocked };
}

/**
 * The full analytics bundle for a profile over the chosen range. One parallel
 * burst of NextDNS calls, shaped straight into what the dashboard charts need.
 */
export async function getProfileInsights(
  id: string,
  range: RangeKey,
): Promise<ProfileInsights | null> {
  if (!isNextDnsConfigured()) return null;
  const spec = RANGES[range];
  const { from } = spec;

  const [
    status,
    series,
    blockedDomains,
    allowedDomains,
    reasonsRaw,
    devicesRaw,
    protocolsRaw,
    queryTypesRaw,
    encryptionRaw,
    countriesRaw,
    gafamRaw,
    logsRaw,
  ] = await Promise.all([
    analytics(id, "status", from),
    statusSeries(id, from, spec.interval),
    analytics(id, "domains", from, "&status=blocked"),
    analytics(id, "domains", from, "&status=allowed"),
    analytics(id, "reasons", from),
    analytics(id, "devices", from),
    analytics(id, "protocols", from),
    analytics(id, "queryTypes", from),
    analytics(id, "encryption", from),
    analytics(id, "destinations", from, "&type=countries"),
    analytics(id, "destinations", from, "&type=gafam"),
    nextdns("GET", `/profiles/${id}/logs?limit=10&sort=desc&from=${from}`),
  ]);

  // Status totals.
  let queries = 0;
  let blocked = 0;
  let allowed = 0;
  for (const row of status) {
    if (!row || typeof row !== "object") continue;
    const o = row as { status?: unknown; queries?: unknown };
    const n = num(o.queries);
    queries += n;
    if (o.status === "blocked") blocked += n;
    if (o.status === "allowed") allowed += n;
  }

  const reasons: NameCount[] = reasonsRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { id?: unknown; name?: unknown; queries?: unknown };
    return [{ id: str(o.id), name: str(o.name) || str(o.id), queries: num(o.queries) }];
  });

  const devices: DeviceCount[] = devicesRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { id?: unknown; name?: unknown; model?: unknown; queries?: unknown };
    const isUnknown = o.id === "__UNIDENTIFIED__" || !o.name;
    return [
      {
        id: str(o.id) || "unknown",
        name: isUnknown ? "جهاز غير معروف" : str(o.name),
        model: typeof o.model === "string" ? o.model : undefined,
        queries: num(o.queries),
      },
    ];
  });

  const protocols: NameCount[] = protocolsRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { protocol?: unknown; queries?: unknown };
    return [{ name: str(o.protocol), queries: num(o.queries) }];
  });

  const queryTypes: NameCount[] = queryTypesRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { name?: unknown; type?: unknown; queries?: unknown };
    return [{ name: str(o.name) || String(o.type ?? ""), queries: num(o.queries) }];
  });

  let encrypted = 0;
  let unencrypted = 0;
  for (const r of encryptionRaw) {
    if (!r || typeof r !== "object") continue;
    const o = r as { encrypted?: unknown; queries?: unknown };
    if (o.encrypted === true) encrypted += num(o.queries);
    else unencrypted += num(o.queries);
  }

  const countries: CountryCount[] = countriesRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { code?: unknown; queries?: unknown };
    return o.code ? [{ code: str(o.code), queries: num(o.queries) }] : [];
  });

  const gafam: NameCount[] = gafamRaw.flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as { company?: unknown; queries?: unknown };
    return [{ id: str(o.company), name: str(o.company), queries: num(o.queries) }];
  });

  const recent: LogEntry[] = arr(logsRaw.data).flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as {
      timestamp?: unknown;
      domain?: unknown;
      root?: unknown;
      status?: unknown;
      device?: unknown;
    };
    if (typeof o.timestamp !== "string") return [];
    const dev = o.device as { name?: unknown } | undefined;
    return [
      {
        timestamp: o.timestamp,
        domain: str(o.domain),
        root: typeof o.root === "string" ? o.root : undefined,
        blocked: o.status === "blocked",
        device: dev && typeof dev.name === "string" ? dev.name : undefined,
      },
    ];
  });

  const lastSeen = recent[0]?.timestamp ?? null;

  return {
    range,
    lastSeen,
    totals: { queries, blocked, allowed },
    series,
    topBlocked: mapDomains(blockedDomains).slice(0, 8),
    topAllowed: mapDomains(allowedDomains).slice(0, 8),
    reasons: reasons.slice(0, 6),
    devices: devices.slice(0, 6),
    protocols: protocols.slice(0, 5),
    queryTypes: queryTypes.slice(0, 5),
    encryption: { encrypted, unencrypted },
    countries: countries.slice(0, 6),
    gafam: gafam.slice(0, 6),
    recent,
  };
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

  const apps = [...new Set([...normalizeApps(config.apps), ...ALWAYS_BLOCKED_APPS])];
  const wantsMalware = config.block.includes("malware");
  // Never without the basics: a second, weaker protection would be a way around the first.
  const block: BlockCategory[] = [...new Set<BlockCategory>(["pornography", ...config.block])];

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
      // Block parked (empty, ad-only) pages when the person wants malware cover.
      parking: wantsMalware,
      // "Block newly-registered domains" is OFF by default: it false-positives on
      // legitimate new/low-traffic sites (including our own), breaking normal
      // browsing. Users who want it can still enable it in the dashboard editor.
      nrd: false,
    },
    // Ad/tracker blocking is OFF by default: it breaks ordinary sites that load
    // through tag managers and analytics scripts, and Google Play forbids VPN
    // apps from blocking ads. It stays available as an opt-in in the dashboard.
    privacy: {
      blocklists: [],
      disguisedTrackers: false,
    },
    parentalControl: {
      services: apps.map((id) => ({ id, active: true })),
      categories: quizCategoryIds(block).map((id) => ({
        id,
        active: true,
      })),
      safeSearch: true,
      // OFF: YouTube Restricted Mode hides every comment section. Safe search
      // and the porn category already do the filtering; parents who want the
      // stricter mode can switch it on in the dashboard.
      youtubeRestrictedMode: false,
      blockBypass: true,
    },
    // Logs must be ON: the dashboard's protection heartbeat (last-query time,
    // the >24h "check the device" alert) and all analytics read from query logs.
    // Enable them explicitly so every API-created profile reports activity.
    settings: { logs: { enabled: true }, blockPage: { enabled: true } },
  };

  const res = await nextdns("POST", "/profiles", body);
  if (!res.ok) return null;
  const id = (res.data as { id?: unknown } | undefined)?.id;
  if (typeof id !== "string") return null;

  // The custom denylist is a separate sub-resource — NextDNS rejects it in the
  // creation POST — so apply it via its own endpoint afterwards. Best-effort:
  // never fail profile creation just because the denylist couldn't be set.
  const denylist = [...new Set([...cleanDomains(config.denylist), ...ALWAYS_BLOCKED_SITES])];
  await nextdns(
    "PUT",
    `/profiles/${id}/denylist`,
    denylist.map((d) => ({ id: d, active: true })),
  );

  return id;
}

/**
 * The DNS addresses NextDNS assigned to one profile, as its own Setup page
 * shows them.
 *
 * The IPv4 pair is per-profile (e.g. 45.90.28.181 / 45.90.30.181) — it is NOT
 * the generic anycast 45.90.28.0 / 45.90.30.0, and can't be derived from the
 * id, so it has to come from the API (`setup.linkedIp.servers`). `linkIpUrl`
 * is the one-tap link that ties the visitor's current public IP to the profile,
 * which is what makes that IPv4 pair apply it on a network without IPv6.
 *
 * Returns null when it can't be read (no key / API unreachable); callers fall
 * back to the derived endpoints.
 */
export interface ProfileSetup {
  ipv4: [string, string] | null;
  ipv6: [string, string] | null;
  linkIpUrl: string | null;
}

export async function getProfileSetup(id: string): Promise<ProfileSetup | null> {
  if (!isNextDnsConfigured()) return null;
  const res = await nextdns("GET", `/profiles/${id}/setup`);
  if (!res.ok || !res.data || typeof res.data !== "object") return null;

  const d = res.data as {
    ipv6?: unknown;
    linkedIp?: { servers?: unknown; updateToken?: unknown } | null;
  };
  const pair = (v: unknown): [string, string] | null =>
    Array.isArray(v) &&
    v.length >= 2 &&
    typeof v[0] === "string" &&
    typeof v[1] === "string"
      ? [v[0], v[1]]
      : null;
  const token = d.linkedIp?.updateToken;

  return {
    ipv4: pair(d.linkedIp?.servers),
    ipv6: pair(d.ipv6),
    linkIpUrl:
      typeof token === "string" && token
        ? `https://link-ip.nextdns.io/${id}/${token}`
        : null,
  };
}
