import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { Questionnaire } from "@/components/questionnaire/questionnaire";

export const metadata: Metadata = {
  alternates: { canonical: "/start" },
  title: "لنتعرف على وضعك",
  description:
    "أجب عن أسئلة بسيطة سريعة لنجهّز لك أفضل حماية لعائلتك من المحتوى الضار.",
};

export default async function StartPage() {
  return <Questionnaire signedIn={Boolean(await getCurrentUser())} />;
}
