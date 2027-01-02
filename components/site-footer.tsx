import Link from "next/link";
import { LogoMark } from "@/components/ui/logo";
import { SITE } from "@/lib/seo";

const COLUMNS = [
  {
    title: "ابدأ",
    links: [
      { href: SITE.appDownloadUrl, label: "حمّل التطبيق لأندرويد" },
      { href: "/ios", label: "وقاية للآيفون" },
      { href: "/start", label: "التفعيل من الموقع" },
      { href: "/#protect", label: "ما الذي يحجبه" },
    ],
  },
  {
    title: "معك",
    links: [
      { href: "/help", label: "تواصل معنا" },
      { href: "/volunteer", label: "تطوّع معنا" },
      { href: "/blog", label: "المدوّنة" },
      { href: "/blog/how-to-quit-porn", label: "كيف أترك الإباحية؟" },
      { href: "/about", label: "من نحن" },
    ],
  },
  {
    title: "الأمانة",
    links: [
      { href: "/#trust", label: "ما يظهر وما لا يظهر" },
      { href: "/privacy", label: "سياسة الخصوصية" },
      { href: "/terms", label: "شروط الاستخدام" },
      { href: "/account/delete", label: "حذف الحساب" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-brand-900 text-brand-100">
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-14 sm:px-6 sm:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="col-span-2 max-w-sm sm:col-span-3 lg:col-span-1">
            <div className="flex items-center gap-3">
              <LogoMark className="h-11" />
              <span className="text-3xl font-extrabold text-white">وقاية</span>
            </div>
            <p className="mt-4 text-pretty leading-8">يحجب الإباحية والمحتوى الضار على أجهزة بيتك. لأولادك ولك، ومجانًا.</p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="font-extrabold text-white">{col.title}</h3>
              <ul className="mt-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="inline-flex min-h-11 items-center text-[0.9375rem] transition-colors hover:text-mint-200">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-10 border-t border-white/10 pt-6 text-sm text-brand-200">
          © ٢٠٢٦ وقاية (Weekaya). جميع الحقوق محفوظة.
          <Link href="/en/how-to-quit-porn-muslim" hrefLang="en" lang="en" className="ms-4 inline-flex min-h-11 items-center underline underline-offset-4 hover:text-mint-200">
            English
          </Link>
        </p>
      </div>
    </footer>
  );
}
