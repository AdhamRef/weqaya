import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { DbNotice } from "@/components/admin/db-notice";
import { ReviewCard } from "@/components/admin/review-card";
import { countWaiting, listReviews } from "@/lib/admin-reviews";
import { getDb } from "@/lib/prisma";
import { toReviewRows } from "@/lib/review-rows";
import { cn } from "@/lib/utils";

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
  const rows = toReviewRows(await listReviews(db, { status: closed ? "closed" : "pending" }));
  const waiting = await countWaiting(db);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">طلبات الإيقاف والحذف</h1>
        <p className="mt-1 text-ink-600">
          من يريد إيقاف الحماية أو حذف حسابه يكتب السبب هنا، ولا يحدث شيء إلا بعد قرارك.
        </p>
      </div>

      <nav className="flex gap-2" aria-label="حالة الطلبات">
        <Tab href="/admin/reviews" active={!closed}>
          تنتظر ردك ({waiting.toLocaleString("ar-EG")})
        </Tab>
        <Tab href="/admin/reviews?tab=closed" active={closed}>
          السابقة
        </Tab>
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-12 text-center shadow-soft">
          <ShieldCheck className="mx-auto size-10 text-mint-500" />
          <p className="mt-3 font-bold text-ink-600">{closed ? "لا توجد طلبات سابقة." : "لا أحد ينتظر ردك الآن."}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold transition-colors",
        active ? "bg-brand-500 text-white" : "border-2 border-border bg-white text-ink-600 hover:border-brand-200",
      )}
    >
      {children}
    </Link>
  );
}
