import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { MobileMenu } from "@/components/mobile-menu";
import { SiteUserMenu } from "@/components/site-user-menu";
import { getCurrentUser } from "@/lib/auth";
import { ShieldCheck, ShieldPlus } from "lucide-react";

const NAV = [
  { href: "/#how", label: "كيف تعمل" },
  { href: "/#protect", label: "ما يمكنك حجبه" },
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
              دخول
            </a>
          )}
          {user ? (
            <ButtonLink href="/start" size="sm" className="shadow-none">
              <ShieldPlus className="size-4" />
              حماية جديدة
            </ButtonLink>
          ) : (
            <ButtonLink href="/start" size="sm" className="shadow-none">
              <ShieldCheck className="size-4" />
              احمِ إنترنتك
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
