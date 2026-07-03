import type { BlockCategory } from "./types";

/**
 * NextDNS — the one customizable provider in our catalog.
 *
 * When a person wants to block app/service-level things (social, games,
 * streaming) or specific apps, no fixed public resolver can do it — only a
 * personal NextDNS profile can. This module holds the *pure* pieces (safe to
 * import on the client): which apps we offer, how to detect that NextDNS is
 * needed, and how to derive a profile's DNS endpoints from its id.
 *
 * The actual profile creation (which talks to the NextDNS API with a secret
 * key) lives in `nextdns-api.ts`, imported only from the server.
 */

/** Categories that only a customizable, per-service resolver (NextDNS) can block. */
export const APP_BLOCK_CATEGORIES: BlockCategory[] = [
  "social",
  "gaming",
  "streaming",
];

/**
 * Does this set of block choices call for a personal NextDNS profile? True when
 * the person wants to block app/service-level categories that fixed public
 * resolvers can't handle.
 */
export function needsNextDns(block: BlockCategory[]): boolean {
  return block.some((c) => APP_BLOCK_CATEGORIES.includes(c));
}

/** A blockable app/service (maps to a NextDNS parental-control service id). */
export interface AppService {
  /** NextDNS service id. */
  id: string;
  /** Arabic display label. */
  label: string;
}

/**
 * The apps we let people toggle. NextDNS supports many more, but this curated
 * set covers what families actually ask about — kept simple on purpose.
 */
export const APP_SERVICES: AppService[] = [
  { id: "tiktok", label: "تيك توك" },
  { id: "instagram", label: "إنستغرام" },
  { id: "snapchat", label: "سناب شات" },
  { id: "facebook", label: "فيسبوك" },
  { id: "youtube", label: "يوتيوب" },
  { id: "netflix", label: "نتفليكس" },
  { id: "whatsapp", label: "واتساب" },
  { id: "twitter", label: "إكس (تويتر)" },
  { id: "discord", label: "ديسكورد" },
  { id: "reddit", label: "ريديت" },
  { id: "twitch", label: "تويتش" },
  { id: "telegram", label: "تيليجرام" },
  { id: "pinterest", label: "بينترست" },
  { id: "fortnite", label: "فورتنايت" },
  { id: "roblox", label: "روبلوكس" },
];

const APP_IDS = new Set(APP_SERVICES.map((s) => s.id));

/** Keep only ids we actually offer — guards untrusted (URL/DB) input. */
export function normalizeApps(apps: unknown): string[] {
  if (!Array.isArray(apps)) return [];
  return apps.filter((a): a is string => typeof a === "string" && APP_IDS.has(a));
}

/** Arabic labels for a list of app ids, in catalog order. */
export function appLabels(apps: string[]): string[] {
  return APP_SERVICES.filter((s) => apps.includes(s.id)).map((s) => s.label);
}

/** A NextDNS profile id looks like 6 lowercase hex/alnum characters, e.g. "a1b2c3". */
export function isNextDnsId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-z]{6,8}$/.test(id);
}

/** The DNS endpoints a device uses to point at a specific NextDNS profile. */
export interface NextDnsEndpoints {
  id: string;
  /** DNS-over-HTTPS URL (Windows 11, browsers, apps). */
  doh: string;
  /** DNS-over-TLS hostname (Android "Private DNS", and the NextDNS apps). */
  dot: string;
  /** Generic anycast IPv4 pair (works once the profile is linked / via the app). */
  ipv4: [string, string];
  /** Where to download the NextDNS desktop/mobile app. */
  appUrl: string;
}

/**
 * Derive a profile's endpoints from its id. Deterministic and public — the id
 * is not a secret (it *is* the DNS address), so this is safe on the client.
 */
export function deriveNextDnsEndpoints(id: string): NextDnsEndpoints {
  return {
    id,
    doh: `https://dns.nextdns.io/${id}`,
    dot: `${id}.dns.nextdns.io`,
    ipv4: ["45.90.28.0", "45.90.30.0"],
    appUrl: "https://apps.nextdns.io",
  };
}
