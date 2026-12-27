import { getDb } from "@/lib/prisma";
import { deriveNextDnsEndpoints } from "@/lib/nextdns";
import { getProvider } from "@/lib/providers";
import { getMobileUser, UNAUTHORIZED, NO_DB, apiError } from "@/lib/mobile-auth";

/*
  GET /api/mobile/profiles  →  { user, profiles: [...] }

  Note this is plural, unlike the single `/profile` in the original app spec:
  `Assessment` is one-to-many off `User`, so a person who set up protection for
  themselves *and* for a relative genuinely has several NextDNS profiles. The
  app lets them pick which one this device protects with, and remembers it.

  Only profiles that were actually provisioned (`nextDnsId != null`) can protect
  a device, so unfinished assessments are filtered out.
*/

export interface MobileProfile {
  /** The NextDNS profile id. Not a secret — it *is* the DNS address. */
  profileId: string;
  /** DoT server name the app pins its TLS session to. */
  dnsHostname: string;
  displayName: string;
  createdAt: string;
}

export async function GET(req: Request) {
  const user = await getMobileUser(req);
  if (!user) return UNAUTHORIZED();

  const db = getDb();
  if (!db) return NO_DB();

  try {
    // Their details may have changed on another phone since this token was made.
    const account = await db.user.findUnique({ where: { id: user.id }, select: { name: true, phone: true } });
    const rows = await db.assessment.findMany({
      where: { userId: user.id, nextDnsId: { not: null } },
      select: {
        nextDnsId: true,
        profileName: true,
        beneficiaryName: true,
        recommendedId: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const profiles: MobileProfile[] = rows.map((row) => {
      const id = row.nextDnsId as string;
      return {
        profileId: id,
        dnsHostname: deriveNextDnsEndpoints(id).dot,
        // Same label the web dashboard shows, so the two never disagree about
        // what a profile is called (app/dashboard/layout.tsx).
        displayName:
          row.beneficiaryName ||
          row.profileName ||
          getProvider(row.recommendedId)?.name ||
          "الحماية",
        createdAt: row.createdAt.toISOString(),
      };
    });

    return Response.json({
      user: { id: user.id, name: account?.name ?? user.name, phone: account?.phone ?? user.phone },
      profiles,
    });
  } catch (err) {
    console.error("mobile profiles failed:", err);
    return apiError("server_error", "تعذّر تحميل ملفات الحماية.", 500);
  }
}
