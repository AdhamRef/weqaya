import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { FinalizeRedirect } from "@/components/auth/finalize-redirect";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: { index: false, follow: false },
};

/** Only same-site paths, so `?next=` can't send anyone to another site. */
function safeNext(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return undefined;
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const next = safeNext(sp.next);
  const user = await getCurrentUser();

  if (user) {
    if (token) return <FinalizeRedirect token={token} />;
    redirect(next ?? "/dashboard");
  }

  return <AuthForm mode="login" answersToken={token} next={next} />;
}
