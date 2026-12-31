import Link from "next/link";
import { Download, LogIn, ShieldPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { getProvider } from "@/lib/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PageHero } from "@/components/scene/page-hero";
import { buttonClasses } from "@/components/ui/button";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  path: "/ios",
  title: "حجب المواقع الإباحية على الآيفون والآيباد مجانًا",
  description: "ثبّت وقاية على الآيفون والآيباد في دقائق، ويحجب المواقع الإباحية في كل التطبيقات، على الواي فاي وبيانات الموبايل. مجانًا وبلا إعلانات.",
});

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
      <main className="bg-surface-muted pb-16 sm:pb-24">
        <PageHero title="وقاية للآيفون والآيباد" lead="حماية للجهاز كله، على الواي فاي وبيانات الموبايل. تثبّتها مرة واحدة، في دقائق." className="max-w-2xl" />
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="relative -mt-6 rounded-4xl bg-white p-6 shadow-card sm:-mt-10 sm:p-10">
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
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint-200 text-base font-extrabold text-brand-800">
                    {(i + 1).toLocaleString("ar-EG")}
                  </span>
                  <span className="text-[1.0625rem] leading-8 text-ink-700">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-center text-[0.9375rem] font-bold text-ink-600">افتح هذه الصفحة من Safari.</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
