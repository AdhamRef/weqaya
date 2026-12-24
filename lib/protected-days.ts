/** «أيام الحماية»: days on which protection really ran. A day without it adds nothing and takes nothing away. */
import type { PrismaClient } from "@prisma/client";

export interface DayCount {
  total: number;
  lastDay: string;
  /** The counted days among the last seven, oldest first. */
  recent: string[];
}

const DAY = 24 * 3600_000;

/** The calendar day in Egypt, as 2026-12-24. */
export const cairoDay = (at: Date | number): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY).toISOString().slice(0, 10);
const inWeek = (days: string[], today: string) => days.filter((d) => d > shift(today, -7) && d <= today);

export const weekDays = (c: DayCount, today: string) => inWeek(c.recent, today).length;

/** Add today, or null when it's already counted. A first count begins from the day protection started. */
export function countToday(before: DayCount | null, today: string, startedDay: string): DayCount | null {
  if (before) {
    if (before.lastDay >= today) return null;
    return { total: before.total + 1, lastDay: today, recent: inWeek([...before.recent, today], today) };
  }
  const from = startedDay < today ? startedDay : today;
  const total = Math.round((Date.parse(today) - Date.parse(from)) / DAY) + 1;
  const recent = Array.from({ length: Math.min(total, 7) }, (_, i) => shift(today, -i)).reverse();
  return { total, lastDay: today, recent };
}

/** Protection is running now: count today once per protection, however many phones report it. */
export async function recordDay(db: PrismaClient, userId: string, nextDnsId: string, startedAt: Date | null, now = Date.now()) {
  const today = cairoDay(now);
  const key = { userId_nextDnsId: { userId, nextDnsId } };
  const row = await db.protectedDays.findUnique({ where: key });
  const next = countToday(row, today, cairoDay(startedAt ?? now));
  if (!next) return { total: row!.total, week: weekDays(row!, today) };
  if (row) {
    // Two phones at once: only the one that still sees the old day adds to it.
    await db.protectedDays.updateMany({ where: { id: row.id, lastDay: row.lastDay }, data: next });
  } else {
    // The id comes from the phone: count only a protection this person really has.
    if ((await db.assessment.count({ where: { userId, nextDnsId } })) === 0) return null;
    await db.protectedDays.create({ data: { userId, nextDnsId, ...next } });
  }
  return { total: next.total, week: weekDays(next, today) };
}
