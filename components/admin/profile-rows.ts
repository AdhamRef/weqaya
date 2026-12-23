/** Protections as the admin pages show them: our record, plus the last sign of life. Server only. */
import type { Assessment } from "@prisma/client";
import { fmtDate, type AdminProfileRow } from "@/components/admin/types";
import { audienceFor } from "@/components/admin/words";
import { getProfilesHealth } from "@/lib/nextdns-api";
import { classifyProtection, nowMs, timeSince, type ProfileHealth } from "@/lib/protection-status";
import { getProvider } from "@/lib/providers";

type Owner = { id: string; name: string; phone: string } | null;

/** `probe`: how many to ask the filtering service about; the rest fall back to our own record. */
export async function toProfileRows(
  records: { record: Assessment; owner: Owner }[],
  probe = records.length,
): Promise<AdminProfileRow[]> {
  const rows = records.filter((r) => r.record.nextDnsId);
  const ids = [...new Set(rows.slice(0, probe).map((r) => r.record.nextDnsId as string))];
  const health: Record<string, ProfileHealth | null> = ids.length > 0 ? await getProfilesHealth(ids).catch(() => ({})) : {};
  const now = nowMs();
  return rows.map(({ record: r, owner }) => {
    const nextDnsId = r.nextDnsId as string;
    const h = health[nextDnsId] ?? null;
    return {
      id: r.id,
      nextDnsId,
      name: r.profileName || getProvider(r.recommendedId)?.name || "الحماية",
      ownerId: owner?.id ?? "",
      ownerName: owner?.name ?? "—",
      ownerPhone: owner?.phone ?? "",
      audience: audienceFor(r.audience),
      forWhom: r.beneficiaryName?.trim() || null,
      devices: r.devices.length,
      activated: r.activated,
      created: fmtDate(r.createdAt.toISOString()),
      measured: h !== null,
      state: classifyProtection(h, r.activated, now),
      blocked: h ? h.blocked : null,
      lastSeenLabel: timeSince(h?.lastSeen ?? null, now),
    };
  });
}
