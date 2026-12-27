/** Requests as the dashboard shows them: with the person, the phone and the history. */
import type { PrismaClient } from "@prisma/client";
import { deviceName, latestPhone } from "@/lib/device-stats";
import { isProtectionLive } from "@/lib/devices";
import { adoptOldDeletions } from "@/lib/reviews";
import { REASONS, TEAM, type ReviewKind } from "@/lib/review-reasons";

export interface AdminReview {
  id: string;
  kind: ReviewKind;
  /** The app install a stop is for. Empty for deletions. */
  deviceId: string;
  status: "pending" | "approved" | "declined" | "cancelled";
  /** The team did it without being asked in the app. */
  byTeam: boolean;
  reason: string;
  details: string;
  wantsUninstall: boolean;
  wantsHelp: boolean;
  /** Where to reach them, when it isn't their account's number. */
  phone: string | null;
  reply: string;
  allowUninstall: boolean;
  delivered: boolean;
  createdAt: string;
  answeredAt: string | null;
  /** When an open deletion happens by itself. Null on older ones, which wait for us. */
  eraseAt: string | null;
  /** Null once the account is deleted. */
  user: { id: string; name: string; phone: string; since: string } | null;
  device: { name: string; android: string | null; live: boolean; lastSeen: string | null } | null;
  /** Requests this person made before this one. */
  earlier: number;
}

/** How many people are waiting for an answer, old deletion requests included. */
export async function countWaiting(db: PrismaClient): Promise<number> {
  const [open, old] = await Promise.all([
    db.reviewRequest.count({ where: { status: "pending" } }),
    db.user.count({ where: { deletionRequestedAt: { not: null } } }),
  ]);
  return open + old;
}

export async function listReviews(
  db: PrismaClient,
  filter: { status?: "pending" | "closed"; userId?: string } = {},
): Promise<AdminReview[]> {
  await adoptOldDeletions(db, filter.userId);
  const pending = filter.status === "pending";
  const rows = await db.reviewRequest.findMany({
    where: {
      ...(filter.userId ? { userId: filter.userId } : {}),
      ...(filter.status ? { status: pending ? "pending" : { not: "pending" } } : {}),
    },
    // The longest wait comes first; history reads newest first.
    orderBy: { createdAt: pending ? "asc" : "desc" },
    take: 200,
  });
  const userIds = [...new Set(rows.map((r) => r.userId))];
  const [users, devices, all] = await Promise.all([
    db.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, phone: true, createdAt: true },
    }),
    db.device.findMany({ where: { ownerId: { in: userIds } } }),
    db.reviewRequest.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, createdAt: true },
    }),
  ]);
  return rows.map((r) => {
    const user = users.find((u) => u.id === r.userId);
    const theirs = devices.filter((d) => d.ownerId === r.userId);
    // A stop request is for one phone. Deleting is for the account: show the phone they use.
    const device = r.deviceId ? theirs.find((d) => d.deviceId === r.deviceId) : latestPhone(theirs);
    const kind = r.kind as ReviewKind;
    return {
      id: r.id,
      kind,
      deviceId: r.deviceId,
      status: r.status as AdminReview["status"],
      byTeam: r.reason === TEAM,
      reason: REASONS[kind]?.[r.reason] ?? (r.reason === TEAM ? "قرار من الفريق" : r.reason || "لم يذكر سببًا"),
      details: r.details,
      wantsUninstall: r.wantsUninstall,
      wantsHelp: r.wantsHelp,
      phone: r.phone,
      reply: r.reply,
      allowUninstall: r.allowUninstall,
      delivered: r.delivered,
      createdAt: r.createdAt.toISOString(),
      answeredAt: r.answeredAt?.toISOString() ?? null,
      eraseAt: r.status === "pending" ? (r.eraseAt?.toISOString() ?? null) : null,
      user: user
        ? { id: user.id, name: user.name, phone: user.phone, since: user.createdAt.toISOString() }
        : null,
      device: device
        ? {
            name: deviceName(device),
            android: device.androidVersion,
            live: isProtectionLive(device),
            lastSeen: device.lastSeenAt?.toISOString() ?? null,
          }
        : null,
      earlier: all.filter((x) => x.userId === r.userId && x.createdAt < r.createdAt).length,
    };
  });
}
