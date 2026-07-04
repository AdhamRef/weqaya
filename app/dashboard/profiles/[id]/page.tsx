import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ShieldCheck, ShieldAlert, Info } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getNextDnsSettings } from "./actions";
import { ProfileSettings } from "@/components/dashboard/profile-settings";

export const metadata: Metadata = { title: "إعدادات الحماية" };

export default async function ProfileSettingsPage({
  params,
}: {
  // `id` is the NextDNS profile id.
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const res = await getNextDnsSettings(id);
  const name = res.name || "ملف الحماية";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-500 transition-colors hover:text-brand-600"
      >
        <ArrowRight className="size-4" />
        العودة إلى حسابي
      </Link>

      <div className="mt-4 mb-6 flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-glow">
          <ShieldCheck className="size-7" />
        </span>
        {/* <div>
          <h1 className="text-2xl font-extrabold text-brand-800">{name}</h1>
          <p className="text-sm text-ink-500">
            تحكّم بما يُسمح به وما يُحجب على أجهزتك — يُطبَّق فورًا.
          </p>
        </div> */}
      </div>

      {res.ok && res.settings ? (
        <>
          <ProfileSettings nextDnsId={id} initial={res.settings} />

          <div className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-surface-muted px-4 py-3 text-xs text-ink-400">
            <Info className="size-4 shrink-0" />
            <span>
              رقم ملفك:{" "}
              <code className="font-latin font-semibold text-ink-500">{id}</code>{" "}
              — قد تحتاجه عند التواصل مع الدعم الفني.
            </span>
          </div>
        </>
      ) : (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-6">
          <ShieldAlert className="mt-0.5 size-6 shrink-0 text-amber-500" />
          <div>
            <h2 className="font-extrabold text-amber-900">
              {res.reason === "not-configured"
                ? "خدمة NextDNS غير مهيّأة"
                : "تعذّر تحميل هذا الملف"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-800">
              {res.reason === "not-configured"
                ? "لم يُضبط مفتاح NEXTDNS_API_KEY في هذا الخادم، لذا لا يمكن قراءة إعدادات الحماية. أضِف المفتاح في متغيّرات البيئة (وأعِد النشر على Vercel، أو أعِد تشغيل الخادم محليًا)."
                : res.reason === "load-failed"
                  ? "لم نتمكّن من قراءة هذا الملف من NextDNS. قد يكون قد حُذف، أو حدث خطأ مؤقّت — حاول مجددًا بعد قليل."
                  : "قد يكون الملف غير موجود، أو لا تملك صلاحية تعديله. تأكّد من الرابط وحاول مجددًا، أو تواصل مع الدعم إن استمرّت المشكلة."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
