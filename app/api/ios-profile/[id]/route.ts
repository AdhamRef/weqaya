import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { getProvider } from "@/lib/providers";
import { buildIosProfile, isValidNextDnsId } from "@/lib/ios-profile";

/*
  GET /api/ios-profile/:id  →  Weekaya.mobileconfig

  The iPhone/iPad install: Safari downloads this, iOS offers to install it, and
  the whole device's DNS goes through the user's own protection. Only the
  signed-in owner of the profile can download it.
*/

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  if (!isValidNextDnsId(id)) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();
  if (!user) {
    return Response.redirect(new URL(`/login?next=/ios`, _req.url), 303);
  }

  const db = getDb();
  if (!db) return new Response("Unavailable", { status: 503 });

  const row = await db.assessment.findFirst({
    where: { nextDnsId: id, userId: user.id },
    select: { profileName: true, beneficiaryName: true, recommendedId: true },
  });
  if (!row) return new Response("Not found", { status: 404 });

  const label =
    row.beneficiaryName || row.profileName || getProvider(row.recommendedId)?.name || "الحماية";

  return new Response(buildIosProfile(id, label), {
    headers: {
      "Content-Type": "application/x-apple-aspen-config; charset=utf-8",
      "Content-Disposition": 'attachment; filename="Weekaya.mobileconfig"',
      "Cache-Control": "no-store",
    },
  });
}
