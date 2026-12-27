import type { Metadata } from "next";
import { renderSVG } from "uqr";
import { DbNotice } from "@/components/admin/db-notice";
import { MarketingView } from "@/components/admin/marketing/marketing-view";
import { PageHeader } from "@/components/app-ui/kit";
import { readMarketing } from "@/lib/admin-marketing";
import { getDb } from "@/lib/prisma";
import { nowMs } from "@/lib/protection-status";
import { SITE } from "@/lib/seo";

export const metadata: Metadata = { title: "التسويق" };

export default async function MarketingPage() {
  const db = getDb();
  if (!db) return <DbNotice />;
  const data = await readMarketing(db, nowMs());
  const links = data.links.map((l) => {
    const url = `${SITE.url}/r/${l.code}`;
    return { ...l, url, qr: renderSVG(url, { border: 2, ecc: "M" }) };
  });
  return (
    <>
      <PageHeader title="التسويق" desc="رابط لكل مؤثر أو منشور أو إعلان، وترى من أين يأتي من يشغّلون الحماية فعلًا. أعداد فقط، بلا أسماء." />
      <MarketingView links={links} rest={data.rest} heard={data.heard} />
    </>
  );
}
