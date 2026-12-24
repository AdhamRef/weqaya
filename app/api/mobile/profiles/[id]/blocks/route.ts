import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { getMobileUser, ownsProfile, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { getDb } from "@/lib/prisma";
import { blockStep } from "@/lib/block-requests";
import type { BlockKey, BlockStep } from "@/lib/block-wait";

/*
  POST /api/mobile/profiles/:id/blocks  { block: "app:tiktok", step }
    →  { off, tooEarly, waits? }

  Switching a saved block off, one step at a time: "request" starts the wait,
  "keep" changes one's mind, "finish" switches it off once the wait is over. The
  same requests the website uses, so every phone on the account shares them.
*/

type Params = { params: Promise<{ id: string }> };

const STEPS: readonly BlockStep[] = ["request", "keep", "finish"];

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

  const { block, step } = await readJson(req);
  if (typeof block !== "string" || !block.includes(":") || !STEPS.includes(step as BlockStep)) {
    return apiError("invalid_request", "طلب غير صالح.", 400);
  }

  const result = await blockStep(id, block as BlockKey, step as BlockStep).catch((err) => {
    console.error("mobile block step failed:", err);
    return { ok: false as const, reason: "failed" as const };
  });
  if (result.ok) return Response.json({ off: result.off, tooEarly: false, waits: result.waits });
  if (result.reason === "too-early") return Response.json({ off: false, tooEarly: true });
  return apiError("server_error", "تعذّر حفظ التغيير. حاول مرة أخرى.", 500);
}
