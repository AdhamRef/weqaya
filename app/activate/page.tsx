import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { needsNextDns } from "@/lib/nextdns";
import { isNextDnsConfigured } from "@/lib/nextdns-api";
import { buildSetupGuides, detectableProfileId } from "@/lib/setup-guides";
import { Activation } from "@/components/activate/activation";
import { LogoMark } from "@/components/ui/logo";
import { getDb } from "@/lib/prisma";
import { personName, protectionOf } from "@/components/dashboard/safety";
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
  const user = await getCurrentUser();
  if (!user) redirect(`/register?a=${token}`);

  // A personal NextDNS profile was required (app/category blocking on a device
  // other than the router) but the API never created one — while NextDNS IS
  // configured. Never drop the person into setup on a resolver that won't
  // enforce their choices: show a clear error with a retry instead. (When no key
  // is configured — dev — we intentionally fall through to the public resolver.)
  const requiresProfile =
    needsNextDns(answers.block) &&
    answers.devices.some((d) => d !== "router");
  if (requiresProfile && !answers.nextDnsId && isNextDnsConfigured()) {
    return (
      <Frame>
        <ProvisionError token={token} />
      </Frame>
    );
  }

  // Every device's guide (not only the ones picked), with the profile's real
  // addresses read from NextDNS — see buildSetupGuides.
  // Whose protection this is comes from the reader's own records, never the link.
  const [guides, own] = await Promise.all([
    buildSetupGuides(answers),
    answers.nextDnsId
      ? getDb()
          ?.assessment.findFirst({
            where: { nextDnsId: answers.nextDnsId, userId: user.id },
            select: { beneficiaryName: true, profileName: true, activated: true },
          })
          .catch(() => null)
      : null,
  ]);

  // Auto-detection polls the personal NextDNS profile's heartbeat. Without one
  // (no blocking chosen) there's nothing to poll, so the manual check is kept.
  const detectId = detectableProfileId(answers);

  return (
    <Frame>
      <Activation
        token={token}
        guides={guides}
        nextDnsId={detectId}
        name={own ? protectionOf(personName(own)) : undefined}
        workedBefore={own?.activated}
        openOn={typeof sp.device === "string" ? sp.device : undefined}
      />
    </Frame>
  );
}

/** One task, so no menu: only the way back. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface-muted [--spacing:4px]">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex h-15 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-700 hover:text-brand-800">
            <ArrowRight className="size-5" />
            حماياتي
          </Link>
          <LogoMark className="h-8" />
        </div>
      </header>
      {children}
    </div>
  );
}
