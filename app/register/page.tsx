import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { listProfileNames, listBeneficiaries } from "@/lib/assessments";
import { beneficiaryKindFor } from "@/lib/beneficiary";
import { needsNextDns } from "@/lib/nextdns";
import type { Audience } from "@/lib/types";
import { AuthForm } from "@/components/auth/auth-form";
import { FinalizeRedirect } from "@/components/auth/finalize-redirect";
import { ProfileNameGate } from "@/components/auth/profile-name-gate";

export const metadata: Metadata = {
  title: "إنشاء حساب",
  robots: { index: false, follow: false },
};

/** A friendly starting name for a new profile, based on who it protects. */
function suggestProfileName(audience: Audience, userName: string): string {
  switch (audience) {
    case "child":
      return "طفلي";
    case "teen":
      return "ابني";
    case "family":
      return "العائلة";
    case "organization":
      return "المؤسسة";
    default:
      return userName;
  }
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const user = await getCurrentUser();

  if (user) {
    if (token) {
      // Already signed in and just took another quiz. If it will create a new
      // NextDNS profile, let them name it (to keep their profiles apart) rather
      // than making a new account; otherwise finalize silently.
      const answers = decodeAnswers(token);
      const willCreateProfile =
        !!answers &&
        needsNextDns(answers.block) &&
        answers.devices.some((d) => d !== "router");

      if (willCreateProfile) {
        const beneficiaryKind = beneficiaryKindFor(answers.audience);
        const [existingNames, existingBeneficiaries] = await Promise.all([
          listProfileNames(user.id),
          beneficiaryKind ? listBeneficiaries(user.id) : Promise.resolve([]),
        ]);
        return (
          <ProfileNameGate
            token={token}
            defaultName={suggestProfileName(answers.audience, user.name)}
            existingNames={existingNames}
            beneficiaryKind={beneficiaryKind}
            existingBeneficiaries={existingBeneficiaries}
          />
        );
      }
      return <FinalizeRedirect token={token} />;
    }
    redirect("/dashboard");
  }

  return <AuthForm mode="register" answersToken={token} />;
}
