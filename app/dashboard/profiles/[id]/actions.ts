"use server";

import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/prisma";
import { profileExists, isNextDnsConfigured } from "@/lib/nextdns-api";
import { type EditableSettings } from "@/lib/nextdns-settings";
import { listLocks } from "@/lib/block-locks";
import { loadProfileSettings, saveProfileSettings } from "@/lib/nextdns-profile";
import {
  blockStep,
  isCommitted,
  listBlockWaits,
  saveKeepingBlocks,
  type BlockStepResult,
} from "@/lib/block-requests";
import type { BlockKey, BlockStep, BlockWait } from "@/lib/block-wait";

/** May the signed-in person manage this NextDNS profile? Admins (the NextDNS
 *  account owner) can manage every profile in the account; a regular user can
 *  only manage a profile that appears on one of their own assessments. */
export async function canManageProfile(nextDnsId: string): Promise<boolean> {
  return canManage(nextDnsId);
}

async function canManage(nextDnsId: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  if (user.role === "admin") return profileExists(nextDnsId);
  const db = getDb();
  if (!db) return false;
  try {
    const row = await db.assessment.findFirst({
      where: { nextDnsId, userId: user.id },
      select: { id: true },
    });
    return Boolean(row);
  } catch {
    return false;
  }
}

/** Why a profile couldn't be loaded — lets the page show an accurate message. */
export type LoadFailReason =
  | "unauthenticated" // no signed-in user
  | "not-configured" // NEXTDNS_API_KEY missing in this environment
  | "unauthorized" // signed in, but not allowed to manage this profile
  | "load-failed"; // NextDNS returned an error / profile not found

/** Load the current settings (and name) for a profile the user may manage. */
export async function getNextDnsSettings(nextDnsId: unknown): Promise<{
  ok: boolean;
  settings?: EditableSettings;
  name?: string;
  reason?: LoadFailReason;
  /** Allowlist entries still waiting to go live. */
  pendingAllowlist?: string[];
  /** Switching a saved block off has to wait. */
  blocksLocked?: boolean;
  /** Requests to switch a block off. */
  blockWaits?: BlockWait[];
  /** Blocks the person locked for good in the app. */
  blockLocks?: BlockKey[];
}> {
  if (typeof nextDnsId !== "string") return { ok: false, reason: "unauthorized" };

  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "unauthenticated" };

  // Most common production failure: the API key isn't set in this environment
  // (e.g. not added to Vercel). Surface it precisely instead of "not found".
  if (!isNextDnsConfigured()) {
    console.error(
      "getNextDnsSettings: NEXTDNS_API_KEY is not set in this environment.",
    );
    return { ok: false, reason: "not-configured" };
  }

  if (!(await canManage(nextDnsId))) return { ok: false, reason: "unauthorized" };

  const loaded = await loadProfileSettings(nextDnsId);
  if (!loaded.ok) {
    console.error(`getNextDnsSettings: NextDNS GET /profiles/${nextDnsId} failed.`);
    return { ok: false, reason: "load-failed" };
  }
  // Admins are support: they fix mistaken blocks, so nothing waits for them.
  const blocksLocked = user.role !== "admin" && (await isCommitted(nextDnsId));
  const blockWaits =
    blocksLocked && loaded.settings
      ? await listBlockWaits(nextDnsId, loaded.settings).catch(() => [])
      : [];
  // An admin must never edit without seeing what the person locked.
  const blockLocks = await listLocks(nextDnsId).catch(() => null);
  if (!blockLocks) return { ok: false, reason: "load-failed" };
  return {
    ok: true,
    blockLocks,
    blocksLocked,
    blockWaits,
    settings: loaded.settings,
    name: loaded.name,
    pendingAllowlist: loaded.pendingAllowlist?.map((p) => p.domain) ?? [],
  };
}

/**
 * Save the whole editor state to NextDNS. Auth + ownership are gated here; the
 * actual writes — and the locked-settings enforcement — live in the shared core
 * so the web and the mobile API can never drift on what "locked" means.
 *
 * Blocks that were already saved can't be dropped here (except by an admin): that
 * goes through `changeBlock`, which waits. `settings` comes back when some were kept on.
 */
export async function saveNextDnsSettings(
  nextDnsId: unknown,
  settings: unknown,
  /** Admins only: permanent locks to open with this save. */
  open?: unknown,
): Promise<{ ok: boolean; settings?: EditableSettings }> {
  if (typeof nextDnsId !== "string" || !(await canManage(nextDnsId)))
    return { ok: false };
  const user = await getCurrentUser();
  if (user?.role === "admin") {
    return saveProfileSettings(nextDnsId, settings, {
      mayAllow: true,
      open: Array.isArray(open) ? (open as BlockKey[]) : [],
    });
  }
  return saveKeepingBlocks(nextDnsId, settings).catch(() => ({ ok: false }));
}

const STEPS: readonly BlockStep[] = ["request", "keep", "finish"];

/** Switching a saved block off: ask, keep it after all, or confirm after the wait. */
export async function changeBlock(
  nextDnsId: unknown,
  block: unknown,
  step: unknown,
): Promise<BlockStepResult> {
  const failed = { ok: false, reason: "failed" } as const;
  if (typeof nextDnsId !== "string" || typeof block !== "string") return failed;
  if (!STEPS.includes(step as BlockStep) || !(await canManage(nextDnsId))) return failed;
  return blockStep(nextDnsId, block as BlockKey, step as BlockStep).catch(() => failed);
}
