"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { ownsProfile } from "@/lib/mobile-auth";
import { readMark } from "@/lib/home-devices";
import { saveHomeMark } from "@/lib/home-checklist";

/** Tick a device at home, or take the tick back. Only its owner can, not an admin: it's their word. */
export async function markHomeDevice(nextDnsId: unknown, device: unknown, mark: unknown): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  const change = readMark(device, mark);
  if (!user || !change || typeof nextDnsId !== "string" || !(await ownsProfile(user.id, nextDnsId))) return { ok: false };
  try {
    await saveHomeMark(nextDnsId, change.device, change.mark);
  } catch (err) {
    console.error("markHomeDevice failed:", err);
    return { ok: false };
  }
  // They leave for a guide and come back: the page they return to must show the tick.
  revalidatePath(`/dashboard/profiles/${nextDnsId}`);
  return { ok: true };
}
