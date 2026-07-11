/**
 * NextDNS analytics — the shapes and helpers behind the per-profile dashboard.
 *
 * Pure and client-safe: interfaces for everything the dashboard charts consume,
 * plus small display helpers. The actual fetching (which needs the secret API
 * key) lives in `nextdns-api.ts` → getProfileInsights.
 */

/** How far back the dashboard looks; drives both the API window and the chart. */
export type RangeKey = "24h" | "7d" | "30d";

export interface RangeSpec {
  key: RangeKey;
  label: string;
  /** NextDNS relative `from` value. */
  from: string;
  /** Series bucket width in seconds. */
  interval: number;
}

export const RANGES: Record<RangeKey, RangeSpec> = {
  "24h": { key: "24h", label: "آخر 24 ساعة", from: "-24h", interval: 3600 },
  "7d": { key: "7d", label: "آخر 7 أيام", from: "-7d", interval: 21600 },
  "30d": { key: "30d", label: "آخر 30 يومًا", from: "-30d", interval: 86400 },
};

export function parseRange(raw: unknown): RangeKey {
  return raw === "24h" || raw === "7d" || raw === "30d" ? raw : "7d";
}

export interface DomainCount {
  domain: string;
  root?: string;
  queries: number;
}
export interface NameCount {
  id?: string;
  name: string;
  queries: number;
}
export interface DeviceCount {
  id: string;
  name: string;
  model?: string;
  queries: number;
}
export interface CountryCount {
  code: string;
  queries: number;
}
export interface LogEntry {
  timestamp: string;
  domain: string;
  root?: string;
  blocked: boolean;
  device?: string;
}

/** Query counts bucketed over time, ready for the area chart. */
export interface Series {
  times: string[];
  total: number[];
  blocked: number[];
}

/** Everything the per-profile dashboard renders, in one bundle. */
export interface ProfileInsights {
  range: RangeKey;
  lastSeen: string | null;
  totals: { queries: number; blocked: number; allowed: number };
  series: Series;
  topBlocked: DomainCount[];
  topAllowed: DomainCount[];
  reasons: NameCount[];
  devices: DeviceCount[];
  protocols: NameCount[];
  queryTypes: NameCount[];
  encryption: { encrypted: number; unencrypted: number };
  countries: CountryCount[];
  gafam: NameCount[];
  recent: LogEntry[];
}

/**
 * Blocked-query counts over several fixed windows, for the "how many times we
 * protected them from harmful content" hero on the dashboards.
 */
export interface BlockedCounts {
  /** Last 24 hours. */
  day: number;
  /** Last 7 days. */
  week: number;
  /** Last 30 days. */
  month: number;
  /** As far back as retention allows — shown as the running total. */
  all: number;
}

/** Whole-number percentage of `part` in `total` (0 when total is 0). */
export function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** Turn a 2-letter country code into its flag emoji (🇪🇬 …). */
export function countryFlag(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return "🏳️";
  const cc = code.toUpperCase();
  return String.fromCodePoint(
    ...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

/** English → Arabic labels for the GAFAM "where your data goes" breakdown. */
const GAFAM_AR: Record<string, string> = {
  google: "جوجل",
  apple: "أبل",
  facebook: "فيسبوك",
  amazon: "أمازون",
  microsoft: "مايكروسوفت",
  others: "شركات أخرى",
};
export function gafamLabel(company: string): string {
  return GAFAM_AR[company] ?? company;
}
