import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { otherPhone } from "@/lib/phone";
import { getDb } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { openThread, sendMessage, unreadReplyAt } from "@/lib/messages";

/*
  «تواصل معنا» in the app. See lib/messages.ts.

  GET                     → { messages }  opening it marks our reply as read
  GET  ?peek=1            → { replyAtMs } only whether a reply is waiting
  POST { id, topic, text, phone } → { messages }  phone: where to reach them
*/

const FAILED = () => apiError("server_error", "تعذّر الإرسال. حاول مرة أخرى.", 500);

export async function GET(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  try {
    if (new URL(req.url).searchParams.has("peek")) {
      return Response.json({ replyAtMs: await unreadReplyAt(db, user.id) });
    }
    return Response.json({ messages: await openThread(db, user.id) });
  } catch (err) {
    console.error("mobile messages failed:", err);
    return FAILED();
  }
}

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  const db = getDb();
  if (!db) return NO_DB();
  const body = await readJson(req);
  if (!checkRateLimit(`message:${user.id}`, 20, 60 * 60_000).ok) {
    return apiError("rate_limited", "أرسلت رسائل كثيرة. حاول بعد ساعة.", 429);
  }
  try {
    // A deleted account's token still verifies; it has nobody to answer.
    const account = await db.user.findUnique({ where: { id: user.id }, select: { phone: true } });
    if (!account) return UNAUTHORIZED();
    if (!(await sendMessage(db, user.id, body, otherPhone(body.phone, account.phone)))) return apiError("invalid_request", "اكتب رسالتك أولًا.", 400);
    return Response.json({ messages: await openThread(db, user.id) });
  } catch (err) {
    console.error("mobile message failed:", err);
    return FAILED();
  }
}
