import type { Metadata } from "next";
import Link from "next/link";
import {
  Users,
  ClipboardCheck,
  ShieldCheck,
  Headset,
  Database,
  HeartHandshake,
  ChevronLeft,
  Hourglass,
} from "lucide-react";
import { countWaiting } from "@/lib/admin-reviews";
import { getDb } from "@/lib/prisma";
import { BLOCK_LABELS, type BlockCategory } from "@/lib/types";

export const metadata: Metadata = { title: "لوحة الإدارة" };

const STATUS_LABELS: Record<string, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  scheduled: "مجدول",
  done: "منجز",
};

export default async function AdminOverviewPage() {
  const db = getDb();
  if (!db) return <DbNotice />;

  const [
    users,
    assessments,
    activated,
    newRequests,
    beneficiaries,
    reviews,
    recentReqs,
    recentRows,
  ] = await Promise.all([
    db.user.count().catch(() => 0),
    db.assessment.count().catch(() => 0),
    db.assessment.count({ where: { activated: true } }).catch(() => 0),
    db.guidedRequest.count({ where: { status: "new" } }).catch(() => 0),
    db.beneficiary.count().catch(() => 0),
    countWaiting(db).catch(() => 0),
    db.guidedRequest
      .findMany({ orderBy: { createdAt: "desc" }, take: 6 })
      .catch(() => []),
    db.assessment
      .findMany({ orderBy: { createdAt: "desc" }, take: 500 })
      .catch(() => []),
  ]);

  // Block-category demand across recent assessments (what people ask to block).
  const blockDemand = new Map<string, number>();
  for (const r of recentRows) {
    for (const b of r.block) blockDemand.set(b, (blockDemand.get(b) ?? 0) + 1);
  }
  const topBlocks = [...blockDemand.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const activationRate =
    assessments > 0 ? Math.round((activated / assessments) * 100) : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
          لوحة الإدارة
        </h1>
        <p className="mt-1 text-ink-500">القلب التشغيلي لمنصة وقاية.</p>
      </div>

      {/* Someone is waiting for a decision: before any number. */}
      {reviews > 0 && (
        <Link
          href="/admin/reviews"
          className="group flex items-center gap-4 rounded-3xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:bg-amber-100"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-brand-900">
            <Hourglass className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold text-brand-800">
              طلبات إيقاف أو حذف تنتظر ردك: {reviews.toLocaleString("ar-EG")}
            </span>
            <span className="block text-sm leading-6 text-ink-700">
              لا يستطيع أصحابها إيقاف الحماية قبل ردك.
            </span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-amber-700 transition-transform group-hover:-translate-x-1" />
        </Link>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat icon={ClipboardCheck} label="التقييمات" value={assessments} tone="brand" />
        <Stat
          icon={ShieldCheck}
          label="تفعيلات مكتملة"
          value={activated}
          hint={`${activationRate}% معدل التفعيل`}
          tone="mint"
        />
        <Stat icon={Headset} label="طلبات مساعدة جديدة" value={newRequests} tone="teal" />
        <Stat icon={Users} label="المستخدمون" value={users} tone="brand" />
        <Stat
          icon={HeartHandshake}
          label="المستفيدون"
          value={beneficiaries}
          tone="teal"
        />
      </div>

      {/* Management shortcuts */}
      <div className="grid gap-4 sm:grid-cols-2">
        <ManageCard
          href="/admin/users"
          icon={Users}
          title="إدارة المستخدمين"
          desc="استعرض كل المستخدمين وملفات الحماية التي يملكونها، وتحكّم بالصلاحيات."
          tone="brand"
        />
        <ManageCard
          href="/admin/profiles"
          icon={ShieldCheck}
          title="إدارة ملفات الحماية"
          desc="كل ملفات NextDNS: التحليلات، الإعدادات، والحذف الفردي أو الجماعي."
          tone="mint"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent guided requests */}
        <div className="rounded-3xl border border-border bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-brand-800">أحدث طلبات المساعدة</h2>
            <Link
              href="/admin/requests"
              className="text-sm font-bold text-brand-600 hover:text-brand-700"
            >
              عرض الكل
            </Link>
          </div>
          {recentReqs.length === 0 ? (
            <Empty text="لا توجد طلبات بعد." />
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {recentReqs.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <div className="font-bold text-brand-800">{r.name}</div>
                    <div className="font-latin text-sm text-ink-400" dir="ltr">
                      {r.phone}
                    </div>
                  </div>
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
                    {STATUS_LABELS[r.status] ?? r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Block-category demand */}
        <div className="rounded-3xl border border-border bg-white p-6 shadow-soft">
          <h2 className="text-lg font-extrabold text-brand-800">
            أكثر الفئات طلبًا للحجب
          </h2>
          {topBlocks.length === 0 ? (
            <Empty text="لا توجد بيانات بعد." />
          ) : (
            <ul className="mt-4 space-y-3">
              {topBlocks.map(([id, count]) => {
                const pct = Math.round((count / recentRows.length) * 100);
                return (
                  <li key={id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-brand-800">
                        {BLOCK_LABELS[id as BlockCategory] ?? id}
                      </span>
                      <span className="font-latin text-ink-400">{count}</span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-ink-100">
                      <div
                        className="h-full rounded-full bg-linear-to-l from-mint-300 to-teal-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  hint?: string;
  tone: "brand" | "mint" | "teal";
}) {
  const toneClass =
    tone === "mint"
      ? "bg-mint-100 text-mint-700"
      : tone === "teal"
        ? "bg-teal-100 text-teal-700"
        : "bg-brand-50 text-brand-600";
  return (
    <div className="rounded-3xl border border-border bg-white p-5 shadow-soft">
      <span className={"flex size-11 items-center justify-center rounded-2xl " + toneClass}>
        <Icon className="size-6" />
      </span>
      <div className="mt-4 font-latin text-3xl font-extrabold text-brand-800">
        {value}
      </div>
      <div className="text-sm font-bold text-ink-500">{label}</div>
      {hint && <div className="mt-0.5 text-xs text-ink-400">{hint}</div>}
    </div>
  );
}

function ManageCard({
  href,
  icon: Icon,
  title,
  desc,
  tone,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  tone: "brand" | "mint";
}) {
  const toneClass =
    tone === "mint" ? "from-mint-500 to-teal-500" : "from-brand-500 to-teal-400";
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-3xl border border-border bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
    >
      <span
        className={
          "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-white shadow-soft " +
          toneClass
        }
      >
        <Icon className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-extrabold text-brand-800">{title}</p>
        <p className="mt-0.5 text-sm leading-6 text-ink-500">{desc}</p>
      </div>
      <ChevronLeft className="size-5 shrink-0 text-ink-300 transition-transform group-hover:-translate-x-1 group-hover:text-brand-400" />
    </Link>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mt-6 text-center text-sm text-ink-400">{text}</p>;
}

function DbNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500 text-white">
        <Database className="size-7" />
      </div>
      <h1 className="mt-5 text-xl font-extrabold text-brand-800">
        قاعدة البيانات غير مهيّأة
      </h1>
      <p className="mt-2 text-sm leading-6 text-ink-600">
        لعرض بيانات الإدارة، اضبط متغيّر <code className="font-latin">DATABASE_URL</code>{" "}
        على عنوان MongoDB. عندها ستظهر التقييمات وطلبات المساعدة والمستخدمون هنا.
      </p>
    </div>
  );
}
