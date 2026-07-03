import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { MobileMenu } from "@/components/mobile-menu";
import { getCurrentUser } from "@/lib/auth";
import { ShieldCheck, LayoutGrid } from "lucide-react";

const NAV = [
  { href: "/#how", label: "كيف تعمل" },
  { href: "/#protect", label: "ما نحجبه" },
  { href: "/#trust", label: "لماذا نحن" },
  { href: "/#faq", label: "الأسئلة الشائعة" },
];

export async function SiteHeader() {
  const signedIn = Boolean(await getCurrentUser());

  return (
    <header className="sticky backdrop-blur-sm top-0 z-50 border-b border-white/40 glass">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <MobileMenu nav={NAV} signedIn={signedIn} />
          <Logo />
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {signedIn ? (
            <a
              href="/dashboard"
              className="hidden items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-brand-700 transition-colors hover:bg-brand-50 sm:inline-flex"
            >
              <LayoutGrid className="size-4" />
              لوحتي
            </a>
          ) : (
            <a
              href="/login"
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700 sm:inline-flex"
            >
              دخول
            </a>
          )}
          <ButtonLink href="/start" size="sm" className="shadow-none">
            <ShieldCheck className="size-4" />
            احمِ إنترنتك
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
