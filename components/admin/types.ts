import type { ProtectionState } from "@/lib/protection-status";

/** A user row for the admin users table. */
export interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  role: "user" | "admin";
  /** ISO date. */
  createdAt: string;
  /** Provisioned NextDNS protection profiles owned by this user. */
  profiles: number;
  /** How many of their profiles are activated. */
  activated: number;
}

/** A protection-profile row for the admin profiles table + user detail. */
export interface AdminProfileRow {
  /** Assessment id (our record). */
  id: string;
  nextDnsId: string;
  name: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  /** Human audience label. */
  audience: string;
  /** Beneficiary (when set up for someone else). */
  forWhom: string | null;
  devices: number;
  activated: boolean;
  /** ISO date. */
  createdAt: string;
  /** Live protection state (from the NextDNS heartbeat), when measured. */
  state: ProtectionState;
  /** Blocked queries in the last 24h, or null when not measured. */
  blocked: number | null;
  lastSeenLabel: string | null;
}

/** Arabic short date from an ISO string (deterministic). */
export function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

/** Badge styling + label for a protection state. */
export function stateBadge(state: ProtectionState, activated: boolean): {
  label: string;
  dot: string;
  cls: string;
} {
  switch (state) {
    case "active":
      return { label: "تعمل الآن", dot: "bg-mint-500", cls: "bg-mint-50 text-mint-700 ring-mint-200" };
    case "stale":
      return { label: "تحقّق من الجهاز", dot: "bg-amber-400", cls: "bg-amber-50 text-amber-700 ring-amber-200" };
    case "silent":
      return { label: "بانتظار أول نشاط", dot: "bg-brand-400", cls: "bg-brand-50 text-brand-600 ring-brand-200" };
    default:
      return activated
        ? { label: "مفعّلة", dot: "bg-mint-500", cls: "bg-mint-50 text-mint-700 ring-mint-200" }
        : { label: "غير مفعّلة", dot: "bg-ink-300", cls: "bg-surface-muted text-ink-500 ring-border" };
  }
}
