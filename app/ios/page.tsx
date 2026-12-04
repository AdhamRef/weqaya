import type { Metadata } from "next";
import Link from "next/link";
import { Apple, Download, LogIn, ShieldPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { getProvider } from "@/lib/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  alternates: { canonical: "/ios" },
  title: "وقاية للآيفون والآيباد",
  description: "ثبّت حماية وقاية على الآيفون والآيباد في دقيقة — تعمل على الواي‑فاي وبيانات الجوّال.",
};

const STEPS = [
  "اضغط «تثبيت على الآيفون» ثم «سماح».",
  "افتح الإعدادات، واضغط «تم تنزيل ملف التعريف» بالأعلى.",
  "اضغط «تثبيت» وأدخل رمز الهاتف.",
  "من الإعدادات ← عام ← VPN وإدارة الجهاز ← DNS، تأكّد أن «Weekaya» هو المُختار. انتهى!",
];

async function profilesFor(userId: string) {
  const db = getDb();
  if (!db) return [];
  const rows = await db.assessment.findMany({
    where: { userId, nextDnsId: { not: null } },
    select: { nextDnsId: true, profileName: true, beneficiaryName: true, recommendedId: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({
    id: r.nextDnsId as string,
    name: r.beneficiaryName || r.profileName || getProvider(r.recommendedId)?.name || "الحماية",
  }));
}

export default async function IosPage() {
  const user = await getCurrentUser();
  const profiles = user ? await profilesFor(user.id) : [];

  return (
    <>
      <SiteHeader />
      <main className="relative overflow-hidden bg-aurora">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
        <div className="relative mx-auto max-w-xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="text-center">
            <span className="inline-flex size-16 items-center justify-center rounded-3xl bg-brand-500 text-white shadow-card">
              <Apple className="size-8" />
            </span>
            <h1 className="mt-5 text-3xl font-extrabold text-brand-800 sm:text-4xl">وقاية للآيفون</h1>
            <p className="mt-3 text-ink-500">
              حماية لكل الجهاز — على الواي‑فاي وبيانات الجوّال.
            </p>
          </div>

          <div className="mt-8 rounded-3xl border border-border bg-white/80 p-5 shadow-soft sm:p-7">
            {!user ? (
              <div className="space-y-3">
                <p className="text-center font-bold text-brand-800">سجّل الدخول لتثبيت حمايتك</p>
                <Link href="/login?next=/ios" className={buttonClasses({ size: "lg", className: "w-full" })}>
                  <LogIn className="size-5" />
                  تسجيل الدخول
                </Link>
                <Link href="/start" className={buttonClasses({ variant: "outline", size: "lg", className: "w-full" })}>
                  <ShieldPlus className="size-5" />
                  ليس لديك حساب؟ أنشئ حمايتك
                </Link>
              </div>
            ) : profiles.length === 0 ? (
              <div className="space-y-3 text-center">
                <p className="font-bold text-brand-800">لا توجد حماية بعد</p>
                <Link href="/start" className={buttonClasses({ size: "lg", className: "w-full" })}>
                  <ShieldPlus className="size-5" />
                  أنشئ حمايتك
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {profiles.map((p) => (
                  // A plain anchor: Safari must fetch the file itself to offer the install.
                  <a
                    key={p.id}
                    href={`/api/ios-profile/${p.id}`}
                    className={buttonClasses({ size: "lg", className: "w-full" })}
                  >
                    <Download className="size-5" />
                    تثبيت على الآيفون{profiles.length > 1 ? ` — ${p.name}` : ""}
                  </a>
                ))}
              </div>
            )}

            <ol className="mt-6 space-y-3">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mint-300 text-sm font-extrabold text-brand-800">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-ink-600">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-center text-sm text-ink-400">افتح هذه الصفحة من Safari.</p>          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
