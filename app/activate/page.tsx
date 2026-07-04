import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { orderedGuides } from "@/lib/guides";
import { needsNextDns, deriveNextDnsEndpoints } from "@/lib/nextdns";
import { PROVIDERS } from "@/lib/providers";
import { Activation } from "@/components/activate/activation";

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

  // NextDNS is the single engine. Individual devices bind to the personal
  // profile; the router (and any device before a profile exists) uses NextDNS's
  // plain IPv4 addresses.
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

  return <Activation token={token} guides={guides} />;
}
