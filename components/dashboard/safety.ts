/**
 * What the dashboard says about one protection: its state in words, its counts and
 * its name. Pure, so server and client components can both use it.
 */
import type { Tone } from "@/components/app-ui/kit";
import type { BlockedCounts } from "@/lib/nextdns-analytics";
import { classifyProtection, timeSince, type ProfileHealth } from "@/lib/protection-status";

/**
 * - `working`   activity seen in the last day.
 * - `quiet`     worked before, silent for over a day.
 * - `waiting`   installed, nothing seen yet.
 * - `setup`     never finished installing.
 * - `unknown`   the activity couldn't be read just now. Says nothing about the protection.
 * - `untracked` installed without a personal profile, so there's no activity to read.
 */
export type Safety = "working" | "quiet" | "waiting" | "setup" | "unknown" | "untracked";

export function safetyOf(
  p: { nextDnsId: string | null; activated: boolean },
  health: ProfileHealth | null,
  now: number,
): Safety {
  if (!p.nextDnsId) return p.activated ? "untracked" : "setup";
  if (!health) return "unknown";
  switch (classifyProtection(health, p.activated, now)) {
    case "active":
      return "working";
    case "stale":
      return "quiet";
    case "silent":
      return "waiting";
    default:
      return "setup";
  }
}

export const SAFETY: Record<Safety, { label: string; tone: Tone }> = {
  working: { label: "تعمل", tone: "good" },
  quiet: { label: "لا نرى نشاطًا", tone: "wait" },
  waiting: { label: "في انتظار أول نشاط", tone: "info" },
  setup: { label: "التركيب لم يكتمل", tone: "wait" },
  unknown: { label: "تعذّر معرفة الحالة", tone: "quiet" },
  untracked: { label: "تم التركيب", tone: "quiet" },
};

/** Who needs a look first. */
export const URGENCY: Record<Safety, number> = { quiet: 0, setup: 1, waiting: 2, unknown: 3, untracked: 4, working: 5 };

/** «آخر نشاط منذ ساعة» — or why there is none to show. */
export function lastActivity(safety: Safety, health: ProfileHealth | null, now: number): string {
  const since = timeSince(health?.lastSeen ?? null, now);
  if (since) return `آخر نشاط ${since}`;
  if (safety === "working") return "رأينا نشاطًا خلال آخر ٢٤ ساعة";
  if (safety === "unknown") return "لم نستطع قراءة النشاط الآن";
  if (safety === "untracked") return "لا نستطيع متابعة نشاط هذه الحماية";
  return "لم نرَ أي نشاط بعد";
}

const AUDIENCE: Record<string, string> = {
  self: "حمايتك أنت",
  child: "طفل",
  teen: "مراهق",
  family: "العائلة",
  organization: "جهة عمل",
  someone_else: "شخص آخر",
  another_family: "عائلة أخرى",
};
export const audienceLabel = (audience: string): string | undefined => AUDIENCE[audience];

export const personName = (r: { beneficiaryName: string | null; profileName: string | null }): string =>
  r.beneficiaryName?.trim() || r.profileName?.trim() || "الحماية";

/** «حماية عمر», without doubling the word when the name already starts with it. */
export const protectionOf = (name: string): string =>
  /^(ال)?حماية(\s|$)/.test(name) ? name : `حماية ${name}`;

/** Requests stopped per window; null where the number couldn't be read. */
export type CountWindows = Record<keyof BlockedCounts, number | null>;

/**
 * A window that failed to load arrives as zero. A longer window can't hold less than
 * a shorter one, so such a zero is shown as unknown instead of "nothing blocked".
 */
export function countWindows(counts: BlockedCounts | null, health: ProfileHealth | null): CountWindows {
  if (!counts) return { day: health?.blocked ?? null, week: null, month: null, all: null };
  let floor = 0;
  const pick = (n: number) => {
    if (n < floor) return null;
    floor = n;
    return n;
  };
  return {
    day: pick(Math.max(counts.day, health?.blocked ?? 0)),
    week: pick(counts.week),
    month: pick(counts.month),
    all: pick(counts.all),
  };
}

export function addWindows(list: CountWindows[]): CountWindows {
  const sum = (key: keyof CountWindows) =>
    list.reduce<number | null>((n, w) => (n === null || w[key] === null ? null : n + w[key]), 0);
  return { day: sum("day"), week: sum("week"), month: sum("month"), all: sum("all") };
}

/** «٣ طلبات», «١٣٧ طلبًا», «٢٠٠ طلب». */
export function countOf(n: number, [one, two, few, many, hundred]: readonly [string, string, string, string, string]): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const digits = n.toLocaleString("ar-EG");
  const r = n % 100;
  return `${digits} ${r >= 3 && r <= 10 ? few : r >= 11 ? many : hundred}`;
}
export const REQUESTS = ["طلبًا واحدًا", "طلبين", "طلبات", "طلبًا", "طلب"] as const;

/** A day in Cairo, e.g. «١٢ ديسمبر» or «١٢ ديسمبر ٢٠٢٦». */
export function cairoDate(date: Date | number, year = false): string {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    day: "numeric",
    month: "long",
    ...(year ? { year: "numeric" } : {}),
  }).format(date);
}
