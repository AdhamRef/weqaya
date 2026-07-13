import type { Metadata } from "next";
import { decodeAnswers } from "@/lib/answers";
import { recommend } from "@/lib/recommend";
import { getCurrentUser } from "@/lib/auth";
import { GuidedForm } from "@/components/help/guided-form";

export const metadata: Metadata = {
  alternates: { canonical: "/help" },
  title: "التفعيل الموجّه — اطلب المساعدة",
  description: "اترك بياناتك وسيتولّى فريقنا إتمام إعداد الحماية نيابةً عنك.",
};

export default async function HelpPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const token = typeof sp.a === "string" ? sp.a : undefined;
  const answers = decodeAnswers(token);

  // Prefill context from the assessment when we have it (optional).
  const recommendedId = answers ? recommend(answers).top.provider.id : undefined;
  const devices = answers?.devices ?? [];

  // Signed-in visitors don't re-enter their name/phone — we read it from session.
  const current = await getCurrentUser();
  const user = current ? { name: current.name, phone: current.phone } : null;

  return (
    <GuidedForm recommendedId={recommendedId} devices={devices} user={user} />
  );
}
