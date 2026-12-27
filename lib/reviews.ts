/**
 * Requests to stop protection, decided by an admin, and to delete an account. The team
 * can also do either without a request (releasePhone, eraseNow). A deletion someone asks for
 * nobody here can refuse: it runs by itself after ERASE_WAIT_MS unless its owner takes
 * it back. The wait is the one every block has, so deleting is no quick way out.
 * SERVER ONLY, and auth-free: callers check who is asking first.
 *
 * The phone learns the answer from its heartbeat (`needsSync`), applies it, then
 * confirms (`acknowledge`), which is how the dashboard knows protection really
 * stopped rather than just that we said so.
 */
import type { PrismaClient, ReviewRequest } from "@prisma/client";
import { eraseAccount } from "@/lib/account-deletion";
import { HEARTBEAT_STALE_MS, validDeviceId } from "@/lib/devices";
import { MAX_TEXT, REASONS, TEAM, isReviewKind, type ReviewKind } from "@/lib/review-reasons";

export const ERASE_WAIT_MS = 3 * 24 * 60 * 60_000;

/** What the person sees of their own request. */
export interface ReviewView {
  id: string;
  kind: ReviewKind;
  status: "pending" | "approved" | "declined";
  createdAtMs: number;
  /** Changes with every answer. Null until there is one. */
  answeredAtMs: number | null;
  reply: string;
  allowUninstall: boolean;
  delivered: boolean;
  /** An open deletion: when it happens. Null on older requests, which wait for us. */
  eraseAtMs: number | null;
}

export interface ReviewState {
  /** The latest stop request for this phone and the latest deletion request. */
  requests: ReviewView[];
  /** The account is gone: the phone should let go of everything and sign out. */
  accountDeleted: boolean;
}

const text = (x: unknown): string => (typeof x === "string" ? x.trim().slice(0, MAX_TEXT) : "");

const view = (r: ReviewRequest): ReviewView => ({
  id: r.id,
  kind: r.kind as ReviewKind,
  status: r.status as ReviewView["status"],
  createdAtMs: r.createdAt.getTime(),
  answeredAtMs: r.answeredAt?.getTime() ?? null,
  reply: r.reply,
  allowUninstall: r.allowUninstall,
  delivered: r.delivered,
  eraseAtMs: r.status === "pending" ? (r.eraseAt?.getTime() ?? null) : null,
});

const isDeletion = (r: ReviewRequest) => r.kind === "delete" && r.status === "approved";

/* ── The person's side ─────────────────────────────── */

export async function getReviews(
  db: PrismaClient,
  userId: string,
  deviceId = "",
): Promise<ReviewState> {
  await adoptOldDeletions(db, userId);
  await eraseDue(db, userId);
  const rows = await db.reviewRequest.findMany({
    where: { userId, OR: [{ kind: "delete" }, { kind: "stop", deviceId }] },
    orderBy: { createdAt: "desc" },
  });
  const latest = (kind: ReviewKind) =>
    rows.filter((r) => r.kind === kind).slice(0, 1).filter((r) => r.status !== "cancelled");
  return {
    requests: [...latest("stop"), ...latest("delete")].map(view),
    accountDeleted: rows.some(isDeletion),
  };
}

export type CreateResult = { ok: true } | { ok: false; reason: "invalid" | "details" };

export async function createReview(
  db: PrismaClient,
  userId: string,
  input: Record<string, unknown>,
  /** Where to reach them, when it isn't their account's number (otherPhone). */
  phone: string | null = null,
): Promise<CreateResult> {
  const { kind } = input;
  if (!isReviewKind(kind)) return { ok: false, reason: "invalid" };
  const reason = String(input.reason ?? "");
  // Deleting is their right: why is a question, not a condition.
  const optional = kind === "delete";
  if (!Object.hasOwn(REASONS[kind], reason) && !(optional && !reason)) return { ok: false, reason: "invalid" };
  const details = text(input.details);
  if (!optional && reason === "other" && details.length < 3) return { ok: false, reason: "details" };
  const deviceId = kind === "stop" ? input.deviceId : "";
  if (kind === "stop" && !validDeviceId(deviceId)) return { ok: false, reason: "invalid" };

  // App versions up to 1.9.0 promise that nothing happens before we answer, so only
  // those that show the date (`auto`) start the clock.
  const eraseAt = kind === "delete" && input.auto === true ? new Date(Date.now() + ERASE_WAIT_MS) : null;

  // One open request at a time; asking again changes nothing.
  const open = await db.reviewRequest.count({
    where: { userId, kind, deviceId: deviceId as string, status: "pending" },
  });
  if (open === 0) {
    await db.reviewRequest.create({
      data: {
        userId,
        kind,
        deviceId: deviceId as string,
        reason,
        details,
        wantsUninstall: input.wantsUninstall === true,
        wantsHelp: input.wantsHelp === true,
        phone,
        eraseAt,
      },
    });
  }
  return { ok: true };
}

/** Take back an open request. */
export async function cancelReviews(db: PrismaClient, userId: string, kind: ReviewKind, deviceId = "") {
  await db.reviewRequest.updateMany({
    where: { userId, kind, status: "pending", ...(kind === "stop" ? { deviceId } : {}) },
    data: { status: "cancelled", delivered: true },
  });
}

/** The phone applied the answer it saw. A newer answer stays undelivered. */
export async function acknowledge(db: PrismaClient, userId: string, id: string, answeredAtMs: number) {
  const answer = { id, userId, answeredAt: new Date(answeredAtMs) };
  await db.reviewRequest.updateMany({ where: answer, data: { delivered: true } });
  const [row] = await db.reviewRequest.findMany({ where: { ...answer, kind: "stop", status: "approved" } });
  if (!row) return;
  // It was already off or silent when we let it go, so it reports no stop of its own. Off on
  // purpose now: not one to follow up. A live one is left alone: they may have switched it on again.
  await db.device.updateMany({
    where: {
      deviceId: row.deviceId,
      ownerId: userId,
      OR: [{ vpnRunning: false }, { lastSeenAt: { lt: new Date(Date.now() - HEARTBEAT_STALE_MS) } }],
    },
    data: { vpnRunning: false, stoppedReason: "user" },
  });
}

/** For the heartbeat: is anything waiting for this phone, and how closely should it listen? */
export async function reviewPulse(
  db: PrismaClient,
  userId: string,
  deviceId: string,
): Promise<{ needsSync: boolean; waiting: boolean; accountDeleted: boolean }> {
  await eraseDue(db, userId);
  const rows = await db.reviewRequest.findMany({
    where: {
      userId,
      OR: [{ status: "pending" }, { delivered: false }, { kind: "delete", status: "approved" }],
    },
  });
  const mine = rows.filter((r) => r.kind === "delete" || r.deviceId === deviceId);
  const accountDeleted = rows.some(isDeletion);
  return {
    accountDeleted,
    needsSync: accountDeleted || mine.some((r) => !r.delivered && r.answeredAt !== null),
    waiting: mine.some((r) => r.status === "pending"),
  };
}

/* ── Deleting ──────────────────────────────────────── */

/** Erase the accounts whose wait is over. One that fails stays open for the next try. */
export async function eraseDue(db: PrismaClient, userId?: string) {
  const due = await db.reviewRequest.findMany({
    where: { kind: "delete", status: "pending", eraseAt: { lte: new Date() }, ...(userId ? { userId } : {}) },
    orderBy: { eraseAt: "asc" },
    take: 20,
  });
  for (const row of due) {
    const done = await erase(db, row).catch((err) => {
      console.error("due deletion failed:", err);
      return false;
    });
    if (!done) console.error("account not erased yet, request", row.id);
  }
}

async function erase(db: PrismaClient, row: Pick<ReviewRequest, "id" | "userId" | "reason">): Promise<boolean> {
  // Erase first: "approved" tells the phones to let go, so it must be true.
  if (!(await eraseAccount(db, row.userId))) return false;
  await db.reviewRequest.update({
    where: { id: row.id },
    data: {
      status: "approved",
      allowUninstall: true,
      answeredAt: new Date(),
      delivered: false,
      // Nothing personal stays behind.
      reason: row.reason === TEAM ? TEAM : "",
      details: "",
      reply: "",
      phone: null,
    },
  });
  return true;
}

/* ── The admin's side ──────────────────────────────── */

export type Decision = "approve" | "decline" | "message";
export type DecideResult = { ok: true } | { ok: false; reason: "invalid" | "gone" | "erase" };

export async function decideReview(
  db: PrismaClient,
  id: string,
  decision: Decision,
  options: { reply?: unknown; allowUninstall?: unknown },
): Promise<DecideResult> {
  const reply = text(options.reply);
  // Turning someone down, or writing to them, without a word helps nobody.
  if (decision !== "approve" && !reply) return { ok: false, reason: "invalid" };

  const row = await db.reviewRequest.findUnique({ where: { id } });
  if (!row || row.status !== "pending") return { ok: false, reason: "gone" };
  // Nobody can be refused the deletion of their own data.
  if (decision === "decline" && row.kind === "delete") return { ok: false, reason: "invalid" };

  if (decision === "approve" && row.kind === "delete") {
    return (await erase(db, row)) ? { ok: true } : { ok: false, reason: "erase" };
  }

  const status = decision === "approve" ? "approved" : decision === "decline" ? "declined" : "pending";
  // Matching on "pending" again: the person may have cancelled meanwhile.
  const { count } = await db.reviewRequest.updateMany({
    where: { id, status: "pending" },
    data: {
      status,
      reply,
      allowUninstall: decision === "approve" && options.allowUninstall === true,
      answeredAt: new Date(),
      delivered: false,
    },
  });
  return count === 1 ? { ok: true } : { ok: false, reason: "gone" };
}

/**
 * Let one phone go without a request from it: protection stops, the lock lifts and the app
 * can be removed. It travels as an approved request, which every app since 1.6 obeys.
 */
export async function releasePhone(db: PrismaClient, userId: string, deviceId: string) {
  const answer = {
    status: "approved",
    // The app's own words say it all: stopped, and it can be removed.
    reply: "",
    allowUninstall: true,
    answeredAt: new Date(),
    delivered: false,
  };
  const [last] = await db.reviewRequest.findMany({
    where: { userId, kind: "stop", deviceId },
    orderBy: { createdAt: "desc" },
    take: 1,
  });
  // The phone acts on the latest one only: an open or unheard one becomes this answer.
  if (last && (last.status === "pending" || !last.delivered)) {
    await db.reviewRequest.update({ where: { id: last.id }, data: answer });
  } else {
    await db.reviewRequest.create({ data: { userId, kind: "stop", deviceId, reason: TEAM, ...answer } });
  }
}

/**
 * Delete an account now, asked for or not. Recorded first and already due: if NextDNS fails,
 * the next sweep tries again.
 */
export async function eraseNow(db: PrismaClient, userId: string): Promise<boolean> {
  const [open] = await db.reviewRequest.findMany({ where: { userId, kind: "delete", status: "pending" } });
  const eraseAt = new Date();
  const row = open
    ? await db.reviewRequest.update({ where: { id: open.id }, data: { eraseAt } })
    : await db.reviewRequest.create({ data: { userId, kind: "delete", reason: TEAM, eraseAt } });
  return erase(db, row);
}

/**
 * Deletions asked for before requests were reviewed ran by themselves after three
 * days. Bring them into the same list, with their original date, so none is lost.
 */
export async function adoptOldDeletions(db: PrismaClient, userId?: string) {
  const users = await db.user.findMany({
    where: { ...(userId ? { id: userId } : {}), deletionRequestedAt: { not: null } },
    select: { id: true, deletionRequestedAt: true },
  });
  for (const u of users) {
    const open = await db.reviewRequest.count({ where: { userId: u.id, kind: "delete", status: "pending" } });
    if (open === 0 && u.deletionRequestedAt) {
      await db.reviewRequest.create({
        data: {
          userId: u.id,
          kind: "delete",
          reason: "other",
          details: "طلب من قبل نظام المراجعة، وكان موعد حذفه بعد ٣ أيام.",
          createdAt: u.deletionRequestedAt,
        },
      });
    }
    await db.user.update({ where: { id: u.id }, data: { deletionRequestedAt: null } });
  }
}
