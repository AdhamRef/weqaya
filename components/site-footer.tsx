import { LogoMark } from "@/components/ui/logo";
import { Heart } from "lucide-react";
import { SITE } from "@/lib/seo";

const COLUMNS = [
  {
    title: "المنتج",
    links: [
      { href: SITE.appDownloadUrl, label: "حمّل التطبيق لأندرويد" },
      { href: "/ios", label: "وقاية للآيفون" },
      { href: "/start", label: "التفعيل من الموقع" },
      { href: "/#protect", label: "ما يمكنك حجبه" },
      { href: "/#faq", label: "الأسئلة الشائعة" },
    ],
  },
  {
    title: "المنصّة",
    links: [
      { href: "/about", label: "من نحن" },
      { href: "/blog", label: "المدوّنة" },
      { href: "/volunteer", label: "تطوّع معنا" },
      { href: "/start", label: "اطلب المساعدة" },
      { href: "/#trust", label: "لماذا تثق بنا" },
    ],
  },
];

export function SiteFooter() {
  const year = 2026; // Placeholder; wire to real date source when needed.
  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.5fr_1fr_1fr] md:gap-10">
          <div className="col-span-2 max-w-sm md:col-span-1">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-8" />
              <span className="text-xl font-extrabold text-brand-700">وقاية</span>
            </div>
            <p className="mt-3 text-sm leading-7 text-ink-500 sm:mt-4">
              وقاية تعينك على حماية نفسك وأهلك من الإباحية والمحتوى الضار — حصنٌ
              تصنعه بنفسك، تتحكّم به وتعدّله في أي وقت. على كل أجهزتك، ومجانًا
              بالكامل.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-extrabold text-brand-700">{col.title}</h3>
              <ul className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-ink-500 transition-colors hover:text-brand-600"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-ink-400 sm:mt-12 sm:flex-row">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>© {year} وقاية. جميع الحقوق محفوظة.</p>
            <a href="/privacy" className="transition-colors hover:text-brand-600">
              سياسة الخصوصية
            </a>
            <a href="/terms" className="transition-colors hover:text-brand-600">
              شروط الاستخدام
            </a>
            <a href="/account/delete" className="transition-colors hover:text-brand-600">
              حذف الحساب
            </a>
          </div>
          <p className="inline-flex items-center gap-1.5">
            صُنع بعناية لحماية من تحب
            <Heart className="size-4 fill-mint-300 text-mint-300" />
          </p>
        </div>
      </div>
    </footer>
  );
}
