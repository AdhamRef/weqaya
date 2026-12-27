import type { Tone } from "@/components/app-ui/kit";
import type { ProtectionState } from "@/lib/protection-status";

/** A user row for the admin users table. */
export interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  role: "user" | "admin";
  joined: string;
  /** Epoch ms, for sorting. */
  joinedAt: number;
  /** Signed up in the last 7 days. */
  isNew: boolean;
  /** Their protection's state. Null: they haven't set one up. */
  protection: { label: string; tone: Tone; group: ProfileGroup; seen: string | null } | null;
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
  /** Whom it protects, as a phrase: «لطفل»، «لعائلته». */
  audience: string;
  /** Beneficiary (when set up for someone else). */
  forWhom: string | null;
  devices: number;
  activated: boolean;
  /** Already worded on the server. */
  created: string;
  /** False when the filtering service gave no answer, so the state is a guess from our records. */
  measured: boolean;
  /** Live protection state (from the NextDNS heartbeat), when measured. */
  state: ProtectionState;
  /** Blocked queries in the last 24h, or null when not measured. */
  blocked: number | null;
  lastSeenLabel: string | null;
}

/** Arabic short date from an ISO string (deterministic). */
export function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

/** The three questions the filters ask, plus "we couldn't tell". */
export type ProfileGroup = "active" | "check" | "off" | "unmeasured";

/**
 * A protection's state in words, with the tone and the filter it belongs to.
 * Only what was measured: without an answer from the filtering service we say so.
 */
export function profileState(p: Pick<AdminProfileRow, "state" | "measured">): { label: string; tone: Tone; group: ProfileGroup } {
  if (!p.measured) return { label: "حالتها غير معروفة", tone: "quiet", group: "unmeasured" };
  if (p.state === "active") return { label: "تعمل الآن", tone: "good", group: "active" };
  if (p.state === "stale") return { label: "راجع الجهاز", tone: "wait", group: "check" };
  if (p.state === "silent") return { label: "لم يصل منها نشاط", tone: "wait", group: "check" };
  return { label: "لم تُركّب بعد", tone: "quiet", group: "off" };
}

/** «لـعمر»، or «لعائلته كلها» when no one was named. */
export const coverage = (p: Pick<AdminProfileRow, "forWhom" | "audience">) => (p.forWhom ? `لـ${p.forWhom}` : p.audience);

/** A beneficiary, with the account that set the protection up. */
export interface AdminBeneficiaryRow {
  id: string;
  name: string;
  phone: string;
  kind: "person" | "family";
  notes: string | null;
  added: string;
  protections: number;
  owner: { id: string; name: string; phone: string } | null;
}
