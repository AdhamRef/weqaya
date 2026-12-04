import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { needsNextDns } from "@/lib/nextdns";
import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { buildSetupGuides, detectableProfileId } from "@/lib/setup-guides";
import { Activation } from "@/components/activate/activation";
import { ProvisionError } from "@/components/activate/provision-error";

export const metadata: Metadata = {
  title: "تفعيل الحماية",
  description: "فعّل حمايتك خطوة بخطوة على كل أجهزتك.",
};

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const answers = decodeAnswers(token);

  // Activation only makes sense with a recommendation behind it.
  if (!answers || !token) redirect("/start");
  // Behind the sign-up gate, just like the result page.
  if (!(await getCurrentUser())) redirect(`/register?a=${token}`);

  // A personal NextDNS profile was required (app/category blocking on a device
  // other than the router) but the API never created one — while NextDNS IS
  // configured. Never drop the person into setup on a resolver that won't
  // enforce their choices: show a clear error with a retry instead. (When no key
  // is configured — dev — we intentionally fall through to the public resolver.)
  const requiresProfile =
    needsNextDns(answers.block) &&
    answers.devices.some((d) => d !== "router");
  if (requiresProfile && !answers.nextDnsId && isNextDnsConfigured()) {
    return <ProvisionError token={token} />;
  }

  // Every device's guide (not only the ones picked), with the profile's real
  // addresses read from NextDNS — see buildSetupGuides.
  const guides = await buildSetupGuides(answers);

  // Auto-detection polls the personal NextDNS profile's heartbeat. Without one
  // (no blocking chosen) there's nothing to poll, so the manual check is kept.
  const detectId = detectableProfileId(answers);

  return <Activation token={token} guides={guides} nextDnsId={detectId} />;
}
