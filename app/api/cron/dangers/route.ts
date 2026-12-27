import { countDangers } from "@/lib/dangers";
import { dangerSource } from "@/lib/nextdns-api";
import { getDb } from "@/lib/prisma";

/*
  GET /api/cron/dangers, once a day (vercel.json): adds up the dangers we stopped, so no
  day is missed when nobody opens the dashboard.

  Safe for anyone to call: it counts at most every ten minutes and answers with no numbers.
*/

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const db = getDb();
  if (!db) return Response.json({ ok: false }, { status: 503 });
  try {
    await countDangers(db, dangerSource);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("counting dangers failed:", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
