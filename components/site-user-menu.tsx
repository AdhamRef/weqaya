"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, CircleUserRound, House, LogOut, ShieldPlus } from "lucide-react";
import { logoutUser } from "@/lib/auth-actions";
import { cn } from "@/lib/utils";

/** Signed-in profile pill + dropdown for the public site header (desktop). */
export function SiteUserMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const initial = name.trim().charAt(0) || "و";

  return (
    <div className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-brand-100 bg-white/70 py-1 pe-3 ps-1 transition-colors hover:border-brand-200 hover:bg-white"
      >
        <Avatar initial={initial} />
        <span className="max-w-32 truncate text-sm font-bold text-brand-800">
          {name}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-ink-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div
            role="menu"
            className="absolute inset-e-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-white shadow-lift animate-fade-up"
          >
            <div className="flex items-center gap-3 border-b border-border p-4">
              <Avatar initial={initial} lg />
              <div className="min-w-0">
                <div className="truncate font-bold text-brand-800">{name}</div>
                <div className="text-xs text-ink-400">حسابك</div>
              </div>
            </div>
            <div className="p-2">
              <MenuLink href="/dashboard" icon={House}>
                حماياتي
              </MenuLink>
              <MenuLink href="/start" icon={ShieldPlus}>
                أضف حماية
              </MenuLink>
              <MenuLink href="/dashboard/account" icon={CircleUserRound}>
                حسابي
              </MenuLink>
            </div>
            <form action={logoutUser} className="border-t border-border p-2">
              <button
                type="submit"
                className="flex w-full items-center min-h-11 gap-2 rounded-xl px-3 py-2 text-sm font-bold text-red-500 transition-colors hover:bg-red-50"
              >
                <LogOut className="size-4" />
                تسجيل الخروج
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center min-h-11 gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-surface-muted hover:text-brand-700"
    >
      <Icon className="size-4 text-ink-400" />
      {children}
    </Link>
  );
}

function Avatar({ initial, lg }: { initial: string; lg?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 font-extrabold text-white",
        lg ? "size-11 text-base" : "size-8 text-sm",
      )}
    >
      {initial}
    </span>
  );
}
