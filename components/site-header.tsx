import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { MobileMenu } from "@/components/mobile-menu";
import { SiteUserMenu } from "@/components/site-user-menu";
import { getCurrentUser } from "@/lib/auth";
import { Download, ShieldPlus } from "lucide-react";
import { SITE } from "@/lib/seo";

const NAV = [
  { href: "/#protect", label: "ما يمكنك حجبه" },
  { href: "/blog", label: "المدوّنة" },
  { href: "/about", label: "من نحن" },
  { href: "/#faq", label: "الأسئلة الشائعة" },
];

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-50 border-b border-white/40 glass backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <MobileMenu nav={NAV} user={user ? { name: user.name } : null} />
          <Logo />
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700 lg:px-4"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <SiteUserMenu name={user.name} />
          ) : (
            <a
              href="/login"
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700 md:inline-flex"
            >
              تسجيل دخول
            </a>
          )}
          {user ? (
            <ButtonLink href="/start" size="sm" className="shadow-none">
              <ShieldPlus className="size-4" />
              <span className="hidden xs:inline">حماية جديدة</span>
              <span className="xs:hidden">حماية</span>
            </ButtonLink>
          ) : (
            <ButtonLink
              href={SITE.appDownloadUrl}
              download={SITE.appFileName}
              prefetch={false}
              size="sm"
              className="shadow-none cursor-pointer group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-[linear-gradient(120deg,var(--color-brand-500),var(--color-teal-400)_55%,var(--color-mint-400))] bg-size-[200%_auto] px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_18px_42px_-10px_rgba(76,160,168,0.95)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none sm:px-7 sm:py-3 sm:text-[15px]"
            >
              {/* Shine sweep on hover */}
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
              <Download className="size-4 shrink-0" />
              <span className="hidden xs:inline">حمّل التطبيق مجانًا</span>
              <span className="xs:hidden">حمّل مجانًا</span>
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
