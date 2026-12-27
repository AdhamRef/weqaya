/**
 * «أخطار أوقفناها»: how many times we stopped someone from landing on a harmful site.
 *
 * The filtering service counts every lookup it blocks, and nearly all of those are ads,
 * trackers and the apps people chose to close. None of that is a danger we saved anyone
 * from. Here only porn, gambling and scam or infected sites count, and by visit: opening
 * one page asks for the same site several times.
 *
 * What is kept is a number for each day, for everyone together. The names pass through
 * memory and are dropped; no person, protection or site is ever stored or shown.
 */
import type { PrismaClient } from "@prisma/client";
import { cairoDay } from "./protected-days";

export type DangerKind = "adult" | "gambling" | "scam";
export type DangerCounts = Record<DangerKind, number>;

export const DANGERS: Record<DangerKind, string> = {
  adult: "مواقع إباحية",
  gambling: "مواقع قمار",
  scam: "مواقع احتيال وفيروسات",
};

/** The service's own reasons. A blocked ad, app or VPN page is not in here on purpose. */
const REASONS: Record<string, DangerKind> = {
  "category:porn": "adult",
  csam: "adult",
  "category:gambling": "gambling",
  "threat-intelligence-feeds": "scam",
  "ai-threat-detection": "scam",
  "google-safe-browsing": "scam",
  cryptojacking: "scam",
  typosquatting: "scam",
  "idn-homographs": "scam",
  dga: "scam",
};

/** Porn first: a page can be blocked for two reasons and is still one danger. */
export function dangerOf(reasons: string[]): DangerKind | null {
  const kinds = reasons.map((id) => (Object.hasOwn(REASONS, id) ? REASONS[id] : null));
  return kinds.find((k) => k === "adult") ?? kinds.find((k) => k !== null) ?? null;
}

export interface BlockedLookup {
  site: string;
  reasons: string[];
  at: number;
}

/** Lookups of the same site closer than this are the same visit. */
const VISIT_GAP_MS = 10 * 60_000;

const none = (): DangerCounts => ({ adult: 0, gambling: 0, scam: 0 });

/** One protection's visits by day in Egypt. A visit belongs to the day it began. */
export function visits(lookups: BlockedLookup[]): Map<string, DangerCounts> {
  const days = new Map<string, DangerCounts>();
  const last = new Map<string, number>();
  for (const { site, reasons, at } of [...lookups].sort((a, b) => a.at - b.at)) {
    const kind = dangerOf(reasons);
    if (!kind) continue;
    const before = last.get(site);
    last.set(site, at);
    if (before !== undefined && at - before < VISIT_GAP_MS) continue;
    const day = cairoDay(at);
    const counts = days.get(day) ?? none();
    counts[kind]++;
    days.set(day, counts);
  }
  return days;
}

/** What is asked of the filtering service. Null: it didn't answer. */
export interface DangerSource {
  reasons(id: string, from: number): Promise<string[] | null>;
  lookups(id: string, from: number): Promise<BlockedLookup[] | null>;
}

const DAY = 24 * 3600_000;
const AT_ONCE = 12;
/** Numbers younger than this are fresh enough: pages and the daily job share one count. */
const FRESH_MS = 10 * 60_000;

const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY).toISOString().slice(0, 10);

/**
 * Bring the days up to now. The last two are counted again each time, so a protection the
 * service didn't answer for is caught next time, and a day never goes down: someone who
 * deletes their account takes their data with them, not the good that was done.
 */
export async function countDangers(db: PrismaClient, source: DangerSource, now = Date.now(), since?: string): Promise<void> {
  const last = await db.dangerDay.findFirst({ orderBy: { day: "desc" } });
  if (!since && last && now - last.countedAt.getTime() < FRESH_MS) return;

  const today = cairoDay(now);
  const first = since ?? (last ? shift(last.day < today ? last.day : today, -1) : today);
  // Egypt is up to three hours ahead of UTC, and a visit may have begun before midnight.
  const from = Date.parse(`${first}T00:00:00Z`) - 3 * 3600_000 - VISIT_GAP_MS;

  const rows = await db.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { nextDnsId: true } });
  const ids = [...new Set(rows.flatMap((r) => r.nextDnsId ?? []))];
  const total = new Map<string, DangerCounts>();
  let answered = 0;
  for (let i = 0; i < ids.length; i += AT_ONCE) {
    await Promise.all(
      ids.slice(i, i + AT_ONCE).map(async (id) => {
        const reasons = await source.reasons(id, from);
        // Most have nothing, and the long list isn't worth reading to learn that.
        const lookups = reasons && (dangerOf(reasons) ? await source.lookups(id, from) : []);
        if (!lookups) return;
        answered++;
        for (const [day, c] of visits(lookups)) {
          const sum = total.get(day) ?? none();
          total.set(day, { adult: sum.adult + c.adult, gambling: sum.gambling + c.gambling, scam: sum.scam + c.scam });
        }
      }),
    );
  }
  if (ids.length > 0 && answered === 0) throw new Error("the filtering service didn't answer");

  const known = new Map((await db.dangerDay.findMany({ where: { day: { gte: first } } })).map((d) => [d.day, d]));
  for (let day = first; day <= today; day = shift(day, 1)) {
    const old = known.get(day);
    const c = total.get(day) ?? none();
    const data = {
      adult: Math.max(c.adult, old?.adult ?? 0),
      gambling: Math.max(c.gambling, old?.gambling ?? 0),
      scam: Math.max(c.scam, old?.scam ?? 0),
      countedAt: new Date(now),
    };
    await db.dangerDay.upsert({ where: { day }, create: { day, ...data }, update: data });
  }
}

export interface DangerDay extends DangerCounts {
  day: string;
}

export const sum = (c: DangerCounts) => c.adult + c.gambling + c.scam;

/** The last [n] days, the days we have nothing for included, oldest first. */
export function lastDays(rows: DangerDay[], today: string, n: number): DangerDay[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return Array.from({ length: n }, (_, i) => shift(today, i - n + 1)).map((day) => byDay.get(day) ?? { day, ...none() });
}
