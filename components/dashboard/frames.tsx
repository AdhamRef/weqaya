import { AppShell } from "@/components/app-shell/app-shell";
import { btn } from "@/components/app-ui/kit";
import { Logo } from "@/components/ui/logo";
import { adminNav, userNav } from "@/lib/app-nav";
import type { SessionUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import Link from "next/link";

/** Pages that work signed in and signed out: the menu for the first, a plain header for the second. */
export async function PageFrame({ user, children }: { user: SessionUser | null; children: React.ReactNode }) {
  if (user) {
    const db = getDb();
    const nav = user.role === "admin" ? await adminNav(db) : await userNav(db, user.id);
    return (
      <AppShell user={{ name: user.name, role: user.role }} nav={nav}>
        {children}
      </AppShell>
    );
  }
  return (
    <div className="min-h-dvh bg-surface-muted">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link href="/login" className={btn("outline")}>
            تسجيل الدخول
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">{children}</main>
    </div>
  );
}
