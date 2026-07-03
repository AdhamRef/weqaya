"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { logoutUser } from "@/lib/auth-actions";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
}

export function AppHeader({
  user,
  nav,
}: {
  user: { name: string; role: "user" | "admin" };
  nav: NavItem[];
}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((item) => {
              const active =
                item.href === pathname ||
                (item.href !== "/dashboard" &&
                  item.href !== "/admin" &&
                  pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-bold transition-colors",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-600 hover:bg-brand-50/60 hover:text-brand-700",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-left sm:block">
            <div className="text-sm font-bold text-brand-800">{user.name}</div>
            <div className="text-xs text-ink-400">
              {user.role === "admin" ? "مدير" : "عضو"}
            </div>
          </div>
          <span className="flex size-9 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-teal-400 text-sm font-extrabold text-white">
            {user.name.trim().charAt(0) || "و"}
          </span>
          <form action={logoutUser}>
            <button
              type="submit"
              aria-label="تسجيل الخروج"
              className="flex size-9 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <LogOut className="size-5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
