"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  CircleUserRound,
  Headset,
  Hourglass,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Plus,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
  HandHeart,
  HeartHandshake,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { logoutUser } from "@/lib/auth-actions";
import type { AppNav, NavItem } from "@/lib/app-nav";
import { cn } from "@/lib/utils";

const ICONS = {
  home: House,
  overview: LayoutDashboard,
  reviews: Hourglass,
  help: Headset,
  messages: MessagesSquare,
  users: Users,
  shield: ShieldCheck,
  volunteers: HandHeart,
  people: HeartHandshake,
  phones: Smartphone,
  account: CircleUserRound,
  followup: BellRing,
  person: UserRound,
  add: Plus,
} as const;

export type NavIcon = keyof typeof ICONS;

/**
 * The frame around every signed-in page.
 * Wide screens: a navy side menu. Phones: a slim top bar, and the main places as
 * tabs under the thumb. Whatever doesn't fit in the tabs lives behind «المزيد».
 *
 * Anything pinned to the bottom of a page must sit on `--app-bottom`, and start
 * after `--app-side`, so it never lands under the tabs or the menu.
 */
export function AppShell({
  user,
  nav,
  children,
}: {
  user: { name: string; role: "user" | "admin" };
  nav: AppNav;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Remembering *where* it was opened closes it by itself on the next page.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const sheetOpen = openedAt === pathname;
  const close = () => setOpenedAt(null);

  const all = nav.groups.flatMap((g) => g.items);
  const current = activeItem(all, pathname);
  const tabs = nav.tabs.map((href) => all.find((i) => i.href === href)).filter((i): i is NavItem => Boolean(i));
  const currentTab = tabs.find((t) => t === current) ?? tabs.find((t) => t.href === current?.under);
  const hiddenWaiting = all.reduce((n, i) => n + (tabs.includes(i) ? 0 : (i.badge ?? 0)), 0);

  return (
    <div className="app-frame min-h-dvh bg-surface-muted">
      <a
        href="#content"
        className="sr-only z-[90] rounded-xl bg-white px-4 py-3 font-bold text-brand-700 shadow-lift focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4"
      >
        انتقل إلى المحتوى
      </a>

      {/* Wide screens */}
      <aside className="fixed inset-y-0 inset-s-0 z-40 hidden w-(--app-side) flex-col overflow-hidden bg-brand-900 text-white lg:flex">
        <div className="bg-stars pointer-events-none absolute inset-0 opacity-60" />
        <Brand href={nav.home} subtitle={nav.subtitle} className="relative px-5 pb-5 pt-6" />
        <nav aria-label="القائمة الرئيسية" className="relative flex-1 space-y-6 overflow-y-auto px-3 pb-4">
          {nav.groups.map((group, i) => (
            <Group key={group.title ?? i} title={group.title}>
              {group.items.map((item) => (
                <SideLink key={item.href} item={item} active={item === current} />
              ))}
            </Group>
          ))}
        </nav>
        <div className="relative m-3 flex items-center gap-3 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10">
          <Initial name={user.name} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">{user.name}</span>
            <span className="block text-xs text-brand-200">{user.role === "admin" ? "مدير" : "حسابك على وقاية"}</span>
          </span>
          <form action={logoutUser}>
            <button
              type="submit"
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
              className="flex size-11 items-center justify-center rounded-xl text-brand-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-5" />
            </button>
          </form>
        </div>
      </aside>

      {/* Phones: where am I */}
      <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur lg:hidden">
        <div className="mx-auto flex h-15 max-w-3xl items-center justify-between gap-3 px-4">
          <Link href={nav.home} className="flex min-w-0 items-center gap-2.5 rounded-xl">
            <LogoMark className="h-8" />
            <span className="text-xl font-extrabold text-brand-700">وقاية</span>
            {user.role === "admin" && (
              <span className="rounded-lg bg-brand-50 px-2 py-1 text-xs font-bold text-brand-600">الإدارة</span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpenedAt(pathname)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={`حسابك: ${user.name}`}
            className="rounded-full p-1"
          >
            <Initial name={user.name} />
          </button>
        </div>
      </header>

      <main
        id="content"
        tabIndex={-1}
        className="px-4 pb-[calc(var(--app-bottom)+2rem)] pt-5 outline-none sm:px-6 sm:pt-8 lg:ps-[calc(var(--app-side)+2.5rem)] lg:pe-10 lg:pt-10"
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* Phones: where can I go */}
      <nav
        aria-label="التنقل السريع"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex h-16 max-w-lg items-stretch px-1">
          {tabs.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item === current ? "page" : undefined}
              className={tabClass(item === currentTab)}
            >
              <TabIcon icon={item.icon} active={item === currentTab} badge={item.badge} />
              <span className="max-w-full truncate">{item.short ?? item.label}</span>
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setOpenedAt(pathname)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            className={tabClass(!currentTab)}
          >
            <TabIcon active={!currentTab} badge={hiddenWaiting} />
            المزيد
          </button>
        </div>
      </nav>

      <Sheet open={sheetOpen} onClose={close} user={user} nav={nav} current={current} />
    </div>
  );
}

/** The longest matching address wins, so a page inside a section still lights it up. */
function activeItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items
    .filter((i) =>
      [i.href, ...(i.also ?? [])].some((h) => pathname === h || (!i.exact && pathname.startsWith(h + "/"))),
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
}

function Brand({ href, subtitle, className }: { href: string; subtitle: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-3", className)}>
      <span className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft">
        <LogoMark className="h-8" />
      </span>
      <span className="leading-tight">
        <span className="block text-2xl font-extrabold">وقاية</span>
        <span className="block text-xs text-brand-200">{subtitle}</span>
      </span>
    </Link>
  );
}

function Group({ title, dark = true, children }: { title?: string; dark?: boolean; children: React.ReactNode }) {
  return (
    <div>
      {title && <p className={cn("px-3 pb-2 text-xs font-bold", dark ? "text-brand-300" : "text-ink-500")}>{title}</p>}
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = ICONS[item.icon];
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors",
        active ? "bg-white text-brand-800 shadow-soft" : "text-brand-100 hover:bg-white/8 hover:text-white",
      )}
    >
      <Icon className={cn("size-5 shrink-0", active ? "text-teal-500" : "text-brand-300")} />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <Badge count={item.badge} />
    </Link>
  );
}

function tabClass(active: boolean) {
  return cn(
    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-bold transition-colors",
    active ? "text-brand-700" : "text-ink-500",
  );
}

function TabIcon({ icon, active, badge }: { icon?: NavIcon; active: boolean; badge?: number }) {
  const Icon = icon ? ICONS[icon] : Menu;
  return (
    <span
      className={cn(
        "relative flex h-7 w-14 items-center justify-center rounded-full transition-colors",
        active && "bg-mint-100 text-mint-800",
      )}
    >
      <Icon className="size-5.5" />
      <Badge count={badge} className="absolute -top-1 inset-s-8" />
    </span>
  );
}

function Badge({ count = 0, className }: { count?: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-xs font-extrabold leading-5 text-brand-900",
        className,
      )}
    >
      {count.toLocaleString("ar-EG")}
      <span className="sr-only"> في الانتظار</span>
    </span>
  );
}

function Initial({ name }: { name: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-teal-500 to-mint-500 font-extrabold text-white">
      {name.trim().charAt(0) || "و"}
    </span>
  );
}

/** Everything, on a phone. A real <dialog>: focus stays inside and Escape closes it. */
function Sheet({
  open,
  onClose,
  user,
  nav,
  current,
}: {
  open: boolean;
  onClose: () => void;
  user: { name: string };
  nav: AppNav;
  current?: NavItem;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="القائمة"
      className="app-sheet m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 shadow-lift lg:hidden"
    >
      <div className="mx-auto max-w-lg p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 pb-4">
          <Initial name={user.name} />
          <span className="min-w-0 flex-1 truncate font-extrabold text-brand-800">{user.name}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="flex size-11 items-center justify-center rounded-full bg-surface-muted text-ink-600"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-5">
          {nav.groups.map((group, i) => (
            <Group key={group.title ?? i} title={group.title} dark={false}>
              {group.items.map((item) => {
                const Icon = ICONS[item.icon];
                const active = item === current;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-xl px-3 font-bold",
                      active ? "bg-mint-50 text-mint-800" : "text-ink-700 hover:bg-surface-muted",
                    )}
                  >
                    <Icon className={cn("size-5 shrink-0", active ? "text-mint-600" : "text-ink-400")} />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    <Badge count={item.badge} />
                  </Link>
                );
              })}
            </Group>
          ))}
        </div>
        <form action={logoutUser} className="mt-4 border-t border-border pt-3">
          <button
            type="submit"
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 font-bold text-red-600 hover:bg-red-50"
          >
            <LogOut className="size-5" />
            تسجيل الخروج
          </button>
        </form>
      </div>
    </dialog>
  );
}
