/**
 * «التسويق»: which links bring people who really turn protection on.
 *
 * Each influencer, post or ad gets a link of its own, weekaya.com/r/<code>. The website
 * remembers it until sign-up; Google Play hands it to the app. What is kept is a count of
 * clicks for each day, and on an account the link it came from and what they said brought
 * them. Shown as totals only: never who came from where. Nothing goes to an ad network.
 */
import type { PrismaClient } from "@prisma/client";
import { cairoDay } from "./protected-days";

export const KINDS = {
  influencer: "مؤثر",
  post: "منشور لنا",
  ad: "إعلان مدفوع",
  partner: "مسجد أو مدرسة أو جهة",
  other: "غير ذلك",
} as const;
export type LinkKind = keyof typeof KINDS;

/** Links that are always there. */
export const BUILT_IN: Record<string, string> = {
  app: "زر المشاركة في التطبيق",
  site: "زر المشاركة في الموقع",
};

/** «كيف عرفت وقاية؟»: the same ids as the app's (HEARD_FROM). */
export const HEARD_FROM = {
  friend: "صديق أو قريب",
  influencer: "شخص أتابعه",
  facebook: "فيسبوك أو إنستجرام",
  tiktok: "تيك توك",
  youtube: "يوتيوب",
  search: "بحثت بنفسي",
  community: "مسجد أو مدرسة",
  other: "غير ذلك",
} as const;
export type HeardFrom = keyof typeof HEARD_FROM;

/** The website's memory of the last link someone came from. */
export const SOURCE_COOKIE = "weqaya_from";
export const SOURCE_DAYS = 90;

/** What a link's code may look like. Google Play hands the same code to the app (InstallLink.kt). */
export const isCode = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9-]{1,39}$/.test(v);
export const isKind = (v: unknown): v is LinkKind => typeof v === "string" && Object.hasOwn(KINDS, v);
export const heardFrom = (v: unknown): HeardFrom | null => (typeof v === "string" && Object.hasOwn(HEARD_FROM, v) ? (v as HeardFrom) : null);

/** Whatever was typed as a code, made into one: «Ahmed Ali» → ahmed-ali. */
export const toCode = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40).replace(/^-+|-+$/g, "");

/** A link we really made, or null: the code arrives from outside. */
export async function knownLink(db: PrismaClient, code: unknown): Promise<string | null> {
  if (!isCode(code)) return null;
  if (Object.hasOwn(BUILT_IN, code)) return code;
  return (await db.campaign.count({ where: { code } })) > 0 ? code : null;
}

/** What goes on a new account. Never stops a sign-up. */
export async function cameFrom(db: PrismaClient, code: unknown, heard: unknown): Promise<{ source: string | null; heardFrom: string | null }> {
  return { source: await knownLink(db, code).catch(() => null), heardFrom: heardFrom(heard) };
}

/** Previews and crawlers open links too, and they aren't people. */
export const isRobot = (agent: string | null) =>
  !agent || /bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|meta-external|whatsapp|telegram|skype|discord|embedly|curl|wget|python|headless|lighthouse|monitor/i.test(agent);

export async function countClick(db: PrismaClient, code: string, now = Date.now()) {
  const day = cairoDay(now);
  const id = `${code}:${day}`;
  await db.campaignDay.upsert({ where: { id }, create: { id, code, day, clicks: 1 }, update: { clicks: { increment: 1 } } });
}

/** Where a link opens: Google Play on Android once we're there, our site for everyone else. */
export function destination(code: string, medium: string, agent: string | null, play: string | null): string {
  const tags = new URLSearchParams({ utm_source: code, utm_medium: medium, utm_campaign: code }).toString();
  if (play && /android/i.test(agent ?? "")) return `${play}&referrer=${encodeURIComponent(tags)}`;
  return `/?${tags}`;
}

/* ── Reading it ── */

export interface Person {
  source: string | null;
  heardFrom: string | null;
  joinedAt: Date;
  /** The last moment we know their protection ran. Null: never. */
  protectedAt: Date | null;
}

export interface Kept {
  /** How many joined long enough ago to tell. */
  of: number;
  kept: number;
}

export interface Results {
  accounts: number;
  protectedPeople: number;
  week: Kept;
  month: Kept;
}

const DAY = 24 * 3600_000;

/** People who joined at least [days] ago, and those of them whose protection still ran by then. */
function keptAfter(people: Person[], days: number, now: number): Kept {
  const old = people.filter((p) => now - p.joinedAt.getTime() >= days * DAY);
  return { of: old.length, kept: old.filter((p) => p.protectedAt && p.protectedAt.getTime() - p.joinedAt.getTime() >= days * DAY).length };
}

export function results(people: Person[], now: number): Results {
  return {
    accounts: people.length,
    protectedPeople: people.filter((p) => p.protectedAt).length,
    week: keptAfter(people, 7, now),
    month: keptAfter(people, 30, now),
  };
}

/** What each protected person cost, or null when there is nothing to divide. */
export const costEach = (cost: number, people: number) => (cost > 0 && people > 0 ? Math.round(cost / people) : null);
