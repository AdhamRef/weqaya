/**
 * Weqaya domain model.
 *
 * These types are the shared language between the questionnaire, the
 * recommendation engine, the persistence layer, and (eventually) the
 * dashboard and admin. Keep them provider-agnostic so we can grow beyond
 * DNS into apps, extensions, and agents without a rewrite.
 */

/** Who the person is protecting. */
export type Audience =
  | "self"
  | "child"
  | "teen"
  | "family"
  | "organization"
  | "someone_else"
  | "another_family";

/** Categories of content a user may want to block. */
export type BlockCategory =
  | "pornography"
  | "malware"
  | "violence"
  | "gambling"
  | "dating"
  | "social"
  | "gaming"
  | "streaming";

/** What the user values most in a protection solution. */
export type Priority = "protection" | "privacy" | "speed" | "balance";

/** Self-reported comfort with technology. */
export type TechLevel = "beginner" | "intermediate" | "advanced";

/** Devices/platforms the user needs to protect. */
export type Device = "windows" | "mac" | "android" | "iphone" | "router";

/**
 * The home internet provider whose router the person uses. The DNS setup path
 * differs by ISP (different admin panels, gateways, and default logins), so we
 * ask and tailor the router guide to the exact device they have.
 */
export type RouterType = "we" | "vodafone" | "orange";

/**
 * The interface language a device is set to. This is *not* the user's reading
 * language (the whole product is Arabic) — it's the language the on-screen
 * buttons appear in, so a guide can name them exactly as the user sees them.
 */
export type DeviceLanguage = "ar" | "en";

/**
 * Devices we never ask an interface language for:
 *  - the router UI is the home's Wi-Fi admin panel (setup is language-agnostic);
 *  - Windows and Mac are overwhelmingly used in English here, so their guides
 *    always use the English button names (the English guide is the original).
 */
export const NO_LANGUAGE_DEVICES: Device[] = ["router", "windows", "mac"];

/**
 * Windows major version. The DNS setup path genuinely differs by version —
 * Windows 11 uses the modern Settings app, while 10/8/7 use the Control Panel
 * with slightly different entry points — so we ask, and tailor the guide.
 */
export type WindowsVersion = "win11" | "win10" | "win8" | "win7";

/** A normalized set of answers produced by the questionnaire. */
export interface Answers {
  audience: Audience;
  block: BlockCategory[];
  priority: Priority;
  tech: TechLevel;
  devices: Device[];
  /**
   * Chosen interface language per device (router excluded). Optional so older
   * shared links — and any router-only setup — remain valid; anything missing
   * falls back to Arabic when rendering guides.
   */
  deviceLanguages?: Partial<Record<Device, DeviceLanguage>>;
  /**
   * Windows version, asked only when Windows is among the devices. Optional and
   * defaults to Windows 11 when rendering, so older links stay valid.
   */
  windowsVersion?: WindowsVersion;
  /**
   * The home internet provider, asked only when the router is among the devices,
   * so we can show the exact setup steps for that ISP's router.
   */
  routerType?: RouterType;
  /**
   * How many people this protection will benefit — captured for impact/usage
   * analytics. Skipped when a person is only protecting themselves (audience
   * "self") on their own devices (no router), where it's always one.
   */
  beneficiaryCount?: number;
  /**
   * NextDNS customization — captured only when the block choices call for a
   * personal profile (blocking specific apps/services). All optional.
   */
  /** NextDNS service ids the person wants to block (e.g. "tiktok"). */
  apps?: string[];
  /** Force Safe Search on Google/Bing/YouTube. */
  safeSearch?: boolean;
  /** Block VPNs/proxies and other methods used to bypass the filter. */
  blockBypass?: boolean;
  /**
   * Specific websites the person typed in to always block (custom denylist,
   * e.g. "example.com"). Applied to their NextDNS profile on provisioning.
   */
  denylist?: string[];
  /**
   * The provisioned NextDNS profile id (set server-side after creation). Its
   * presence is what turns on the per-device NextDNS setup; without it the
   * journey falls back to a standard public resolver everywhere.
   */
  nextDnsId?: string;
}

/** A 1–5 qualitative rating across the dimensions users care about. */
export interface ProviderRatings {
  /** How strong the content/security filtering is. */
  protection: number;
  /** How well it respects user privacy (logging, encryption, ownership). */
  privacy: number;
  /** Resolution speed / latency. */
  speed: number;
  /** How easy it is for a non-technical person to set up. */
  ease: number;
}

/** A protection provider in our catalog (today: DNS resolvers). */
export interface DnsProvider {
  id: string;
  /** Arabic display name. */
  name: string;
  /** Original vendor name (Latin). */
  vendor: string;
  /** One-line Arabic value proposition. */
  tagline: string;
  /** Longer Arabic description. */
  description: string;
  ipv4: [string, string];
  ipv6?: [string, string];
  /** DNS-over-HTTPS endpoint, when available. */
  doh?: string;
  /** Everything this provider is able to block. */
  blocks: BlockCategory[];
  /** The subset it is genuinely best-in-class at. */
  strengths: BlockCategory[];
  ratings: ProviderRatings;
  free: boolean;
  requiresAccount: boolean;
  /** Whether categories can be tuned per-need (vs a fixed filter). */
  customizable: boolean;
  goodFor: Audience[];
  pros: string[];
  cons: string[];
  /** Accent used to tint this provider's card. */
  accent: "brand" | "teal" | "mint";
}

/** One provider scored against a specific set of answers. */
export interface ScoredProvider {
  provider: DnsProvider;
  score: number;
  /** 0–100 normalized fit for display. */
  matchPercent: number;
  /** Requested categories this provider covers. */
  covered: BlockCategory[];
  /** Requested categories this provider does NOT cover. */
  missing: BlockCategory[];
}

/** The full recommendation returned to the UI. */
export interface Recommendation {
  answers: Answers;
  top: ScoredProvider;
  alternatives: ScoredProvider[];
  /** Human, Arabic explanation of *why* the top pick fits this person. */
  reasons: string[];
  /** Short Arabic note contrasting each alternative with the top pick. */
  tradeoffs: { providerId: string; note: string }[];
}

/* ------------------------------------------------------------------ */
/* Arabic label maps — single source of truth for display everywhere.  */
/* ------------------------------------------------------------------ */

export const AUDIENCE_LABELS: Record<Audience, string> = {
  self: "نفسي",
  child: "طفل",
  teen: "مراهق",
  family: "عائلتي بالكامل",
  organization: "مؤسسة أو جهة عمل",
  someone_else: "شخص آخر",
  another_family: "عائلة أخرى",
};

export const BLOCK_LABELS: Record<BlockCategory, string> = {
  pornography: "المحتوى الإباحي",
  malware: "البرمجيات الخبيثة والاحتيال",
  violence: "العنف والمحتوى الصادم",
  gambling: "المقامرة والرهان",
  dating: "مواقع المواعدة",
  social: "مواقع التواصل الاجتماعي",
  gaming: "الألعاب",
  streaming: "منصات البث والفيديو",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  protection: "أقصى درجات الحماية",
  privacy: "الخصوصية",
  speed: "سرعة الإنترنت",
  balance: "التوازن بين كل شيء",
};

export const TECH_LABELS: Record<TechLevel, string> = {
  beginner: "مبتدئ",
  intermediate: "متوسط",
  advanced: "متقدم",
};

export const DEVICE_LABELS: Record<Device, string> = {
  windows: "ويندوز",
  mac: "ماك",
  android: "أندرويد",
  iphone: "آيفون / آيباد",
  router: "الراوتر (يحمي كل المنزل)",
};

export const DEVICE_LANGUAGE_LABELS: Record<DeviceLanguage, string> = {
  ar: "العربية",
  en: "الإنجليزية",
};

export const ROUTER_TYPE_LABELS: Record<RouterType, string> = {
  we: "WE",
  vodafone: "فودافون",
  orange: "أورنج",
};

export const WINDOWS_VERSION_LABELS: Record<WindowsVersion, string> = {
  win11: "ويندوز 11",
  win10: "ويندوز 10",
  win8: "ويندوز 8 / 8.1",
  win7: "ويندوز 7",
};

export const RATING_DIMENSION_LABELS: Record<keyof ProviderRatings, string> = {
  protection: "قوة الحماية",
  privacy: "الخصوصية",
  speed: "السرعة",
  ease: "سهولة الإعداد",
};
