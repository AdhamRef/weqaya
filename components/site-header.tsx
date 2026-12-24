import { Logo } from "@/components/ui/logo";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { MobileMenu } from "@/components/mobile-menu";
import { SiteUserMenu } from "@/components/site-user-menu";
import { getCurrentUser } from "@/lib/auth";
import { HeaderShell } from "@/components/header-shell";
import { Download, ShieldPlus } from "lucide-react";
import { AppDownloadLink } from "@/components/app-download-link";

const NAV = [
  { href: "/#protect", label: "ما الذي يحجبه" },
  { href: "/blog", label: "المدوّنة" },
  { href: "/about", label: "من نحن" },
  { href: "/#faq", label: "الأسئلة الشائعة" },
];

/**
 * [night]: the page opens with a night sky, so the header starts clear over it.
 * [guest]: show the signed-out header whoever is reading.
 */
export async function SiteHeader({ night = false, guest = false }: { night?: boolean; guest?: boolean }) {
  const user = guest ? null : await getCurrentUser();

  return (
    <HeaderShell night={night}>
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <MobileMenu nav={NAV} user={user ? { name: user.name } : null} />
          <Logo wordmarkClassName="group-data-[night=true]/header:text-white" />
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-xl px-3.5 py-2.5 text-[0.9375rem] font-bold text-ink-700 transition-colors hover:text-teal-700 group-data-[night=true]/header:text-white/85 group-data-[night=true]/header:hover:text-mint-200 lg:px-4"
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
              className="hidden rounded-xl px-4 py-2.5 text-[0.9375rem] font-bold text-ink-700 transition-colors hover:text-teal-700 group-data-[night=true]/header:text-white/85 group-data-[night=true]/header:hover:text-mint-200 md:inline-flex"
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
            <AppDownloadLink
              className={buttonClasses({
                size: "sm",
                className:
                  "shadow-none group-data-[night=true]/header:bg-mint-200 group-data-[night=true]/header:text-brand-900 group-data-[night=true]/header:hover:bg-white",
              })}
            >
              <Download className="size-4 shrink-0" />
              حمّل مجانًا
            </AppDownloadLink>
          )}
        </div>
      </div>
    </HeaderShell>
  );
}
