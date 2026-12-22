/**
 * Account deletion — required by Google Play for any app that creates accounts,
 * and offered on the web (app/account/delete) and in the app (/api/mobile/account).
 *
 * A request starts a waiting period, the same length as the app's own "stop
 * protection" wait: deleting the account deletes the NextDNS profile, which
 * ends filtering, so it must not be a faster way out than the sanctioned one.
 * The person can cancel at any time during the wait. Once it ends, a daily cron
 * (app/api/cron/purge-deleted-accounts) erases everything; the person may also
 * finish it themselves from the web page.
 *
 * Neither function checks who is asking — callers authorize first.
 */

import type { PrismaClient } from "@prisma/client";
import { getDb } from "@/lib/prisma";
import { nextdns } from "@/lib/nextdns-api";

export const DELETION_WAIT_MS = 72 * 60 * 60 * 1000;

export interface DeletionStatus {
  requestedAt: string;
  dueAt: string;
  /** Same moment as dueAt, in epoch ms — for the Android app (minSdk 24 has no Instant). */
  dueAtMs: number;
  /** The wait is over: deletion runs on the next sweep or on request. */
  due: boolean;
}

function toStatus(requestedAt: Date | null | undefined): DeletionStatus | null {
  if (!requestedAt) return null;
  const due = requestedAt.getTime() + DELETION_WAIT_MS;
  return {
    requestedAt: requestedAt.toISOString(),
    dueAt: new Date(due).toISOString(),
    dueAtMs: due,
    due: Date.now() >= due,
  };
}

export async function getDeletionStatus(userId: string): Promise<DeletionStatus | null> {
  const db = getDb();
  if (!db) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true },
  });
  return toStatus(user?.deletionRequestedAt);
}

/** Start the wait. Idempotent: asking twice never resets the clock. */
export async function requestDeletion(userId: string): Promise<DeletionStatus | null> {
  const db = getDb();
  if (!db) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true },
  });
  if (!user) return null;
  if (user.deletionRequestedAt) return toStatus(user.deletionRequestedAt);
  const now = new Date();
  await db.user.update({ where: { id: userId }, data: { deletionRequestedAt: now } });
  return toStatus(now);
}

export async function cancelDeletion(userId: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.user.update({ where: { id: userId }, data: { deletionRequestedAt: null } });
}

/**
 * Erase the account and everything tied to it: its NextDNS profiles (settings
 * and query logs), devices, protections, people, help requests, and the user.
 * A profile another account also uses is left alone.
 */
async function eraseAccount(db: PrismaClient, userId: string): Promise<boolean> {
  const assessments = await db.assessment.findMany({
    where: { userId },
    select: { id: true, nextDnsId: true },
  });
  const profileIds = [
    ...new Set(assessments.map((a) => a.nextDnsId).filter((x): x is string => Boolean(x))),
  ];

  for (const id of profileIds) {
    const sharedElsewhere = await db.assessment.count({
      where: { nextDnsId: id, NOT: { userId } },
    });
    if (sharedElsewhere > 0) continue;
    const res = await nextdns("DELETE", `/profiles/${id}`);
    // Not deleted at NextDNS: stop and retry on the next sweep, rather than
    // dropping our only record of which profile belongs to this person.
    if (!res.ok && (await nextdns("GET", `/profiles/${id}`)).ok) return false;
  }

  const assessmentIds = assessments.map((a) => a.id);
  await db.guidedRequest.deleteMany({ where: { assessmentId: { in: assessmentIds } } });
  await db.allowlistRequest.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.blockRequest.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.assessment.deleteMany({ where: { userId } });
  await db.beneficiary.deleteMany({ where: { ownerId: userId } });
  await db.device.deleteMany({ where: { ownerId: userId } });
  await db.user.delete({ where: { id: userId } });
  return true;
}

/** Delete now, but only once the wait is over. */
export async function finishDeletion(userId: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true },
  });
  if (!toStatus(user?.deletionRequestedAt)?.due) return false;
  return eraseAccount(db, userId);
}

/** The daily sweep: erase every account whose wait is over. */
export async function purgeDueDeletions(): Promise<{ deleted: number; failed: number }> {
  const db = getDb();
  if (!db) return { deleted: 0, failed: 0 };
  const cutoff = new Date(Date.now() - DELETION_WAIT_MS);
  const due = await db.user.findMany({
    where: { deletionRequestedAt: { lte: cutoff } },
    select: { id: true },
  });
  let deleted = 0;
  let failed = 0;
  for (const u of due) {
    try {
      if (await eraseAccount(db, u.id)) deleted++;
      else failed++;
    } catch (err) {
      console.error(`account deletion failed for ${u.id}:`, err);
      failed++;
    }
  }
  return { deleted, failed };
}
