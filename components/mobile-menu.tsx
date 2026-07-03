"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ShieldCheck } from "lucide-react";

export function MobileMenu({
  nav,
  signedIn = false,
}: {
  nav: { href: string; label: string }[];
  signedIn?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="القائمة"
        className="flex size-10 items-center justify-center rounded-full text-brand-700 transition-colors hover:bg-brand-50"
      >
        <Menu className="size-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-60">
          <div
            className="absolute inset-0 bg-brand-950/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[80%] animate-fade-in flex-col bg-white p-6 shadow-lift">
            <div className="flex items-center justify-between">
              <span className="text-lg font-extrabold text-brand-700">القائمة</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="flex size-9 items-center justify-center rounded-full text-ink-500 hover:bg-brand-50"
              >
                <X className="size-5" />
              </button>
            </div>

            <nav className="mt-6 flex flex-col gap-1">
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
              <Link
                href={signedIn ? "/dashboard" : "/login"}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 font-bold text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                {signedIn ? "لوحتي" : "تسجيل الدخول"}
              </Link>
            </nav>

            <Link
              href="/start"
              onClick={() => setOpen(false)}
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-white shadow-soft"
            >
              <ShieldCheck className="size-5" />
              احمِ إنترنتك
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
