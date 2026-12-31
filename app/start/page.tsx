import { getCurrentUser } from "@/lib/auth";
import { Questionnaire } from "@/components/questionnaire/questionnaire";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  path: "/start",
  title: "جهّز حمايتك من المواقع الإباحية",
  description: "أجب عن أسئلة بسيطة وسريعة، ونجهّز لك أو لأولادك الحماية المناسبة من الإباحية والمحتوى الضار، مجانًا.",
});

export default async function StartPage() {
  return <Questionnaire signedIn={Boolean(await getCurrentUser())} />;
}
