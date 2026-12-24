import { getDb } from "@/lib/prisma";
import { getMobileUser, ownsProfile, UNAUTHORIZED, NO_DB, apiError, readJson } from "@/lib/mobile-auth";
import { readMark } from "@/lib/home-devices";
import { loadHomeMarks, saveHomeMark } from "@/lib/home-checklist";

/*
  GET  /api/mobile/profiles/:id/home-devices                                        → { marks }
  POST /api/mobile/profiles/:id/home-devices  { device, mark: "done"|"absent"|"none" } → { marks }

  «احمِ البيت كله»: what the person says about each device at home. Shared with the
  website's dashboard. A tick is their word; nothing here checks a device.
*/

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  if (!getDb()) return NO_DB();

  const { id } = await params;
  if (!(await ownsProfile(user.id, id))) {
    return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);
  }

  const marks = await loadHomeMarks(id).catch((err) => {
    console.error("mobile home devices failed:", err);
    return null;
  });
  if (!marks) return apiError("server_error", "تعذّر تحميل علاماتك.", 500);
  return Response.json({ marks });
}

export async function POST(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();
  if (!getDb()) return NO_DB();

  const { id } = await params;
  if (!(await ownsProfile(user.id, id))) {
    return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);
  }

  const body = await readJson(req);
  const change = readMark(body.device, body.mark);
  if (!change) return apiError("invalid_request", "طلب غير صالح.", 400);

  const marks = await saveHomeMark(id, change.device, change.mark).catch((err) => {
    console.error("mobile home device mark failed:", err);
    return null;
  });
  if (!marks) return apiError("server_error", "تعذّر الحفظ. حاول مرة أخرى.", 500);
  return Response.json({ marks });
}
