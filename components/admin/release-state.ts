import type { AdminReview } from "@/lib/admin-reviews";
import type { Phone } from "@/lib/device-stats";

export type ReleaseState = "held" | "waiting" | "released";

/** `reviews` come newest first: the phone acts on the latest one only. */
export function releaseState(
  phone: Pick<Phone, "deviceId" | "vpnRunning">,
  reviews: Pick<AdminReview, "kind" | "deviceId" | "status" | "allowUninstall" | "delivered">[],
): ReleaseState {
  const last = reviews.find((r) => r.kind === "stop" && r.deviceId === phone.deviceId);
  if (last?.status !== "approved" || !last.allowUninstall) return "held";
  if (!last.delivered) return "waiting";
  // Running again: they came back to it, and it is locked again.
  return phone.vpnRunning ? "held" : "released";
}
