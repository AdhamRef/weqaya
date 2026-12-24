import type { Metadata } from "next";
import { Inbox, ShieldCheck } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { ReviewCard } from "@/components/admin/review-card";
import { protectionsAtStake } from "@/components/admin/review-protections";
import { Empty, PageHeader, Panel, TabLinks } from "@/components/app-ui/kit";
import { countWaiting, listReviews } from "@/lib/admin-reviews";
import { getDb } from "@/lib/prisma";
import { toReviewRows } from "@/lib/review-rows";

export const metadata: Metadata = { title: "طلبات الإيقاف والحذف" };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const db = getDb();
  if (!db) return <DbNotice />;
  const closed = (await searchParams).tab === "closed";
  // Not swallowed: an empty list must mean nobody is waiting, not that we can't tell.
  // In this order: listing turns old deletion requests into new ones.
  const reviews = await listReviews(db, { status: closed ? "closed" : "pending" });
  const [waiting, atStake] = await Promise.all([countWaiting(db), protectionsAtStake(db, reviews)]);
  const rows = toReviewRows(reviews);

  return (
    <>
      <PageHeader
        title="طلبات الإيقاف والحذف"
        desc="إيقاف الحماية لا يحدث إلا بعد قرارك. أما حذف الحساب فحق لصاحبه، ويتم وحده بعد ٣ أيام."
      />
      <TabLinks
        label="حالة الطلبات"
        items={[
          { href: "/admin/reviews", label: "تنتظر ردك", count: waiting, active: !closed },
          { href: "/admin/reviews?tab=closed", label: "السابقة", active: closed },
        ]}
      />
      <div className="mt-5 space-y-5">
        {rows.length > 0 ? (
          rows.map((r) => <ReviewCard key={r.id} review={r} protections={atStake && (atStake.get(r.user?.id ?? "") ?? [])} />)
        ) : (
          <Panel flush>
            {closed ? (
              <Empty icon={Inbox} title="لا توجد طلبات سابقة">
                كل طلب انتهى أو ألغاه صاحبه ينتقل إلى هنا.
              </Empty>
            ) : (
              <Empty icon={ShieldCheck} title="لا أحد ينتظر ردك الآن">
                عندما يطلب أحد إيقاف الحماية أو حذف حسابه، يظهر طلبه هنا ومعه السبب.
              </Empty>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
