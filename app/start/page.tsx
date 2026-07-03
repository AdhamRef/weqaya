import type { Metadata } from "next";
import { Questionnaire } from "@/components/questionnaire/questionnaire";

export const metadata: Metadata = {
  title: "لنتعرف على وضعك",
  description:
    "أجب عن خمسة أسئلة بسيطة لنوصيك بأفضل حل لحماية عائلتك من المحتوى الضار.",
};

export default function StartPage() {
  return <Questionnaire />;
}
