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

/**
 * NextDNS is the single protection engine, so any protection means a personal
 * profile. True whenever the person asked to block anything at all.
 */
export function needsNextDns(block: BlockCategory[]): boolean {
  return block.length > 0;
}

/** A blockable app/service (maps to a NextDNS parental-control service id). */
export interface AppService {
  /** NextDNS service id (sent verbatim to the API — must match exactly). */
  id: string;
  /** English display label. */
  label: string;
  /** Logo URL shown beside the label. */
  img: string;
  /** Widely used/known in Egypt — shown first, before the "show more" reveal. */
  popular?: boolean;
}

/** Build a logo URL for a service from its primary domain (favicon service). */
const logo = (domain: string) =>
  `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;

/**
 * Every app NextDNS can block at the service level, with English labels and a
 * logo. Ids are the exact NextDNS parental-control service ids (verified against
 * https://api.nextdns.io/parentalcontrol/services) — do not rename them.
 *
 * Ordered so the apps commonly used/known in Egypt (`popular`) come first; the
 * remainder are revealed behind a "show more" toggle in the UI.
 */
export const APP_SERVICES: AppService[] = [
  // ── Popular in Egypt ──────────────────────────────
  { id: "facebook", label: "Facebook", img: logo("facebook.com"), popular: true },
  { id: "whatsapp", label: "WhatsApp", img: logo("whatsapp.com"), popular: true },
  { id: "messenger", label: "Messenger", img: logo("messenger.com"), popular: true },
  { id: "instagram", label: "Instagram", img: logo("instagram.com"), popular: true },
  { id: "tiktok", label: "TikTok", img: logo("tiktok.com"), popular: true },
  { id: "youtube", label: "YouTube", img: logo("youtube.com"), popular: true },
  { id: "twitter", label: "X (Twitter)", img: logo("twitter.com"), popular: true },
  { id: "snapchat", label: "Snapchat", img: logo("snapchat.com"), popular: true },
  { id: "telegram", label: "Telegram", img: logo("telegram.org"), popular: true },
  { id: "discord", label: "Discord", img: logo("discord.com"), popular: true },
  { id: "reddit", label: "Reddit", img: logo("reddit.com"), popular: true },
  { id: "pinterest", label: "Pinterest", img: logo("pinterest.com"), popular: true },
  { id: "tinder", label: "Tinder", img: logo("tinder.com"), popular: true },
  { id: "netflix", label: "Netflix", img: logo("netflix.com"), popular: true },
  { id: "primevideo", label: "Prime Video", img: logo("primevideo.com"), popular: true },
  { id: "spotify", label: "Spotify", img: logo("spotify.com"), popular: true },
  { id: "chatgpt", label: "ChatGPT", img: logo("openai.com"), popular: true },
  { id: "zoom", label: "Zoom", img: logo("zoom.us"), popular: true },
  { id: "amazon", label: "Amazon", img: logo("amazon.com"), popular: true },
  { id: "skype", label: "Skype", img: logo("skype.com"), popular: true },
  { id: "fortnite", label: "Fortnite", img: logo("epicgames.com"), popular: true },
  { id: "roblox", label: "Roblox", img: logo("roblox.com"), popular: true },
  { id: "minecraft", label: "Minecraft", img: logo("minecraft.net"), popular: true },
  { id: "playstation-network", label: "PlayStation Network", img: logo("playstation.com"), popular: true },
  { id: "xboxlive", label: "Xbox Live", img: logo("xbox.com"), popular: true },
  { id: "steam", label: "Steam", img: logo("steampowered.com"), popular: true },
  { id: "twitch", label: "Twitch", img: logo("twitch.tv"), popular: true },
  // ── The rest (shown via "show more") ──────────────
  { id: "leagueoflegends", label: "League of Legends", img: logo("leagueoflegends.com") },
  { id: "blizzard", label: "Blizzard", img: logo("blizzard.com") },
  { id: "signal", label: "Signal", img: logo("signal.org") },
  { id: "google-chat", label: "Google Chat", img: logo("google.com") },
  { id: "vk", label: "VK", img: logo("vk.com") },
  { id: "tumblr", label: "Tumblr", img: logo("tumblr.com") },
  { id: "9gag", label: "9GAG", img: logo("9gag.com") },
  { id: "imgur", label: "Imgur", img: logo("imgur.com") },
  { id: "bereal", label: "BeReal", img: logo("bere.al") },
  { id: "mastodon", label: "Mastodon", img: logo("joinmastodon.org") },
  { id: "dailymotion", label: "Dailymotion", img: logo("dailymotion.com") },
  { id: "vimeo", label: "Vimeo", img: logo("vimeo.com") },
  { id: "disneyplus", label: "Disney+", img: logo("disneyplus.com") },
  { id: "hbomax", label: "HBO Max", img: logo("hbomax.com") },
  { id: "hulu", label: "Hulu", img: logo("hulu.com") },
  { id: "ebay", label: "eBay", img: logo("ebay.com") },
];

/**
 * Always blocked, for everyone: they show porn, and few people in Egypt depend on
 * them. Telegram, Facebook and the like also carry some, but people need them, so
 * those stay a choice. Mirrored in the app (ALWAYS_BLOCKED_APPS).
 */
export const ALWAYS_BLOCKED_APPS = ["twitter", "reddit", "tumblr", "imgur", "9gag", "vk", "mastodon", "tinder"];

/**
 * The same, for places NextDNS has no app entry for. Added whenever settings are
 * written and left out when they're read, so nobody's own list fills up with them.
 */
export const ALWAYS_BLOCKED_SITES = [
  "bsky.app",
  "bsky.social",
  "onlyfans.com",
  "fansly.com",
  "redgifs.com",
  "pixiv.net",
  "deviantart.com",
];

export const isAlwaysBlockedApp = (id: string) => ALWAYS_BLOCKED_APPS.includes(id);

/** The apps a person can choose about. */
export const CHOOSABLE_APPS = APP_SERVICES.filter((a) => !isAlwaysBlockedApp(a.id));

const APP_IDS = new Set(APP_SERVICES.map((s) => s.id));

/** Keep only ids we actually offer — guards untrusted (URL/DB) input. */
export function normalizeApps(apps: unknown): string[] {
  if (!Array.isArray(apps)) return [];
  return apps.filter((a): a is string => typeof a === "string" && APP_IDS.has(a));
}

/** Display labels for a list of app ids, in catalog order. */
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
  /**
   * The profile's *dedicated* IPv6 pair. Unlike the shared IPv4, these encode
   * the profile id directly, so entering them as a device's DNS applies the
   * personal profile with no app and no IP-linking — this is what lets a plain
   * manual-DNS setup (e.g. on Windows) enforce the chosen blocking.
   */
  ipv6: [string, string];
  /** Where to download the NextDNS desktop/mobile app. */
  appUrl: string;
}

/**
 * Encode a profile id into the hextet suffix NextDNS uses in its dedicated IPv6
 * addresses: 4-hex groups from the right, e.g. "3ba656" → "3b:a656".
 */
function idToHextets(id: string): string {
  let s = id.toLowerCase();
  const groups: string[] = [];
  while (s.length > 4) {
    groups.unshift(s.slice(-4));
    s = s.slice(0, -4);
  }
  groups.unshift(s);
  return groups.join(":");
}

/**
 * Derive a profile's endpoints from its id. Deterministic and public — the id
 * is not a secret (it *is* the DNS address), so this is safe on the client.
 */
export function deriveNextDnsEndpoints(id: string): NextDnsEndpoints {
  const suffix = idToHextets(id);
  return {
    id,
    doh: `https://dns.nextdns.io/${id}`,
    dot: `${id}.dns.nextdns.io`,
    ipv4: ["45.90.28.0", "45.90.30.0"],
    ipv6: [`2a07:a8c0::${suffix}`, `2a07:a8c1::${suffix}`],
    appUrl: "https://apps.nextdns.io",
  };
}
