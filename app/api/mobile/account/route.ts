import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { getDb } from "@/lib/prisma";
import {
  getDeletionStatus,
  requestDeletion,
  cancelDeletion,
} from "@/lib/account-deletion";

/*
  Account deletion from inside the app (Google Play requirement).

  GET  /api/mobile/account                      → { deletion: DeletionStatus | null }
  POST /api/mobile/account { action: "delete" } → start the waiting period
  POST /api/mobile/account { action: "cancel" } → keep the account

  The erase itself runs after the wait — see lib/account-deletion.ts.
*/

export async function GET(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  if (!getDb()) return NO_DB();
  return Response.json({ deletion: await getDeletionStatus(user.id) });
}

export async function POST(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  if (!getDb()) return NO_DB();

  const body = await readJson(req);
  try {
    if (body.action === "delete") {
      return Response.json({ deletion: await requestDeletion(user.id) });
    }
    if (body.action === "cancel") {
      await cancelDeletion(user.id);
      return Response.json({ deletion: null });
    }
    return apiError("invalid_action", "طلب غير صالح.", 400);
  } catch (err) {
    console.error("mobile account action failed:", err);
    return apiError("server_error", "تعذّر تنفيذ الطلب. حاول مرة أخرى.", 500);
  }
}
