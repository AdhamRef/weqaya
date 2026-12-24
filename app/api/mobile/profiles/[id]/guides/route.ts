import { getDb } from "@/lib/prisma";
import { validateAnswers } from "@/lib/answers";
import { buildSetupGuides } from "@/lib/setup-guides";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError } from "@/lib/mobile-auth";

/*
  GET /api/mobile/profiles/:id/guides  →  { guides: DeviceGuide[] }

  The app's "تركيب" screen: the exact setup guides the website's activation
  page shows — every device, the profile's real DNS addresses, the same steps
  and screenshots — so a parent can protect the family laptop or the home router
  from the phone. Built by the same `buildSetupGuides` as the web, so the two
  never drift.

  `?phone=ar|en` is the language the person's phone is in. Unless they chose one for the
  phones, those guides name its buttons in that language.

  Screenshot paths are made absolute here; the app has no idea where the site
  is hosted beyond its API base. `:id` is the NextDNS profile id, and ownership
  is checked against the account's own assessments.
*/

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();

  const { id } = await params;

  try {
    const row = await db.assessment.findFirst({ where: { nextDnsId: id, userId: user.id } });
    if (!row) return apiError("forbidden", "لا تملك صلاحية على ملف الحماية هذا.", 403);

    const answers = validateAnswers(row);
    if (!answers) return apiError("server_error", "تعذّر تحميل خطوات التركيب.", 500);

    const url = new URL(req.url);
    const origin = url.origin;
    const phone = url.searchParams.get("phone");
    const languages = phone === "en" || phone === "ar" ? { android: phone, iphone: phone, ...answers.deviceLanguages } as const : answers.deviceLanguages;
    const guides = (await buildSetupGuides({ ...answers, deviceLanguages: languages })).map((g) => ({
      ...g,
      steps: g.steps.map((s) => ({
        ...s,
        screenshots: s.screenshots?.map((src) => new URL(src, origin).toString()),
      })),
    }));

    return Response.json({ guides });
  } catch (err) {
    console.error("mobile guides failed:", err);
    return apiError("server_error", "تعذّر تحميل خطوات التركيب.", 500);
  }
}
