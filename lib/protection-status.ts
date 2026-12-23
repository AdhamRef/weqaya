/**
 * Protection heartbeat — turning "when did this profile last resolve a query?"
 * into a plain-language health signal for the dashboard.
 *
 * The idea: a NextDNS profile only sees DNS queries while a protected device is
 * actually pointing at it. So the timestamp of the most recent query is the last
 * moment we can prove the protection was live. If that was over 24h ago (and no
 * queries since), something is likely wrong — the device is off, or its DNS was
 * changed/removed — and we raise a gentle "check the device" alert.
 *
 * Pure and dependency-free (safe on the client). The data itself is fetched
 * server-side in `nextdns-api.ts` (getProfileHealth).
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A profile's recent activity, as read from NextDNS. */
export interface ProfileHealth {
  /** ISO timestamp of the most recent DNS query, or null if none/unknown. */
  lastSeen: string | null;
  /** Total queries in the last 24h. */
  queries: number;
  /** Blocked queries in the last 24h. */
  blocked: number;
}

/**
 * - `active`  — real DNS traffic seen (protection is provably working). This is
 *               the strongest signal, so it wins even if the `activated` flag was
 *               never set — a device that resolves queries through the profile is
 *               protected, full stop.
 * - `stale`   — activity seen before, but nothing in the last 24h → the device is
 *               likely off or its DNS was changed/removed → alert.
 * - `silent`  — setup was completed (flag set), but we've never seen a query →
 *               freshly installed, waiting for the first request, or misconfigured.
 * - `unknown` — no live traffic and no completed setup, or we can't measure at all
 *               (no NextDNS profile/key). The flag decides the copy downstream.
 */
export type ProtectionState = "active" | "stale" | "silent" | "unknown";

/**
 * Result of the activation auto-probe (client-safe shape). The activation screen
 * polls a server action that returns this to watch a freshly-configured device
 * come alive.
 * - `ok`        — we could actually measure (NextDNS key present & reachable). When
 *                 false the UI falls back to the manual "did a site get blocked?" check.
 * - `activated` — real DNS traffic seen → the device is protected, for sure.
 */
export interface ActivationCheck {
  ok: boolean;
  activated: boolean;
  queries: number;
  blocked: number;
  devices: { name: string; model?: string; queries: number }[];
}

export function classifyProtection(
  health: ProfileHealth | null,
  activated: boolean,
  now: number,
): ProtectionState {
  // Without a measurable profile we can't prove anything either way; fall back to
  // the completion flag (interpreted by the caller) rather than guessing.
  if (!health) return "unknown";

  const seen = health.lastSeen ? Date.parse(health.lastSeen) : NaN;
  const seenRecently = !Number.isNaN(seen) && now - seen < DAY;

  // Live traffic overrides the flag: queries are ground truth, the flag is a hint.
  if (seenRecently || health.queries > 0) return "active";
  if (!Number.isNaN(seen)) return "stale"; // last activity is older than 24h
  if (activated) return "silent"; // setup done, but no query has arrived yet
  return "unknown"; // a profile exists but was never installed anywhere
}

/** Pick the correct Arabic word form for a count (1 / 2 / 3–10 / 11+). */
function arCount(
  n: number,
  one: string,
  two: string,
  few: string,
  many: string,
): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const digits = n.toLocaleString("ar-EG");
  if (n >= 3 && n <= 10) return `${digits} ${few}`;
  return `${digits} ${many}`;
}

/** Human, timezone-independent "how long ago" in Arabic, e.g. "منذ ٣ ساعات". */
export function timeSince(iso: string | null, now: number): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const diff = Math.max(0, now - t);
  if (diff < MINUTE) return "الآن";
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return "منذ " + arCount(m, "دقيقة", "دقيقتين", "دقائق", "دقيقة");
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return "منذ " + arCount(h, "ساعة", "ساعتين", "ساعات", "ساعة");
  }
  const d = Math.floor(diff / DAY);
  return "منذ " + arCount(d, "يوم", "يومين", "أيام", "يومًا");
}

/** Thousands-separated count for the stats tiles in Arabic digits. */
export function formatCount(n: number): string {
  return n.toLocaleString("ar-EG");
}

/** Current epoch ms. Wrapped so server components can read "now" for relative
 *  time without tripping the render-purity lint on a bare `Date.now()`. */
export function nowMs(): number {
  return Date.now();
}
