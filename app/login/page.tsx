import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { FinalizeRedirect } from "@/components/auth/finalize-redirect";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const user = await getCurrentUser();

  if (user) {
    if (token) return <FinalizeRedirect token={token} />;
    redirect("/dashboard");
  }

  return <AuthForm mode="login" answersToken={token} />;
}
