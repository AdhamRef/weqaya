import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { getMobileUser, ownsProfile, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { getDb } from "@/lib/prisma";
import { lockable } from "@/lib/block-locks";
import { lockBlocks } from "@/lib/nextdns-profile";
import type { BlockKey } from "@/lib/block-wait";

/*
  POST /api/mobile/profiles/:id/locks  { blocks: ["app:tiktok", …] }  →  { locks }

  Lock blocks for good. There is no route to open one again: the person writes to
  us, and an admin switches it off in the dashboard.
*/

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  if (!getDb()) return NO_DB();
  if (!isNextDnsConfigured()) {
    return apiError("unavailable", "الخدمة غير متاحة حاليًا. حاول لاحقًا.", 503);
  }

  const { id } = await params;
  if (!(await ownsProfile(user.id, id))) {
    return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);
  }

  const { blocks } = await readJson(req);
  const list = Array.isArray(blocks) ? blocks.map(lockable) : [];
  // One we don't know means an app and server that disagree: lock nothing rather than some.
  if (list.length === 0 || list.length > 100 || list.includes(null)) {
    return apiError("invalid_request", "طلب غير صالح.", 400);
  }

  const result = await lockBlocks(id, list as BlockKey[]).catch((err) => {
    console.error("mobile lock failed:", err);
    return { ok: false as const };
  });
  if (!result.ok) return apiError("server_error", "تعذّر القفل. حاول مرة أخرى.", 500);
  return Response.json({ locks: result.locks });
}
