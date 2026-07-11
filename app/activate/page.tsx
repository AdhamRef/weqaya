import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { orderedGuides } from "@/lib/guides";
import { needsNextDns, deriveNextDnsEndpoints } from "@/lib/nextdns";
import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { CLOUDFLARE_FAMILY_DNS } from "@/lib/routers";
import { PROVIDERS } from "@/lib/providers";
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

  // NextDNS is the per-device engine: personal devices bind to the profile via
  // their DNS addresses (the dedicated IPv6 pair / DoT hostname carries the معرف).
  // The router is excluded — it can't bind the profile without IPv6 (rare on
  // Egyptian home networks), so it uses the IPv4-only family resolver instead.
  const useNextDns = needsNextDns(answers.block) && !!answers.nextDnsId;
  const nextDnsDevices = useNextDns
    ? answers.devices.filter((d) => d !== "router")
    : [];
  const endpoints =
    useNextDns && answers.nextDnsId
      ? deriveNextDnsEndpoints(answers.nextDnsId)
      : null;
  const nextdns = PROVIDERS[0];

  const guides = orderedGuides(answers.devices, answers.deviceLanguages, {
    windowsVersion: answers.windowsVersion,
    routerType: answers.routerType,
    nextDnsDevices,
  }).map((g) => {
    const values: Record<string, string> =
      // The router always points at the family resolver (IPv4-only), whole-home
      // extra layer — independent of the personal NextDNS profile.
      g.device === "router"
        ? {
            primary: CLOUDFLARE_FAMILY_DNS.primary,
            secondary: CLOUDFLARE_FAMILY_DNS.secondary,
          }
        : g.nextDns && endpoints
        ? {
            id: endpoints.id,
            dot: endpoints.dot,
            doh: endpoints.doh,
            appUrl: endpoints.appUrl,
            // Manual-DNS (no-app) devices like Windows enter these directly. The
            // IPv6 pair carries the profile; the IPv4 pair fills the same fields.
            primary: endpoints.ipv4[0],
            secondary: endpoints.ipv4[1],
            primary6: endpoints.ipv6[0],
            secondary6: endpoints.ipv6[1],
          }
        : {
            primary: nextdns.ipv4[0],
            secondary: nextdns.ipv4[1],
            doh: nextdns.doh ?? nextdns.ipv4[0],
          };
    return { ...g, values };
  });

  // Auto-detection is possible only when a non-router device binds to the personal
  // NextDNS profile — that's the profile whose heartbeat we can poll. A router-only
  // setup has no such profile, so it keeps the manual "did a site get blocked?" check.
  const detectId =
    useNextDns && nextDnsDevices.length > 0 ? answers.nextDnsId ?? null : null;

  return <Activation token={token} guides={guides} nextDnsId={detectId} />;
}
