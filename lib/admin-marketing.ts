/** The marketing page's numbers. Server only; the rules are in lib/marketing.ts. */
import type { PrismaClient } from "@prisma/client";
import { BUILT_IN, heardFrom, results, type HeardFrom, type LinkKind, type Person, type Results } from "@/lib/marketing";
import { getProfilesHealth } from "@/lib/nextdns-api";

export interface LinkRow extends Results {
  code: string;
  name: string;
  /** Null for the links that are always there. */
  kind: LinkKind | null;
  cost: number;
  hidden: boolean;
  clicks: number;
}

export interface Marketing {
  links: LinkRow[];
  /** Accounts that came with no link of ours. */
  rest: Results;
  heard: { id: HeardFrom; people: number }[];
}

/** Throws when something can't be read: a failed load must not look like nobody came. */
export async function readMarketing(db: PrismaClient, now: number): Promise<Marketing> {
  const [campaigns, clicks, users, phones, days, protections] = await Promise.all([
    db.campaign.findMany({ orderBy: { createdAt: "desc" } }),
    db.campaignDay.groupBy({ by: ["code"], _sum: { clicks: true } }),
    db.user.findMany({ where: { role: { not: "admin" } }, select: { id: true, source: true, heardFrom: true, createdAt: true } }),
    db.device.findMany({ select: { ownerId: true, vpnRunning: true, lastSeenAt: true, protectionStartedAt: true, protectionStoppedAt: true } }),
    db.protectedDays.findMany({ select: { userId: true, lastDay: true } }),
    db.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { userId: true, nextDnsId: true } }),
  ]);

  const last = new Map<string, number>();
  const seen = (user: string | null, at: Date | number | null | undefined) => {
    if (user && at) last.set(user, Math.max(last.get(user) ?? 0, Number(at)));
  };
  for (const p of phones) {
    seen(p.ownerId, p.protectionStartedAt);
    if (p.protectionStartedAt) seen(p.ownerId, p.protectionStoppedAt);
    if (p.vpnRunning) seen(p.ownerId, p.lastSeenAt);
  }
  for (const d of days) seen(d.userId, Date.parse(`${d.lastDay}T12:00:00Z`));

  // Without the app, only the filtering service can tell whether anything runs.
  const withPhone = new Set(phones.map((p) => p.ownerId));
  const web = protections.filter((p) => p.userId && !withPhone.has(p.userId));
  const health = web.length > 0 ? await getProfilesHealth(web.map((p) => p.nextDnsId!)) : {};
  for (const p of web) {
    const at = health[p.nextDnsId!]?.lastSeen;
    if (at) seen(p.userId, Date.parse(at));
  }

  const people: Person[] = users.map((u) => ({
    source: u.source,
    heardFrom: u.heardFrom,
    joinedAt: u.createdAt,
    protectedAt: last.has(u.id) ? new Date(last.get(u.id)!) : null,
  }));
  const clicksOf = new Map(clicks.map((c) => [c.code, c._sum.clicks ?? 0]));
  const row = (code: string, name: string, kind: LinkKind | null, cost: number, hidden: boolean): LinkRow => ({
    code,
    name,
    kind,
    cost,
    hidden,
    clicks: clicksOf.get(code) ?? 0,
    ...results(people.filter((p) => p.source === code), now),
  });
  const links = [
    ...campaigns.map((c) => row(c.code, c.name, c.kind as LinkKind, c.cost, c.hidden)),
    ...Object.entries(BUILT_IN).map(([code, name]) => row(code, name, null, 0, false)),
  ];

  const heard = new Map<HeardFrom, number>();
  for (const p of people) {
    const id = heardFrom(p.heardFrom);
    if (id) heard.set(id, (heard.get(id) ?? 0) + 1);
  }
  return {
    links,
    rest: results(people.filter((p) => !p.source), now),
    heard: [...heard].map(([id, n]) => ({ id, people: n })).sort((a, b) => b.people - a.people),
  };
}
