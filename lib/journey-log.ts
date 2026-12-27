/** Writes the journey log (lib/journey.ts). Server only. */
import type { PrismaClient } from "@prisma/client";
import type { AppEvent } from "./journey";

const DAY = 24 * 3600_000;

/**
 * Add to someone's log. Never throws: losing a line must not fail the request it came
 * with. The same thing again on the same phone within a day counts up instead.
 */
export async function logEvents(
  db: PrismaClient,
  userId: string,
  events: (Omit<AppEvent, "at"> & { at?: Date })[],
  deviceId: string | null = null,
): Promise<void> {
  try {
    for (const { kind, detail, at = new Date() } of events) {
      const same = await db.journeyEvent.findFirst({
        where: { userId, deviceId, kind, detail, lastAt: { gt: new Date(at.getTime() - DAY) } },
        select: { id: true, lastAt: true },
      });
      if (same) {
        // A phone sends again what it wasn't told we got.
        if (at > same.lastAt) await db.journeyEvent.update({ where: { id: same.id }, data: { count: { increment: 1 }, lastAt: at } });
      } else {
        await db.journeyEvent.create({ data: { userId, deviceId, kind, detail, at, lastAt: at } });
      }
    }
  } catch (err) {
    console.error("journey log:", err instanceof Error ? err.message : err);
  }
}
