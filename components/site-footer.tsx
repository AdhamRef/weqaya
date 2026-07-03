import { LogoMark } from "@/components/ui/logo";
import { Heart } from "lucide-react";

const COLUMNS = [
  {
    title: "المنتج",
    links: [
      { href: "/start", label: "ابدأ الحماية" },
      { href: "/#how", label: "كيف تعمل" },
      { href: "/#protect", label: "ما نحجبه" },
      { href: "/#faq", label: "الأسئلة الشائعة" },
    ],
  },
  {
    title: "الدعم",
    links: [
      { href: "/start", label: "طلب مساعدة" },
      { href: "/#trust", label: "لماذا تثق بنا" },
    ],
  },
];

export function SiteFooter() {
  const year = 1447; // Placeholder; wire to real date source when needed.
  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-8" />
              <span className="text-xl font-extrabold text-brand-700">وقاية</span>
            </div>
            <p className="mt-4 text-sm leading-7 text-ink-500">
              نحمي عائلتك من المحتوى الضار على الإنترنت بأبسط طريقة ممكنة — نفهم
              وضعك، نوصي بالحل الأمثل، ونرشدك خطوة بخطوة حتى تصبح محميًا.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-extrabold text-brand-700">{col.title}</h3>
              <ul className="mt-4 space-y-3">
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

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-ink-400 sm:flex-row">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>© {year} وقاية. جميع الحقوق محفوظة.</p>
            <a href="/privacy" className="transition-colors hover:text-brand-600">
              سياسة الخصوصية
            </a>
            <a href="/terms" className="transition-colors hover:text-brand-600">
              شروط الاستخدام
            </a>
          </div>
          <p className="inline-flex items-center gap-1.5">
            صُنع بعناية لحماية العائلات
            <Heart className="size-4 fill-mint-300 text-mint-300" />
          </p>
        </div>
      </div>
    </footer>
  );
}
