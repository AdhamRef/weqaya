import type { Metadata } from "next";
import { decodeAnswers } from "@/lib/answers";
import { recommend } from "@/lib/recommend";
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

  return <GuidedForm recommendedId={recommendedId} devices={devices} />;
}
