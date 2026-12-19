import { purgeDueDeletions } from "@/lib/account-deletion";

/*
  Daily sweep (vercel.json → crons): erase accounts whose deletion wait is over.

  Vercel sends `Authorization: Bearer $CRON_SECRET`. Without CRON_SECRET set the
  route refuses everything, so it can never be triggered by a stranger.
*/

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await purgeDueDeletions();
  console.log("purge-deleted-accounts:", result);
  return Response.json({ ok: true, ...result });
}
