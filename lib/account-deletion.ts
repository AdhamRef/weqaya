/**
 * Erasing an account. Deletion is asked for in the app or on the web
 * (app/account/delete), and runs by itself three days later (lib/reviews.ts).
 */

import type { PrismaClient } from "@prisma/client";
import { nextdns } from "@/lib/nextdns-api";

/**
 * Erase the account and everything tied to it: its NextDNS profiles (settings
 * and query logs), devices, protections, people, help requests, messages, offers to volunteer, and the user.
 * A profile another account also uses is left alone. Safe to run again after a
 * failure halfway. Callers authorize first.
 *
 * @returns false when a profile could not be deleted, with our records kept.
 */
export async function eraseAccount(db: PrismaClient, userId: string): Promise<boolean> {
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
  // Help requests and offers from the website carry only a phone number, so they go by it.
  const phone = (await db.user.findUnique({ where: { id: userId }, select: { phone: true } }))?.phone;
  if (phone) {
    await db.guidedRequest.deleteMany({ where: { phone } });
    await db.volunteer.deleteMany({ where: { phone } });
  }
  await db.guidedRequest.deleteMany({ where: { assessmentId: { in: assessmentIds } } });
  await db.allowlistRequest.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.blockLock.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.blockRequest.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.homeChecklist.deleteMany({ where: { nextDnsId: { in: profileIds } } });
  await db.assessment.deleteMany({ where: { userId } });
  await db.beneficiary.deleteMany({ where: { ownerId: userId } });
  await db.device.deleteMany({ where: { ownerId: userId } });
  await db.protectedDays.deleteMany({ where: { userId } });
  await db.journeyEvent.deleteMany({ where: { userId } });
  // Stop requests carry the person's own words. The deletion request itself is
  // stripped by the caller: phones still need its answer.
  await db.reviewRequest.deleteMany({ where: { userId, kind: "stop" } });
  await db.supportThread.deleteMany({ where: { id: userId } });
  await db.volunteer.deleteMany({ where: { userId } });
  await db.user.deleteMany({ where: { id: userId } });
  return true;
}
