import { getDb } from "@/lib/prisma";
import { eraseDue } from "@/lib/reviews";

/*
  GET /api/cron/deletions, once a day (vercel.json): erases the accounts whose wait is
  over. Phones trigger the same thing earlier; this is for people with no phone on it.

  Safe for anyone to call: it only does what is already due, and says nothing about it.
*/

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  if (!db) return Response.json({ ok: false }, { status: 503 });
  try {
    await eraseDue(db);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("due deletions failed:", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
