import type { AdminReview } from "@/lib/admin-reviews";
import type { ReviewRow } from "@/components/admin/review-card";
import { fmtDate } from "@/components/admin/types";
import { nowMs, timeSince } from "@/lib/protection-status";

/** Word the dates on the server, once. */
export function toReviewRows(reviews: AdminReview[]): ReviewRow[] {
  const now = nowMs();
  return reviews.map((r) => ({
    ...r,
    waited: timeSince(r.createdAt, now) ?? "",
    eraseLabel: r.eraseAt ? fmtDate(r.eraseAt) : null,
    lastSeenLabel: timeSince(r.device?.lastSeen ?? null, now),
    memberSince: r.user ? fmtDate(r.user.since) : null,
  }));
}
