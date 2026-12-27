/** Everyone's journey, read for the dashboard. Server only; the rules are in lib/journey.ts. */
import type { PrismaClient } from "@prisma/client";
import { problems, standing, type LogRow, type Moment, type Standing } from "@/lib/journey";
import { getProfilesHealth } from "@/lib/nextdns-api";
import type { ProfileHealth } from "@/lib/protection-status";

export interface PersonJourney {
  id: string;
  name: string;
  phone: string;
  joinedAt: Date;
  standing: Standing;
  /** The last week's problems, the newest first. */
  recent: Moment[];
}

const DAY = 24 * 3600_000;

const group = <T,>(rows: T[], key: (row: T) => string | null): Map<string, T[]> => {
  const out = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    if (k) out.set(k, [...(out.get(k) ?? []), row]);
  }
  return out;
};

/** Throws when something can't be read: a failed load must not look like everyone is fine. */
export async function listJourneys(db: PrismaClient, now: number): Promise<PersonJourney[]> {
  const [users, protections, phones, log] = await Promise.all([
    db.user.findMany({ where: { role: { not: "admin" } }, select: { id: true, name: true, phone: true, createdAt: true } }),
    db.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { userId: true, nextDnsId: true, createdAt: true } }),
    db.device.findMany(),
    db.journeyEvent.findMany({ where: { lastAt: { gt: new Date(now - 30 * DAY) } } }),
  ]);
  const byUser = { protections: group(protections, (p) => p.userId), phones: group(phones, (p) => p.ownerId), log: group(log as (LogRow & { userId: string })[], (e) => e.userId) };

  // Without the app, only the filtering service can tell whether anything runs.
  const web = users.filter((u) => !byUser.phones.has(u.id)).flatMap((u) => byUser.protections.get(u.id)?.map((p) => p.nextDnsId!) ?? []);
  const health: Record<string, ProfileHealth | null> = web.length > 0 ? await getProfilesHealth(web).catch(() => ({})) : {};

  return users.map((u) => {
    const own = byUser.protections.get(u.id) ?? [];
    const events = byUser.log.get(u.id) ?? [];
    const protectionAt = own.length > 0 ? new Date(Math.min(...own.map((p) => p.createdAt.getTime()))) : null;
    return {
      id: u.id,
      name: u.name,
      phone: u.phone,
      joinedAt: u.createdAt,
      standing: standing(
        { joinedAt: u.createdAt, protectionAt, phones: byUser.phones.get(u.id) ?? [] },
        events,
        now,
        own.some((p) => (health[p.nextDnsId!]?.queries ?? 0) > 0),
      ),
      recent: problems(events).filter((m) => now - m.at.getTime() < 7 * DAY),
    };
  });
}
