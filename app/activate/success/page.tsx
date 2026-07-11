import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { decodeAnswers } from "@/lib/answers";
import { getActivationSnapshot } from "@/lib/nextdns-api";
import { getNextDnsSettings } from "@/app/dashboard/profiles/[id]/actions";
import { PARENTAL_CATEGORIES, PRIVACY_BLOCKLISTS } from "@/lib/nextdns-settings";
import { APP_SERVICES } from "@/lib/nextdns";
import { BLOCK_LABELS, DEVICE_LABELS } from "@/lib/types";
import {
  ActivatedCelebration,
  type CelebrationData,
} from "@/components/activate/activated-celebration";

export const metadata: Metadata = {
  title: "الحماية تعمل الآن",
  description: "تم تفعيل حمايتك بنجاح على جهازك.",
};

const CATEGORY_LABEL = new Map(PARENTAL_CATEGORIES.map((c) => [c.id, c.label]));
const BLOCKLIST_LABEL = new Map(PRIVACY_BLOCKLISTS.map((b) => [b.id, b.label]));
const APP_LABEL = new Map(APP_SERVICES.map((a) => [a.id, a.label]));

const label = <T,>(map: Map<string, T>, ids: string[]): T[] =>
  ids.map((id) => map.get(id)).filter((x): x is T => x != null);

export default async function ActivationSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const answers = decodeAnswers(token);
  if (!answers || !token) redirect("/start");
  const user = await getCurrentUser();
  if (!user) redirect(`/register?a=${token}`);

  const id = answers.nextDnsId ?? null;
  const db = getDb();

  // Live proof + live settings, in parallel. getNextDnsSettings also gates access
  // (only the owner / an admin can read a profile), so a stranger can't peek.
  const [snap, settingsRes] = await Promise.all([
    id ? getActivationSnapshot(id).catch(() => null) : Promise.resolve(null),
    id ? getNextDnsSettings(id) : Promise.resolve({ ok: false as const }),
  ]);

  // Self-heal the activation flag: we've navigated here off a proven setup, so the
  // best-effort success-screen write is no longer the only thing keeping the flag
  // honest (also keeps the admin activation-rate accurate). Best-effort, silent.
  let childName: string | null = null;
  if (db && id) {
    try {
      await db.assessment.updateMany({
        where: { nextDnsId: id, userId: user.id },
        data: { activated: true },
      });
    } catch {
      /* never block the celebration on analytics bookkeeping */
    }

    // Child / beneficiary name for a personal headline.
    const row = await db.assessment
      .findFirst({
        where: { nextDnsId: id, userId: user.id },
        select: { beneficiaryName: true },
      })
      .catch(() => null);
    childName = row?.beneficiaryName?.trim() || null;
  }

  const settings =
    settingsRes.ok && "settings" in settingsRes ? settingsRes.settings : null;

  // Prefer live NextDNS settings; fall back to the quiz answers so the page is
  // rich even if the API is briefly unreachable.
  const categories = settings
    ? label(CATEGORY_LABEL, settings.categories)
    : (answers.block ?? []).map((b) => BLOCK_LABELS[b]).filter(Boolean);
  const apps = settings
    ? label(APP_LABEL, settings.services)
    : label(APP_LABEL, answers.apps ?? []);
  const safeSearch = settings ? settings.safeSearch : answers.safeSearch === true;
  const securityCount = settings
    ? Object.values(settings.security).filter(Boolean).length
    : (answers.block ?? []).includes("malware")
      ? 11
      : 9;
  const blocklistLabels = settings
    ? label(BLOCKLIST_LABEL, settings.blocklists)
    : ["الحماية الموصى بها"];

  // Devices we actually saw resolving; else the personal devices they configured.
  const seen = (snap?.devices ?? []).map((d) => d.name).filter(Boolean);
  const configured = (answers.devices ?? [])
    .filter((d) => d !== "router")
    .map((d) => DEVICE_LABELS[d])
    .filter(Boolean);
  const devices = seen.length > 0 ? seen : configured;

  const live = Boolean(
    snap && ((snap.queries ?? 0) > 0 || (snap.devices?.length ?? 0) > 0),
  );

  const data: CelebrationData = {
    childName,
    devices,
    live,
    categories,
    apps,
    safeSearch,
    securityCount,
    blocklistLabels,
  };

  return <ActivatedCelebration data={data} />;
}
