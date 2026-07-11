"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X, ChevronDown, Users, Plus, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { logoutUser } from "@/lib/auth-actions";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
}

/** One protected child, for the one-tap switcher. */
export interface SwitcherItem {
  href: string;
  label: string;
}

export function AppHeader({
  user,
  nav,
  switcher = [],
}: {
  user: { name: string; role: "user" | "admin" };
  nav: NavItem[];
  /** The parent's children — shows a one-tap switcher when there's more than one. */
  switcher?: SwitcherItem[];
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false); // desktop profile dropdown
  const [mobileOpen, setMobileOpen] = useState(false); // mobile panel
  const [switchOpen, setSwitchOpen] = useState(false); // child switcher

  // Close everything whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
    setSwitchOpen(false);
  }, [pathname]);

  // Escape closes any open menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
        setSwitchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hasSwitcher = switcher.length > 1;
  const currentChild = switcher.find((c) => pathname === c.href);

  const isActive = (href: string) =>
    href === pathname ||
    (href !== "/dashboard" &&
      href !== "/admin" &&
      pathname.startsWith(href));

  const initial = user.name.trim().charAt(0) || "و";
  const roleLabel = user.role === "admin" ? "مدير" : "عضو";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Logo + desktop nav */}
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-bold transition-colors lg:px-4",
                  isActive(item.href)
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-600 hover:bg-brand-50/60 hover:text-brand-700",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* One-tap child switcher (desktop) */}
          {hasSwitcher && (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setSwitchOpen((v) => !v)}
                aria-expanded={switchOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-2 text-sm font-bold text-brand-700 transition-colors hover:border-brand-200"
              >
                <Users className="size-4 text-brand-500" />
                <span className="max-w-32 truncate">
                  {currentChild ? currentChild.label : "أطفالي"}
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 text-ink-400 transition-transform",
                    switchOpen && "rotate-180",
                  )}
                />
              </button>

              {switchOpen && (
                <>
                  <button
                    type="button"
                    aria-hidden
                    tabIndex={-1}
                    onClick={() => setSwitchOpen(false)}
                    className="fixed inset-0 z-40 cursor-default"
                  />
                  <div
                    role="menu"
                    className="absolute inset-s-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-white shadow-lift animate-fade-up"
                  >
                    <div className="px-4 pb-1 pt-3 text-xs font-bold text-ink-400">
                      انتقل إلى حماية طفل
                    </div>
                    <div className="max-h-72 overflow-y-auto p-2">
                      {switcher.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          role="menuitem"
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors",
                            pathname === c.href
                              ? "bg-brand-50 text-brand-700"
                              : "text-ink-700 hover:bg-surface-muted",
                          )}
                        >
                          <ShieldCheck className="size-4 shrink-0 text-teal-500" />
                          <span className="truncate">{c.label}</span>
                        </Link>
                      ))}
                    </div>
                    <Link
                      href="/start"
                      role="menuitem"
                      className="flex items-center gap-2 border-t border-border px-4 py-3 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-50"
                    >
                      <Plus className="size-4" />
                      أضف طفلاً
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Desktop profile dropdown */}
        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-full border border-border bg-white py-1 pe-3 ps-1 transition-colors hover:border-brand-200"
          >
            <Avatar initial={initial} />
            <span className="text-right leading-tight">
              <span className="block max-w-36 truncate text-sm font-bold text-brand-800">
                {user.name}
              </span>
              <span className="block text-xs text-ink-400">{roleLabel}</span>
            </span>
            <ChevronDown
              className={cn(
                "size-4 text-ink-400 transition-transform",
                menuOpen && "rotate-180",
              )}
            />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />
              <div
                role="menu"
                className="absolute inset-e-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-white shadow-lift animate-fade-up"
              >
                <div className="flex items-center gap-3 border-b border-border p-4">
                  <Avatar initial={initial} lg />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-brand-800">
                      {user.name}
                    </div>
                    <div className="text-xs text-ink-400">{roleLabel}</div>
                  </div>
                </div>
                <div className="p-2">
                  {nav.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      className={cn(
                        "flex items-center rounded-xl px-3 py-2 text-sm font-bold transition-colors",
                        isActive(item.href)
                          ? "bg-brand-50 text-brand-700"
                          : "text-ink-600 hover:bg-surface-muted",
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
                <form action={logoutUser} className="border-t border-border p-2">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-red-500 transition-colors hover:bg-red-50"
                  >
                    <LogOut className="size-4" />
                    تسجيل الخروج
                  </button>
                </form>
              </div>
            </>
          )}
        </div>

        {/* Mobile: avatar + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Avatar initial={initial} />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="القائمة"
            className="flex size-10 items-center justify-center rounded-xl border border-border bg-white text-brand-700 transition-colors hover:bg-brand-50"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      {mobileOpen && (
        <>
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-30 bg-brand-950/10 md:hidden"
          />
          <div className="relative z-40 border-t border-border bg-white shadow-card animate-fade-up md:hidden">
            <div className="flex items-center gap-3 border-b border-border px-4 py-4">
              <Avatar initial={initial} lg />
              <div className="min-w-0">
                <div className="truncate font-bold text-brand-800">
                  {user.name}
                </div>
                <div className="text-xs text-ink-400">{roleLabel}</div>
              </div>
            </div>
            <nav className="p-3">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center rounded-xl px-4 py-3 text-sm font-bold transition-colors",
                    isActive(item.href)
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-700 hover:bg-surface-muted",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Child switcher (mobile) */}
            {hasSwitcher && (
              <div className="border-t border-border p-3">
                <div className="px-4 pb-1 text-xs font-bold text-ink-400">
                  الانتقال إلى حماية طفل
                </div>
                {switcher.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold transition-colors",
                      pathname === c.href
                        ? "bg-brand-50 text-brand-700"
                        : "text-ink-700 hover:bg-surface-muted",
                    )}
                  >
                    <ShieldCheck className="size-4 shrink-0 text-teal-500" />
                    <span className="truncate">{c.label}</span>
                  </Link>
                ))}
                <Link
                  href="/start"
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-brand-600 transition-colors hover:bg-brand-50"
                >
                  <Plus className="size-4" />
                  أضف طفلاً
                </Link>
              </div>
            )}
            <form action={logoutUser} className="border-t border-border p-3">
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-red-500 transition-colors hover:bg-red-50"
              >
                <LogOut className="size-4" />
                تسجيل الخروج
              </button>
            </form>
          </div>
        </>
      )}
    </header>
  );
}

function Avatar({ initial, lg }: { initial: string; lg?: boolean }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 font-extrabold text-white",
        lg ? "size-11 text-base" : "size-9 text-sm",
      )}
    >
      {initial}
    </span>
  );
}
