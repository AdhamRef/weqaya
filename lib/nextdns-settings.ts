/**
 * NextDNS settings catalog — the options we expose in the dashboard editor, with
 * Arabic labels. Pure and client-safe (no secrets, no server imports): the editor
 * imports the catalogs, the server actions import the parse/serialize helpers.
 *
 * Ids match NextDNS API ids exactly (see https://nextdns.github.io/api/).
 */

export interface NextDnsOption {
  id: string;
  label: string;
  description?: string;
}

/** Parental-control content categories. */
export const PARENTAL_CATEGORIES: NextDnsOption[] = [
  { id: "porn", label: "المحتوى الإباحي" },
  { id: "gambling", label: "المقامرة والرهان" },
  { id: "dating", label: "مواقع المواعدة" },
  { id: "piracy", label: "مواقع القرصنة والتحميل غير القانوني" },
  { id: "social-networks", label: "شبكات التواصل الاجتماعي" },
  { id: "gaming", label: "الألعاب" },
  { id: "video-streaming", label: "منصات البث والفيديو" },
];

/** Security protections (all booleans under /security). */
export const SECURITY_OPTIONS: NextDnsOption[] = [
  {
    id: "threatIntelligenceFeeds",
    label: "خلاصات استخبارات التهديدات",
    description: "حجب النطاقات الخبيثة المعروفة من مصادر متعددة.",
  },
  {
    id: "aiThreatDetection",
    label: "كشف التهديدات بالذكاء الاصطناعي",
    description: "اكتشاف النطاقات الخبيثة الجديدة تلقائيًا.",
  },
  {
    id: "googleSafeBrowsing",
    label: "تصفّح جوجل الآمن",
    description: "الاستفادة من قاعدة بيانات جوجل للمواقع الخطرة.",
  },
  {
    id: "cryptojacking",
    label: "حجب تعدين العملات الخفي",
    description: "منع المواقع من استغلال جهازك للتعدين.",
  },
  {
    id: "dnsRebinding",
    label: "الحماية من إعادة ربط DNS",
    description: "منع هجمات DNS Rebinding على شبكتك المنزلية.",
  },
  {
    id: "idnHomographs",
    label: "حجب النطاقات المضلِّلة",
    description: "منع النطاقات التي تحاكي مواقع شهيرة بأحرف مشابهة.",
  },
  {
    id: "typosquatting",
    label: "الحماية من الأخطاء الإملائية",
    description: "منع النطاقات المزيّفة القريبة من أسماء مشهورة.",
  },
  {
    id: "dga",
    label: "حجب النطاقات المولّدة آليًا (DGA)",
    description: "منع النطاقات التي تنشئها البرمجيات الخبيثة.",
  },
  {
    id: "nrd",
    label: "حجب النطاقات المُسجّلة حديثًا",
    description: "النطاقات الجديدة كثيرًا ما تُستخدم في الاحتيال.",
  },
  {
    id: "ddns",
    label: "حجب نطاقات DNS الديناميكي",
  },
  {
    id: "parking",
    label: "حجب صفحات الإيقاف",
    description: "منع النطاقات المركونة المليئة بالإعلانات.",
  },
  {
    id: "csam",
    label: "حجب مواد الاعتداء على الأطفال",
  },
];

/** Popular privacy blocklists (ads & trackers). */
export const PRIVACY_BLOCKLISTS: NextDnsOption[] = [
  { id: "nextdns-recommended", label: "قائمة NextDNS الموصى بها" },
  { id: "oisd", label: "OISD" },
  { id: "1hosts-lite", label: "1Hosts (Lite)" },
  { id: "adguard-dns-filter", label: "AdGuard DNS Filter" },
  { id: "energized-ultimate", label: "Energized Ultimate" },
  { id: "stevenblack", label: "StevenBlack" },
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
    denylist: activeIds(p.denylist),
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
