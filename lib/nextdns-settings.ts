/**
 * NextDNS settings catalog — the options we expose in the dashboard editor, with
 * Arabic labels. Pure and client-safe (no secrets, no server imports): the editor
 * imports the catalogs, the server actions import the parse/serialize helpers.
 *
 * Ids match NextDNS API ids exactly (see https://nextdns.github.io/api/).
 */

import { ALWAYS_BLOCKED_APPS, ALWAYS_BLOCKED_SITES } from "@/lib/nextdns";

export interface NextDnsOption {
  id: string;
  label: string;
  description?: string;
  /** Show a "موصى به" badge and, for a plain default, nudge the user toward it. */
  recommended?: boolean;
  /** Tuck behind the "advanced options" reveal so first-timers aren't overwhelmed. */
  advanced?: boolean;
}

/** Parental-control content categories. */
export const PARENTAL_CATEGORIES: NextDnsOption[] = [
  { id: "porn", label: "المحتوى الإباحي", description: "المواقع الإباحية والمحتوى غير اللائق." },
  { id: "gambling", label: "المقامرة والرهان", description: "الكازينوهات ومواقع الرهان والقمار." },
  { id: "dating", label: "مواقع المواعدة", description: "تطبيقات ومواقع التعارف والمواعدة." },
  { id: "piracy", label: "القرصنة والتحميل غير القانوني", description: "مواقع تحميل الأفلام والبرامج المقرصنة." },
  { id: "social-networks", label: "شبكات التواصل", description: "فيسبوك وإنستغرام وتيك توك وإكس وغيرها." },
  { id: "gaming", label: "الألعاب", description: "مواقع ومنصات الألعاب الإلكترونية." },
  { id: "video-streaming", label: "منصات البث والفيديو", description: "يوتيوب ونتفليكس ومنصات مشاهدة الفيديو." },
];

/**
 * Security protections (all booleans under /security). The first few are marked
 * `recommended` and shown by default; the rest are `advanced` (deeper technical
 * protections) so a non-technical user isn't faced with a wall of jargon.
 */
export const SECURITY_OPTIONS: NextDnsOption[] = [
  {
    id: "threatIntelligenceFeeds",
    label: "حجب المواقع الخبيثة",
    description: "يمنع المواقع الضارة المعروفة من الفتح على أجهزتك.",
    recommended: true,
  },
  {
    id: "aiThreatDetection",
    label: "كشف التهديدات الجديدة",
    description: "يكتشف المواقع الخطيرة الجديدة تلقائيًا بالذكاء الاصطناعي.",
    recommended: true,
  },
  {
    id: "googleSafeBrowsing",
    label: "تصفّح جوجل الآمن",
    description: "يستعين بقائمة جوجل للمواقع الاحتيالية والخطرة.",
    recommended: true,
  },
  {
    id: "csam",
    label: "حجب محتوى إيذاء الأطفال",
    description: "يحجب المواقع المرتبطة بالاعتداء على الأطفال.",
    recommended: true,
  },
  {
    id: "cryptojacking",
    label: "منع تعدين العملات الخفي",
    description: "يمنع المواقع من استغلال جهازك لتعدين العملات وإبطائه.",
  },
  {
    id: "dnsRebinding",
    label: "الحماية من هجمات الشبكة المنزلية",
    description: "يحمي أجهزتك المنزلية من نوع متقدّم من الاختراق.",
    advanced: true,
  },
  {
    id: "idnHomographs",
    label: "حجب المواقع المضلِّلة",
    description: "يحجب المواقع المزيّفة التي تستخدم أحرفًا تشبه مواقع شهيرة.",
    advanced: true,
  },
  {
    id: "typosquatting",
    label: "الحماية من الأخطاء الإملائية",
    description: "يحجب المواقع المزيّفة القريبة إملائيًا من الأسماء المشهورة (مثل googel).",
    advanced: true,
  },
  {
    id: "dga",
    label: "حجب العناوين المولّدة آليًا",
    description: "يحجب العناوين التي تنشئها البرمجيات الخبيثة تلقائيًا.",
    advanced: true,
  },
  {
    id: "nrd",
    label: "حجب المواقع المُسجّلة حديثًا",
    description: "المواقع الجديدة جدًا كثيرًا ما تُستخدم في الاحتيال.",
    advanced: true,
  },
  {
    id: "ddns",
    label: "حجب العناوين المتغيّرة (DNS الديناميكي)",
    description: "خيار تقني متقدّم لحجب العناوين التي تتغيّر باستمرار.",
    advanced: true,
  },
  {
    id: "parking",
    label: "حجب الصفحات الفارغة",
    description: "يحجب الصفحات المهجورة المليئة بالإعلانات فقط.",
    advanced: true,
  },
];

/**
 * Popular privacy blocklists (ads & trackers). Relabeled from raw brand names
 * into plain "how strong" language — one choice is enough for most people.
 */
export const PRIVACY_BLOCKLISTS: NextDnsOption[] = [
  {
    id: "nextdns-recommended",
    label: "الحماية الموصى بها",
    description: "الخيار الأفضل لمعظم الناس — يحجب الإعلانات والمتتبّعات بتوازن ممتاز.",
    recommended: true,
  },
  {
    id: "oisd",
    label: "حماية شاملة",
    description: "قائمة موثوقة تحجب أغلب الإعلانات والمتتبّعات.",
  },
  {
    id: "1hosts-lite",
    label: "حماية خفيفة",
    description: "حجب أساسي وسريع دون مبالغة.",
  },
  {
    id: "adguard-dns-filter",
    label: "حماية AdGuard",
    description: "قائمة قوية متخصّصة في حجب الإعلانات.",
  },
  {
    id: "energized-ultimate",
    label: "حماية صارمة جدًا",
    description: "حجب مكثّف — قد يعطّل بعض المواقع أحيانًا.",
  },
  {
    id: "stevenblack",
    label: "قائمة المجتمع",
    description: "قائمة مفتوحة واسعة الانتشار يديرها المجتمع.",
  },
];

/** Native OS/device tracking to block. */
export const PRIVACY_NATIVES: NextDnsOption[] = [
  { id: "apple", label: "أبل" },
  { id: "samsung", label: "سامسونج" },
  { id: "huawei", label: "هواوي" },
  { id: "windows", label: "ويندوز" },
  { id: "xiaomi", label: "شاومي" },
  { id: "amazon", label: "أمازون" },
  { id: "roku", label: "روكو" },
  { id: "sonos", label: "سونوس" },
];

const SECURITY_IDS = SECURITY_OPTIONS.map((o) => o.id);

/** The editable shape shared between the settings page, editor, and actions. */
export interface EditableSettings {
  categories: string[];
  services: string[];
  safeSearch: boolean;
  youtubeRestrictedMode: boolean;
  blockBypass: boolean;
  security: Record<string, boolean>;
  blocklists: string[];
  natives: string[];
  disguisedTrackers: boolean;
  allowAffiliate: boolean;
  denylist: string[];
  allowlist: string[];
}

/* ── Locked (mandatory) protections ───────────────────
   A self-lockout / commitment device: recovery-critical protections that must
   never be switched off — so a moment of weakness (relapse) can't unlock adult
   content. These are rendered disabled in the UI *and* force-enforced on the
   server, so even a crafted request or a stale client can't disable them. */

/** Parental-control categories that are always blocked. */
export const LOCKED_CATEGORIES = ["porn"] as const;

/** Security protections that are always on (child-safety etc.). */
export const LOCKED_SECURITY = ["csam"] as const;

/** Boolean controls that are always on (search + bypass hardening). */
export const LOCKED_CONTROLS = [
  "safeSearch",
  "blockBypass",
] as const;

export function isLockedCategory(id: string): boolean {
  return (LOCKED_CATEGORIES as readonly string[]).includes(id);
}
export function isLockedSecurity(id: string): boolean {
  return (LOCKED_SECURITY as readonly string[]).includes(id);
}
export function isLockedControl(id: string): boolean {
  return (LOCKED_CONTROLS as readonly string[]).includes(id);
}

/**
 * Force every locked protection ON, regardless of the incoming value. Applied
 * both when seeding the editor (so locked toggles show as on) and inside the
 * save action (so a tampered payload can never turn them off).
 */
export function enforceLockedSettings<T extends Partial<EditableSettings>>(
  s: T,
): T {
  const categories = [
    ...new Set([...(s.categories ?? []), ...LOCKED_CATEGORIES]),
  ];
  const security = { ...(s.security ?? {}) };
  for (const id of LOCKED_SECURITY) security[id] = true;
  return {
    ...s,
    categories,
    services: [...new Set([...(s.services ?? []), ...ALWAYS_BLOCKED_APPS])],
    security,
    // Only the LOCKED_CONTROLS are forced. YouTube restricted mode is the
    // parent's choice — forcing it here silently reverted every "off" save.
    safeSearch: true,
    blockBypass: true,
  };
}

function activeIds(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(
      (x): x is { id: string; active?: boolean } =>
        Boolean(x) &&
        typeof (x as { id?: unknown }).id === "string" &&
        (x as { active?: unknown }).active !== false,
    )
    .map((x) => x.id);
}

function ids(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(
      (x): x is { id: string } =>
        Boolean(x) && typeof (x as { id?: unknown }).id === "string",
    )
    .map((x) => x.id);
}

/** Parse a raw NextDNS profile (GET response `data`) into editable settings. */
export function parseProfile(raw: unknown): EditableSettings {
  const p = (raw ?? {}) as Record<string, unknown>;
  const parental = (p.parentalControl ?? {}) as Record<string, unknown>;
  const security = (p.security ?? {}) as Record<string, unknown>;
  const privacy = (p.privacy ?? {}) as Record<string, unknown>;

  const securityState: Record<string, boolean> = {};
  for (const key of SECURITY_IDS) securityState[key] = security[key] === true;

  return {
    categories: activeIds(parental.categories),
    services: activeIds(parental.services),
    safeSearch: parental.safeSearch === true,
    youtubeRestrictedMode: parental.youtubeRestrictedMode === true,
    blockBypass: parental.blockBypass === true,
    security: securityState,
    blocklists: ids(privacy.blocklists),
    natives: ids(privacy.natives),
    disguisedTrackers: privacy.disguisedTrackers === true,
    allowAffiliate: privacy.allowAffiliate === true,
    denylist: activeIds(p.denylist).filter((d) => !ALWAYS_BLOCKED_SITES.includes(d)),
    allowlist: activeIds(p.allowlist),
  };
}

/** Keep only known security ids, coerced to booleans (for PATCH /security). */
export function normalizeSecurity(input: unknown): Record<string, boolean> {
  const src = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, boolean> = {};
  for (const key of SECURITY_IDS) out[key] = src[key] === true;
  return out;
}

/** Loosely validate + normalize a domain (strip scheme/path, lowercase). */
export function cleanDomain(raw: string): string | null {
  const host = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^\*\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
}
