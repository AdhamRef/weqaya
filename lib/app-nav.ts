/** What the signed-in menu holds, for admins and for everyone else. */
import type { PrismaClient } from "@prisma/client";
import type { NavIcon } from "@/components/app-shell/app-shell";
import { countWaiting } from "@/lib/admin-reviews";
import { countThreadsWaiting } from "@/lib/messages";
import { followUps, waitingCount } from "@/lib/followup";
import { nowMs } from "@/lib/protection-status";

export interface NavItem {
  href: string;
  label: string;
  /** A shorter name for the phone's tabs. */
  short?: string;
  icon: NavIcon;
  /** People waiting there. Shown only above zero. */
  badge?: number;
  /** Only this exact address, not the pages under it. */
  exact?: boolean;
  /** Other addresses that belong to this item. */
  also?: string[];
  /** The phone tab to light up when this item has none of its own. */
  under?: string;
}

export interface AppNav {
  home: string;
  subtitle: string;
  groups: { title?: string; items: NavItem[] }[];
  /** Up to four addresses for the phone's tabs. */
  tabs: string[];
}

/** Admins keep the same menu everywhere, also while looking at someone's protection. */
export async function adminNav(db: PrismaClient | null): Promise<AppNav> {
  const [waiting, help, messages, volunteers, stopped] = db
    ? await Promise.all([
        countWaiting(db).catch(() => 0),
        db.guidedRequest.count({ where: { status: "new" } }).catch(() => 0),
        countThreadsWaiting(db).catch(() => 0),
        db.volunteer.count({ where: { status: "new" } }).catch(() => 0),
        db.device.findMany().then((all) => waitingCount(followUps(all, nowMs()).stopped)).catch(() => 0),
      ])
    : [0, 0, 0, 0, 0];
  return {
    home: "/admin",
    subtitle: "لوحة الإدارة",
    tabs: ["/admin", "/admin/messages", "/admin/reviews", "/admin/requests"],
    groups: [
      { items: [{ href: "/admin", label: "اليوم", icon: "overview", exact: true }] },
      {
        title: "ينتظرون ردك",
        items: [
          { href: "/admin/followup", label: "المتابعة", icon: "followup", badge: stopped },
          { href: "/admin/messages", label: "الرسائل", icon: "messages", badge: messages },
          { href: "/admin/reviews", label: "الإيقاف والحذف", short: "الإيقاف", icon: "reviews", badge: waiting },
          { href: "/admin/requests", label: "طلبات المساعدة", short: "المساعدة", icon: "help", badge: help },
          { href: "/admin/volunteers", label: "المتطوعون", icon: "volunteers", badge: volunteers },
        ],
      },
      {
        title: "الناس والحماية",
        items: [
          { href: "/admin/journeys", label: "سجل المشاكل", icon: "journeys" },
          { href: "/admin/users", label: "المستخدمون وحماياتهم", short: "المستخدمون", icon: "users", also: ["/dashboard/profiles"] },
          { href: "/admin/devices", label: "الأجهزة", icon: "phones" },
          { href: "/admin/beneficiaries", label: "المستفيدون", icon: "people" },
        ],
      },
      { title: "الوصول إلى الناس", items: [{ href: "/admin/marketing", label: "التسويق", icon: "marketing" }] },
      {
        items: [
          { href: "/dashboard", label: "حماياتي", icon: "home", exact: true },
          { href: "/dashboard/account", label: "حسابي", icon: "account", also: ["/account/delete"] },
        ],
      },
    ],
  };
}

export async function userNav(db: PrismaClient | null, userId: string): Promise<AppNav> {
  const rows = db
    ? await db.assessment
        .findMany({
          where: { userId, nextDnsId: { not: null } },
          orderBy: { createdAt: "desc" },
          select: { nextDnsId: true, profileName: true, beneficiaryName: true },
        })
        .catch(() => [])
    : [];
  return {
    home: "/dashboard",
    subtitle: "حماية من تحب",
    tabs: ["/dashboard", "/start", "/help", "/dashboard/account"],
    groups: [
      { items: [{ href: "/dashboard", label: rows.length > 1 ? "حماياتي" : "حمايتي", icon: "home", exact: rows.length > 1, also: rows.length > 1 ? [] : ["/dashboard/profiles"] }] },
      {
        title: "الحماية",
        items: [
          // Accounts have one, and «حمايتي» opens it. A few older ones still have more.
          ...(rows.length > 1
            ? rows.map((r): NavItem => ({
                href: `/dashboard/profiles/${r.nextDnsId}`,
                label: r.beneficiaryName || r.profileName || "الحماية",
                icon: "shield",
                under: "/dashboard",
              }))
            : []),
          rows.length > 0
            ? { href: "/start", label: "ركّبها على جهاز آخر", short: "جهاز آخر", icon: "add" }
            : { href: "/start", label: "جهّز حمايتك", short: "ابدأ", icon: "add" },
        ],
      },
      {
        items: [
          { href: "/help", label: "المساعدة", icon: "help" },
          { href: "/dashboard/account", label: "حسابي", icon: "account", also: ["/account/delete"] },
        ],
      },
    ],
  };
}
