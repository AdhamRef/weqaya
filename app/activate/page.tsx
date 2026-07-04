import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { recommend, bestProviderExcluding } from "@/lib/recommend";
import { orderedGuides } from "@/lib/guides";
import { needsNextDns, deriveNextDnsEndpoints } from "@/lib/nextdns";
import {
  Activation,
  type ActivationReference,
} from "@/components/activate/activation";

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

  // Split setup: when a personal NextDNS profile was provisioned, the person's
  // individual devices run it; the router (whole-home, high volume) runs the
  // best unlimited public resolver instead, so it never hits NextDNS's limits.
  const useNextDns = needsNextDns(answers.block) && !!answers.nextDnsId;
  const nextDnsDevices = useNextDns
    ? answers.devices.filter((d) => d !== "router")
    : [];
  const endpoints =
    useNextDns && answers.nextDnsId
      ? deriveNextDnsEndpoints(answers.nextDnsId)
      : null;

  // The resolver for the router (or the whole setup, when NextDNS isn't used).
  const fallbackProvider = useNextDns
    ? bestProviderExcluding(answers, "nextdns").provider
    : recommend(answers).top.provider;

  const guides = orderedGuides(answers.devices, answers.deviceLanguages, {
    windowsVersion: answers.windowsVersion,
    nextDnsDevices,
  }).map((g) => {
    const values: Record<string, string> =
      g.nextDns && endpoints
        ? {
            id: endpoints.id,
            dot: endpoints.dot,
            doh: endpoints.doh,
            appUrl: endpoints.appUrl,
            // Manual-DNS (no-app) devices like Windows enter these directly. The
            // IPv6 pair carries the profile; the IPv4 pair fills the same fields
            // as any other provider's guide.
            primary: endpoints.ipv4[0],
            secondary: endpoints.ipv4[1],
            primary6: endpoints.ipv6[0],
            secondary6: endpoints.ipv6[1],
          }
        : {
            primary: fallbackProvider.ipv4[0],
            secondary: fallbackProvider.ipv4[1],
            doh: fallbackProvider.doh ?? fallbackProvider.ipv4[0],
          };
    return { ...g, values };
  });

  const hasRouter = answers.devices.includes("router");

  const reference: ActivationReference = {
    nextDns: endpoints
      ? { id: endpoints.id, doh: endpoints.doh, dot: endpoints.dot }
      : null,
    // Show the fallback provider's numbers when the router (or a plain setup)
    // needs them; hide them when every device is on the personal profile.
    provider:
      !useNextDns || hasRouter
        ? {
            name: fallbackProvider.name,
            ipv4: fallbackProvider.ipv4,
            doh: fallbackProvider.doh,
          }
        : null,
    providerIsRouter: useNextDns && hasRouter,
  };

  return <Activation token={token} guides={guides} reference={reference} />;
}
