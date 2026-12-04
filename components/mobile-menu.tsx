"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X, Download, LogOut, LogIn, ChevronLeft } from "lucide-react";
import { SITE } from "@/lib/seo";
import { logoutUser } from "@/lib/auth-actions";
import { cn } from "@/lib/utils";

export function MobileMenu({
  nav,
  user = null,
}: {
  nav: { href: string; label: string }[];
  user?: { name: string } | null;
}) {
  const [open, setOpen] = useState(false);
  // Only portal after mount (needs `document`); also avoids SSR mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Lock body scroll + close on Escape while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const initial = user?.name.trim().charAt(0) || "و";

  /*
    The overlay + drawer stay mounted so both opening and closing animate
    smoothly. They're rendered through a PORTAL to <body> so the header's
    backdrop-filter (glass) can't become their containing block — otherwise a
    `fixed` drawer gets trapped inside the ~64px navbar instead of the viewport.
    When closed, the layer is pushed off-screen, faded out, and made
    non-interactive (pointer-events-none) so it never blocks the page.
  */
  const drawer = (
    <div
      id="mobile-drawer"
      aria-hidden={!open}
      className={cn(
        "fixed inset-0 z-[100] overflow-hidden md:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
        {/* Scrim */}
        <div
          onClick={() => setOpen(false)}
          className={cn(
            "absolute inset-0 bg-brand-950/40 backdrop-blur-sm transition-opacity duration-300 ease-out",
            open ? "opacity-100" : "opacity-0",
          )}
        />

        {/* Drawer — slides from the start edge (right in RTL). */}
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "absolute inset-y-0 start-0 flex w-[19rem] max-w-[86%] flex-col bg-white shadow-lift transition-transform duration-300 ease-out",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          {/* Header: profile (signed in) or brand, + close */}
          <div className="flex items-center justify-between gap-3 border-b border-border p-4">
            {user ? (
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 text-base font-extrabold text-white">
                  {initial}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-extrabold text-brand-800">
                    {user.name}
                  </div>
                  <div className="text-xs text-ink-400">مرحبًا بك 👋</div>
                </div>
              </div>
            ) : (
              <span className="text-lg font-extrabold text-brand-700">القائمة</span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-brand-50 active:scale-95"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="group flex items-center justify-between gap-2 rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                {item.label}
                <ChevronLeft className="size-4 text-ink-300 transition-transform group-hover:-translate-x-0.5 group-hover:text-brand-400" />
              </Link>
            ))}
            {user ? (
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="group flex items-center justify-between gap-2 rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                حسابي
                <ChevronLeft className="size-4 text-ink-300 transition-transform group-hover:-translate-x-0.5 group-hover:text-brand-400" />
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                <LogIn className="size-4 text-ink-400" />
                تسجيل الدخول
              </Link>
            )}
          </nav>

          <div className="space-y-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Link
              href={SITE.appDownloadUrl}
              download={SITE.appFileName}
              prefetch={false}
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-white shadow-soft transition-colors hover:bg-brand-600 active:scale-[0.98]"
            >
              <Download className="size-5" />
              حمّل تطبيق وقاية مجانًا
            </Link>
            <Link
              href="/start"
              onClick={() => setOpen(false)}
              className="block py-1 text-center text-xs font-bold text-ink-400 transition-colors hover:text-brand-600"
            >
              أو فعّل الحماية من الموقع
            </Link>
            {user && (
              <form action={logoutUser}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-red-500 transition-colors hover:bg-red-50 active:scale-[0.98]"
                >
                  <LogOut className="size-4" />
                  تسجيل الخروج
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
  );

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="القائمة"
        aria-expanded={open}
        aria-controls="mobile-drawer"
        className="flex size-10 items-center justify-center rounded-xl border border-border bg-white text-brand-700 transition-colors hover:bg-brand-50 active:scale-95"
      >
        <Menu className="size-5" />
      </button>
      {mounted && createPortal(drawer, document.body)}
    </div>
  );
}
