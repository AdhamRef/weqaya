/**
 * «تواصل معنا»: the conversation between a person and us.
 * SERVER ONLY, and auth-free: callers check who is asking first.
 *
 * Every write also states what it saw (`lastAt`), so a message that arrives while an
 * admin is typing is never marked as answered by a reply written before it.
 */
import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient, type SupportThread } from "@prisma/client";
import { deviceName, phoneFor } from "@/lib/device-stats";
import { MAX_MESSAGE, TOPICS } from "@/lib/message-topics";

/** The phone keeps up with this many; older ones stay in the dashboard. */
const SHOWN = 100;

/** What the person sees of their own conversation. */
export interface MessageView {
  id: string;
  fromTeam: boolean;
  topic: string;
  text: string;
  atMs: number;
}

const clean = (x: unknown): string => (typeof x === "string" ? x.trim().slice(0, MAX_MESSAGE) : "");

export const isMessageId = (x: unknown): x is string => typeof x === "string" && /^[\w-]{8,64}$/.test(x);

/* ── The person's side ─────────────────────────────── */

/** Opening the conversation is what marks our reply as read. */
export async function openThread(db: PrismaClient, userId: string): Promise<MessageView[]> {
  const thread = await db.supportThread.findUnique({ where: { id: userId } });
  if (!thread) return [];
  if (thread.unread) {
    await db.supportThread.updateMany({ where: { id: userId, lastAt: thread.lastAt }, data: { unread: false } });
  }
  return thread.messages
    .slice(-SHOWN)
    .map((m) => ({ id: m.id, fromTeam: m.fromTeam, topic: m.topic, text: m.text, atMs: m.at.getTime() }));
}

/** When we replied, while the person hasn't read it. */
export async function unreadReplyAt(db: PrismaClient, userId: string): Promise<number | null> {
  const t = await db.supportThread.findUnique({ where: { id: userId }, select: { unread: true, repliedAt: true } });
  return t?.unread ? (t.repliedAt?.getTime() ?? null) : null;
}

export async function sendMessage(
  db: PrismaClient,
  userId: string,
  input: { id?: unknown; topic?: unknown; text?: unknown; deviceId?: unknown },
  /** Where to reach them, when it isn't their account's number (otherPhone). */
  phone: string | null = null,
): Promise<boolean> {
  const text = clean(input.text);
  if (!text || !isMessageId(input.id)) return false;
  const topic = typeof input.topic === "string" && Object.hasOwn(TOPICS, input.topic) ? input.topic : "";
  const at = new Date();
  const deviceId = isMessageId(input.deviceId) ? input.deviceId : null;
  const message = { id: input.id, fromTeam: false, topic, text, at, deviceId, phone };
  const add = () =>
    db.supportThread.updateMany({
      where: { id: userId, messages: { none: { id: message.id } } },
      data: { messages: { push: message }, waiting: true, lastAt: at },
    });

  if ((await add()).count > 0) return true;
  if (await db.supportThread.count({ where: { id: userId } })) return true; // Sent before.
  try {
    await db.supportThread.create({ data: { id: userId, messages: [message], waiting: true, lastAt: at } });
  } catch (err) {
    // Two first messages at once: the other one made the thread.
    if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") throw err;
    await add();
  }
  return true;
}

/* ── Our side ──────────────────────────────────────── */

export const countThreadsWaiting = (db: PrismaClient): Promise<number> =>
  db.supportThread.count({ where: { waiting: true } });

/**
 * @param seenLastAt the newest message the admin had on screen.
 * @returns "newer" when another message arrived meanwhile: sent, but still waiting.
 */
export async function replyToThread(
  db: PrismaClient,
  id: string,
  input: unknown,
  seenLastAt: Date,
): Promise<"ok" | "newer" | "empty" | "gone"> {
  const text = clean(input);
  if (!text) return "empty";
  const at = new Date();
  const push = { messages: { push: { id: randomUUID(), fromTeam: true, topic: "", text, at } }, unread: true, repliedAt: at };
  const answered = await db.supportThread.updateMany({
    where: { id, lastAt: seenLastAt },
    data: { ...push, waiting: false, lastAt: at },
  });
  if (answered.count > 0) return "ok";
  const sent = await db.supportThread.updateMany({ where: { id }, data: { ...push, lastAt: at } });
  return sent.count > 0 ? "newer" : "gone";
}

/** Nothing to answer (a thank you, say): take it off the waiting list. */
export async function closeThread(db: PrismaClient, id: string, seenLastAt: Date): Promise<boolean> {
  const done = await db.supportThread.updateMany({ where: { id, lastAt: seenLastAt }, data: { waiting: false } });
  return done.count > 0;
}

export interface ThreadRow {
  id: string;
  name: string;
  /** Where to reach them: the number they last wrote, or else their account's. */
  phone: string;
  waiting: boolean;
  /** Their latest message, and since when they've been waiting for an answer. */
  text: string;
  topic: string;
  fromTeam: boolean;
  at: Date;
  /** The phone it came from, or else the one they used last. */
  device: string | null;
}

/** Threads with their person. Whoever has waited longest first; the rest newest first. */
export async function listThreads(db: PrismaClient, waiting: boolean): Promise<ThreadRow[]> {
  const threads = await db.supportThread.findMany({
    where: { waiting },
    orderBy: { lastAt: "desc" },
    take: 200,
  });
  const ids = threads.map((t) => t.id);
  const [users, phones] = await Promise.all([
    db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, phone: true, phoneChangedAt: true } }),
    // Only adds a line, so failing here must not hide who wrote.
    db.device.findMany({ where: { ownerId: { in: ids } } }).catch(() => []),
  ]);
  const rows = threads.flatMap((t) => {
    const user = users.find((u) => u.id === t.id);
    const last = t.messages.at(-1);
    if (!user || !last) return [];
    const device = phoneFor(
      phones.filter((p) => p.ownerId === t.id),
      t.messages.findLast((m) => !m.fromTeam)?.deviceId,
    );
    return [
      {
        id: t.id,
        name: user.name,
        phone: reachOn(t, user.phoneChangedAt) ?? user.phone,
        waiting: t.waiting,
        text: last.text,
        topic: TOPICS[latestTopic(t)] ?? "",
        fromTeam: last.fromTeam,
        at: waiting ? waitingSince(t) : last.at,
        device: device ? deviceName(device) : null,
      },
    ];
  });
  return waiting ? rows.sort((a, b) => a.at.getTime() - b.at.getTime()) : rows;
}

const latestTopic = (t: SupportThread): string => t.messages.findLast((m) => !m.fromTeam && m.topic)?.topic ?? "";

/**
 * The number they last asked to be reached on. Null for their account's own, and when
 * they changed that one since: what they told us last wins.
 */
export function reachOn(t: Pick<SupportThread, "messages">, phoneChangedAt: Date | null = null): string | null {
  const last = t.messages.findLast((m) => !m.fromTeam);
  return last?.phone && !(phoneChangedAt && phoneChangedAt > last.at) ? last.phone : null;
}

/** The first message after our last reply: writing again doesn't send them to the back. */
function waitingSince(t: SupportThread): Date {
  const reply = t.messages.findLastIndex((m) => m.fromTeam);
  return (t.messages[reply + 1] ?? t.messages[t.messages.length - 1]).at;
}
