import { getDb } from "@/lib/prisma";
import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { loadProfileSettings, saveProfileSettings } from "@/lib/nextdns-profile";

/*
  GET   /api/mobile/profiles/:id/settings  → { name, settings }
  PATCH /api/mobile/profiles/:id/settings  → { ok }

  The app's protection editor, mirroring the web dashboard's profile settings.
  `:id` is the NextDNS profile id — which is public (it *is* the DNS address), so
  it proves nothing on its own: ownership is checked against the account's own
  assessments before any read or write. The locked (recovery-critical)
  protections are enforced server-side in `saveProfileSettings`, so no crafted
  request from a modified app can ever switch them off.
*/

type Params = { params: Promise<{ id: string }> };

async function ownsProfile(userId: string, nextDnsId: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  try {
    const row = await db.assessment.findFirst({
      where: { nextDnsId, userId },
      select: { id: true },
    });
    return Boolean(row);
  } catch {
    return false;
  }
}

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

  const loaded = await loadProfileSettings(id);
  if (!loaded.ok || !loaded.settings) {
    return apiError("server_error", "تعذّر تحميل إعدادات الحماية.", 500);
  }
  return Response.json({ name: loaded.name ?? null, settings: loaded.settings });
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

  const body = await readJson(req);
  const result = await saveProfileSettings(id, (body as { settings?: unknown }).settings);
  if (!result.ok) {
    return apiError("server_error", "تعذّر حفظ الإعدادات. حاول مرة أخرى.", 500);
  }
  return Response.json({ ok: true });
}
