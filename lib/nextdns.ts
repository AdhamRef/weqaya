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

/** Where our own site serves an app's logo (app/api/app-icon). */
const logo = (id: string) => `/api/app-icon/${id}`;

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
  { id: "facebook", label: "Facebook", img: logo("facebook"), popular: true },
  { id: "whatsapp", label: "WhatsApp", img: logo("whatsapp"), popular: true },
  { id: "messenger", label: "Messenger", img: logo("messenger"), popular: true },
  { id: "instagram", label: "Instagram", img: logo("instagram"), popular: true },
  { id: "tiktok", label: "TikTok", img: logo("tiktok"), popular: true },
  { id: "youtube", label: "YouTube", img: logo("youtube"), popular: true },
  { id: "twitter", label: "X (Twitter)", img: logo("twitter"), popular: true },
  { id: "snapchat", label: "Snapchat", img: logo("snapchat"), popular: true },
  { id: "telegram", label: "Telegram", img: logo("telegram"), popular: true },
  { id: "discord", label: "Discord", img: logo("discord"), popular: true },
  { id: "reddit", label: "Reddit", img: logo("reddit"), popular: true },
  { id: "pinterest", label: "Pinterest", img: logo("pinterest"), popular: true },
  { id: "tinder", label: "Tinder", img: logo("tinder"), popular: true },
  { id: "netflix", label: "Netflix", img: logo("netflix"), popular: true },
  { id: "primevideo", label: "Prime Video", img: logo("primevideo"), popular: true },
  { id: "spotify", label: "Spotify", img: logo("spotify"), popular: true },
  { id: "chatgpt", label: "ChatGPT", img: logo("chatgpt"), popular: true },
  { id: "zoom", label: "Zoom", img: logo("zoom"), popular: true },
  { id: "amazon", label: "Amazon", img: logo("amazon"), popular: true },
  { id: "skype", label: "Skype", img: logo("skype"), popular: true },
  { id: "fortnite", label: "Fortnite", img: logo("fortnite"), popular: true },
  { id: "roblox", label: "Roblox", img: logo("roblox"), popular: true },
  { id: "minecraft", label: "Minecraft", img: logo("minecraft"), popular: true },
  { id: "playstation-network", label: "PlayStation Network", img: logo("playstation-network"), popular: true },
  { id: "xboxlive", label: "Xbox Live", img: logo("xboxlive"), popular: true },
  { id: "steam", label: "Steam", img: logo("steam"), popular: true },
  { id: "twitch", label: "Twitch", img: logo("twitch"), popular: true },
  // ── The rest (shown via "show more") ──────────────
  { id: "leagueoflegends", label: "League of Legends", img: logo("leagueoflegends") },
  { id: "blizzard", label: "Blizzard", img: logo("blizzard") },
  { id: "signal", label: "Signal", img: logo("signal") },
  { id: "google-chat", label: "Google Chat", img: logo("google-chat") },
  { id: "vk", label: "VK", img: logo("vk") },
  { id: "tumblr", label: "Tumblr", img: logo("tumblr") },
  { id: "9gag", label: "9GAG", img: logo("9gag") },
  { id: "imgur", label: "Imgur", img: logo("imgur") },
  { id: "bereal", label: "BeReal", img: logo("bereal") },
  { id: "mastodon", label: "Mastodon", img: logo("mastodon") },
  { id: "dailymotion", label: "Dailymotion", img: logo("dailymotion") },
  { id: "vimeo", label: "Vimeo", img: logo("vimeo") },
  { id: "disneyplus", label: "Disney+", img: logo("disneyplus") },
  { id: "hbomax", label: "HBO Max", img: logo("hbomax") },
  { id: "hulu", label: "Hulu", img: logo("hulu") },
  { id: "ebay", label: "eBay", img: logo("ebay") },
];

/**
 * The site whose icon is each app's logo: not always its main one, which can carry
 * a tiny icon. Skype has none left (its site shows Teams), so its tile is the name alone.
 */
const LOGO_DOMAINS: Record<string, string> = {
  facebook: "facebook.com",
  whatsapp: "business.whatsapp.com",
  messenger: "messenger.com",
  instagram: "instagram.com",
  tiktok: "developers.tiktok.com",
  youtube: "youtube.com",
  twitter: "x.com",
  snapchat: "snapchat.com",
  telegram: "telegram.org",
  discord: "discord.com",
  reddit: "reddit.com",
  pinterest: "pinterest.com",
  tinder: "tinder.com",
  netflix: "netflix.com",
  primevideo: "primevideo.com",
  spotify: "support.spotify.com",
  chatgpt: "chatgpt.com",
  zoom: "app.zoom.us",
  amazon: "amazon.com",
  fortnite: "fortnite.com",
  roblox: "roblox.com",
  minecraft: "minecraft.net",
  "playstation-network": "playstation.com",
  xboxlive: "xbox.com",
  steam: "steampowered.com",
  twitch: "dev.twitch.tv",
  leagueoflegends: "leagueoflegends.com",
  blizzard: "blizzard.com",
  signal: "signal.me",
  "google-chat": "chat.google.com",
  vk: "vk.com",
  tumblr: "tumblr.com",
  "9gag": "9gag.com",
  imgur: "imgur.com",
  bereal: "bere.al",
  mastodon: "mastodon.social",
  dailymotion: "dailymotion.com",
  vimeo: "vimeo.com",
  disneyplus: "disneyplus.com",
  hbomax: "hbomax.com",
  hulu: "hulu.com",
};

/** Where an app's logo is fetched from. Only for apps we list. */
export function logoSource(id: string): string | undefined {
  if (id === "ebay") return "https://www.ebay.com/apple-touch-icon.png";
  return Object.hasOwn(LOGO_DOMAINS, id) ? `https://www.google.com/s2/favicons?sz=128&domain=${LOGO_DOMAINS[id]}` : undefined;
}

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
