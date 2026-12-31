import { decodeAnswers } from "@/lib/answers";
import { recommend } from "@/lib/recommend";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";
import { cairoDate } from "@/components/dashboard/safety";
import { LastRequest, type RequestState } from "@/components/help/last-request";
import { PageFrame } from "@/components/dashboard/frames";
import { GuidedForm } from "@/components/help/guided-form";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  path: "/help",
  title: "اطلب المساعدة في تركيب وقاية",
  description: "اترك رقمك ويتواصل معك فريق وقاية ليكمل معك تركيب الحماية من المواقع الإباحية. إنسان يرد عليك، ومجانًا.",
});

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

  const previous: RequestState = current ? await latestRequest(current.phone.trim()) : null;

  return (
    <PageFrame user={current}>
      <GuidedForm recommendedId={recommendedId} devices={devices} user={user} previous={previous && <LastRequest state={previous} />} />
    </PageFrame>
  );
}

/** Their last request, so they don't send it twice. */
async function latestRequest(phone: string): Promise<RequestState> {
  const db = getDb();
  if (!db) return "failed";
  try {
    const row = await db.guidedRequest.findFirst({
      where: { phone },
      orderBy: { createdAt: "desc" },
      select: { status: true, createdAt: true },
    });
    if (!row) return null;
    const thisYear = nowMs() - row.createdAt.getTime() < 300 * 24 * 3_600_000;
    return { status: row.status, date: cairoDate(row.createdAt, !thisYear) };
  } catch {
    return "failed";
  }
}
