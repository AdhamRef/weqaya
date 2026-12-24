/**
 * Permanent locks: blocks the person chose never to be able to switch off again.
 * SERVER ONLY, auth-free like nextdns-profile.ts: callers authorize first.
 *
 * A locked block has no wait and no way out in the app or on the website. Only an
 * admin can open it, by switching it off in the protection's settings
 * (`saveProfileSettings` with `mayAllow`). Enforced where settings are written, so
 * another phone, an older app or a crafted request can't get around it.
 */

import { getDb } from "@/lib/prisma";
import { APP_SERVICES } from "@/lib/nextdns";
import { PARENTAL_CATEGORIES, cleanDomain } from "@/lib/nextdns-settings";
import type { BlockKey } from "@/lib/block-wait";

/**
 * Every protection of the person this one is for, itself included. Locks belong to
 * the person: a second protection made for the same one isn't a way around them,
 * and a parent's locks for one child don't touch another child's, or their own.
 * Only certain matches count: "for myself", or one saved person known by name and
 * phone. "Another family" is saved under one adult but covers several people.
 */
export async function samePerson(nextDnsId: string): Promise<string[]> {
  const db = getDb();
  if (!db) return [nextDnsId];
  const row = await db.assessment.findFirst({
    where: { nextDnsId },
    select: { userId: true, audience: true, beneficiaryId: true, beneficiaryPhone: true },
  });
  const who =
    row?.audience === "self" ? "self" : row?.audience === "someone_else" && row.beneficiaryPhone ? row.beneficiaryId : null;
  if (!row?.userId || !who) return [nextDnsId];
  const rows = await db.assessment.findMany({
    where: { userId: row.userId, audience: row.audience },
    select: { nextDnsId: true, beneficiaryId: true },
  });
  const ids = rows.filter((r) => who === "self" || r.beneficiaryId === who).flatMap((r) => r.nextDnsId ?? []);
  return [...new Set([nextDnsId, ...ids])];
}

/** Before a protection is deleted: its locks stay with the person's other one, if any. */
export async function passOnLocks(nextDnsId: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const heir = (await samePerson(nextDnsId)).find((id) => id !== nextDnsId);
  if (heir) await db.blockLock.updateMany({ where: { nextDnsId }, data: { nextDnsId: heir } });
  else await db.blockLock.deleteMany({ where: { nextDnsId } });
}

/** Throws when the database can't be read: the caller must not save as if nothing were locked. */
export async function listLocks(nextDnsId: string): Promise<BlockKey[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db.blockLock.findMany({ where: { nextDnsId: { in: await samePerson(nextDnsId) } } });
  return [...new Set(rows.map((r) => r.block as BlockKey))];
}

/** Only things a person picks one by one: kinds of content, apps and sites. */
export function lockable(raw: unknown): BlockKey | null {
  if (typeof raw !== "string") return null;
  const at = raw.indexOf(":");
  const id = raw.slice(at + 1);
  switch (raw.slice(0, at)) {
    case "category":
      return PARENTAL_CATEGORIES.some((c) => c.id === id) ? `category:${id}` : null;
    case "app":
      return APP_SERVICES.some((a) => a.id === id) ? `app:${id}` : null;
    case "site":
      return cleanDomain(id) === id ? `site:${id}` : null;
    default:
      return null;
  }
}

/** Remember these as locked, and drop any request to switch them off. */
export async function addLocks(nextDnsId: string, blocks: BlockKey[]): Promise<void> {
  const db = getDb();
  if (!db) throw new Error("no database");
  const have = await listLocks(nextDnsId);
  for (const block of blocks) {
    if (!have.includes(block)) await db.blockLock.create({ data: { nextDnsId, block } });
  }
  await db.blockRequest.deleteMany({
    where: { nextDnsId: { in: await samePerson(nextDnsId) }, block: { in: blocks } },
  });
}

export async function removeLocks(nextDnsId: string, blocks: BlockKey[]): Promise<void> {
  if (blocks.length === 0) return;
  await getDb()?.blockLock.deleteMany({
    where: { nextDnsId: { in: await samePerson(nextDnsId) }, block: { in: blocks } },
  });
}
