/**
 * Where the home checklist is kept, so the website and the app show the same ticks.
 * SERVER ONLY, auth-free like block-locks.ts: callers check ownership first.
 */

import { getDb } from "@/lib/prisma";
import { marksOf, type HomeDeviceKey, type HomeMark, type HomeMarks } from "@/lib/home-devices";

/** Throws when it can't be read: that must not look like a home with nothing ticked. */
export async function loadHomeMarks(nextDnsId: string): Promise<HomeMarks> {
  const db = getDb();
  if (!db) throw new Error("no database");
  return marksOf(await db.homeChecklist.findUnique({ where: { nextDnsId } }));
}

/** Writes one device only, so two phones ticking at once both keep theirs. */
export async function saveHomeMark(nextDnsId: string, device: HomeDeviceKey, mark: HomeMark | null): Promise<HomeMarks> {
  const db = getDb();
  if (!db) throw new Error("no database");
  const change: Partial<Record<HomeDeviceKey, HomeMark | null>> = { [device]: mark };
  const save = () => db.homeChecklist.upsert({ where: { nextDnsId }, create: { nextDnsId, ...change }, update: change });
  // The very first tick from two places at once: the second finds the row there and updates it.
  return marksOf(await save().catch(save));
}
