"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ShieldCheck, LogOut, LogIn } from "lucide-react";
import { logoutUser } from "@/lib/auth-actions";

export function MobileMenu({
  nav,
  user = null,
}: {
  nav: { href: string; label: string }[];
  user?: { name: string } | null;
}) {
  const [open, setOpen] = useState(false);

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

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="القائمة"
        aria-expanded={open}
        className="flex size-10 items-center justify-center rounded-xl border border-border bg-white text-brand-700 transition-colors hover:bg-brand-50"
      >
        <Menu className="size-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[100]">
          <div
            className="absolute inset-0 bg-brand-950/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          {/* Drawer slides in from the start edge (right in RTL) — same side as
              the burger button. */}
          <div className="absolute inset-y-0 start-0 flex w-80 max-w-[85%] flex-col bg-white shadow-lift animate-fade-in">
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
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-brand-50"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                >
                  {item.label}
                </Link>
              ))}
              {user ? (
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                >
                  حسابي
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

            <div className="space-y-2 border-t border-border p-3">
              <Link
                href="/start"
                onClick={() => setOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-white shadow-soft transition-colors hover:bg-brand-600"
              >
                <ShieldCheck className="size-5" />
               ابدأ الحماية مجانا
              </Link>
              {user && (
                <form action={logoutUser}>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-red-500 transition-colors hover:bg-red-50"
                  >
                    <LogOut className="size-4" />
                    تسجيل الخروج
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
