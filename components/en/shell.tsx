import Link from "next/link";
import { Apple, Download } from "lucide-react";
import { AppDownloadLink, OtherPlatformLink } from "@/components/app-download-link";
import { HeaderShell } from "@/components/header-shell";
import { buttonClasses } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

/** Header, footer and reading direction for the English pages. The site around them is Arabic. */
export function EnglishShell({ arabic = "/", children }: { arabic?: string; children: React.ReactNode }) {
  return (
    <div lang="en" dir="ltr" className="font-latin">
      <HeaderShell>
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/en" className="inline-flex min-h-11 items-center gap-2.5 text-2xl font-bold text-white">
            <LogoMark />
            Weekaya
          </Link>
          <Link href={arabic} hrefLang="ar" lang="ar" className="inline-flex min-h-11 items-center rounded-xl px-4 font-sans font-bold text-white/85 transition-colors hover:text-mint-200">
            العربية
          </Link>
        </div>
      </HeaderShell>
      {children}
      <footer className="bg-brand-900 text-brand-100">
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6">
          <p className="max-w-xl leading-8">Weekaya (وقاية) is a free Arabic app that blocks porn and other harmful sites, for you and your children.</p>
          <nav aria-label="Footer" className="mt-4 flex flex-wrap gap-x-6">
            {[
              ["/en", "About Weekaya"],
              ["/en/how-to-quit-porn-muslim", "How to quit porn"],
              ["/en/best-porn-blockers-for-muslims", "Compare blockers"],
              ["/help", "Contact (Arabic)"],
              ["/privacy", "Privacy (Arabic)"],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-mint-200">
                {label}
              </Link>
            ))}
          </nav>
          <p className="mt-6 border-t border-white/10 pt-6 text-sm text-brand-200">© 2026 Weekaya</p>
        </div>
      </footer>
    </div>
  );
}

/** components/landing/get-app.tsx, in English. */
export function GetAppEnglish({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-x-6 gap-y-4 sm:flex-row sm:items-center", className)}>
      <AppDownloadLink
        className={buttonClasses({ variant: "mint", size: "lg" })}
        iosChildren={
          <>
            <Apple className="size-5" />
            Set up on iPhone
          </>
        }
      >
        <Download className="size-5" />
        Download free for Android
      </AppDownloadLink>
      <OtherPlatformLink
        className="inline-flex min-h-11 items-center justify-center rounded-xl px-2 font-bold text-white/85 underline decoration-white/40 decoration-1 underline-offset-8 transition-colors hover:text-mint-200"
        iosLabel="For iPhone and iPad"
        androidLabel="For Android"
      />
    </div>
  );
}

/** Questions and answers, open without scripts. */
export function EnglishFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-ink-200">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-16 cursor-pointer items-center py-4 text-lg font-bold leading-8 text-brand-800 transition-colors hover:text-teal-700">{item.q}</summary>
          <p className="max-w-2xl pb-7 leading-8 text-ink-700">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
