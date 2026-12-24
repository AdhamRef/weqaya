import { getDb } from "@/lib/prisma";
import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { getMobileUser, ownsProfile, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { listLocks } from "@/lib/block-locks";
import { isCommitted, listBlockWaits, saveKeepingBlocks } from "@/lib/block-requests";
import { loadProfileSettings } from "@/lib/nextdns-profile";

/*
  GET   /api/mobile/profiles/:id/settings  → { name, settings, locks, held, waits }
  PATCH /api/mobile/profiles/:id/settings  → { ok, settings? }

  `held`: this protection has been in use, so switching a saved block off waits
  (POST …/blocks). A PATCH never drops one; `settings` comes back when it tried.

  The app's protection editor, mirroring the web dashboard's profile settings.
  `:id` is the NextDNS profile id — which is public (it *is* the DNS address), so
  it proves nothing on its own: ownership is checked against the account's own
  assessments before any read or write. The locked (recovery-critical)
  protections are enforced server-side in `saveProfileSettings`, so no crafted
  request from a modified app can ever switch them off.
*/

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();
  if (!isNextDnsConfigured()) {
    return apiError("unavailable", "الخدمة غير متاحة حاليًا. حاول لاحقًا.", 503);
  }

  const { id } = await params;
  if (!(await ownsProfile(user.id, id))) {
    return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);
  }

  const [loaded, held] = await Promise.all([loadProfileSettings(id), isCommitted(id)]);
  if (!loaded.ok || !loaded.settings) {
    return apiError("server_error", "تعذّر تحميل إعدادات الحماية.", 500);
  }
  const locks = await listLocks(id).catch(() => null);
  if (!locks) return apiError("server_error", "تعذّر تحميل إعدادات الحماية.", 500);
  const waits = await listBlockWaits(id, loaded.settings).catch(() => []);
  return Response.json({ name: loaded.name ?? null, settings: loaded.settings, locks, held, waits });
}

export async function PATCH(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();
  if (!isNextDnsConfigured()) {
    return apiError("unavailable", "الخدمة غير متاحة حاليًا. حاول لاحقًا.", 503);
  }

  const { id } = await params;
  if (!(await ownsProfile(user.id, id))) {
    return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);
  }

  const body = (await readJson(req)) as { settings?: unknown; keeps?: unknown };
  const result = await saveKeepingBlocks(id, body.settings).catch(() => ({ ok: false as const, settings: undefined }));
  if (!result.ok) {
    return apiError("server_error", "تعذّر حفظ الإعدادات. حاول مرة أخرى.", 500);
  }
  // Apps before 1.8 ran the wait on the phone and would show the block as off.
  if (result.settings && body.keeps !== true) {
    return apiError("block_waits", "حدّث التطبيق لإلغاء حجب محفوظ.", 409);
  }
  return Response.json({ ok: true, settings: result.settings });
}
