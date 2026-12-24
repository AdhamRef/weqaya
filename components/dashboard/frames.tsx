import { AppShell } from "@/components/app-shell/app-shell";
import { Stars } from "@/components/scene/stars";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { adminNav, userNav } from "@/lib/app-nav";
import type { SessionUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";

/** Pages that work signed in and signed out: the menu for the first, the public site's night sky for the second. */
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
    // PageHeader (app-ui/kit.tsx) reads `data-guest` to turn its words white over the sky.
    <div data-guest className="group/frame bg-surface-muted">
      <SiteHeader night guest />
      <main className="relative -mt-18 min-h-dvh">
        <div aria-hidden className="absolute inset-x-0 top-0 h-[25rem] overflow-hidden bg-linear-to-b from-brand-950 to-teal-800">
          <Stars className="inset-x-0 top-0 h-24 w-full opacity-80" />
        </div>
        <div className="relative mx-auto max-w-3xl px-4 pb-20 pt-30 sm:px-6 sm:pb-28 sm:pt-40">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
