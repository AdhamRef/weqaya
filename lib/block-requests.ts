/**
 * The wait before a block can be switched off, for the website's editor.
 * SERVER ONLY, auth-free like nextdns-profile.ts: callers authorize first.
 *
 * The app's own route doesn't come through here. The phone knows whether its
 * protection is locked and runs the same wait itself, so holding its changes
 * again would make people wait twice.
 */

import { getDb } from "@/lib/prisma";
import { getProfileHealth } from "@/lib/nextdns-api";
import { loadProfileSettings, saveProfileSettings } from "@/lib/nextdns-profile";
import {
  enforceLockedSettings,
  cleanDomain,
  type EditableSettings,
} from "@/lib/nextdns-settings";
import {
  BLOCK_WAIT_MS,
  blockKeys,
  keepingBlocks,
  withoutBlock,
  type BlockKey,
  type BlockStep,
  type BlockWait,
} from "@/lib/block-wait";

/**
 * Has this protection ever been in use? Someone still choosing what to block,
 * before any device runs it, has committed to nothing yet. When it can't be
 * told, the answer is yes: the wait must not vanish because a service is down.
 */
export async function isCommitted(nextDnsId: string): Promise<boolean> {
  const db = getDb();
  if (!db) return true;
  try {
    const [activated, device] = await Promise.all([
      db.assessment.findFirst({ where: { nextDnsId, activated: true }, select: { id: true } }),
      db.device.findFirst({ where: { nextDnsId }, select: { id: true } }),
    ]);
    if (activated || device) return true;
  } catch {
    return true;
  }
  const health = await getProfileHealth(nextDnsId);
  return !health || health.lastSeen !== null || health.queries > 0;
}

/**
 * Requests still standing. Ones for blocks that are already off are forgotten, so
 * an old request can't skip the wait if the block is added again.
 */
export async function listBlockWaits(
  nextDnsId: string,
  settings: EditableSettings,
): Promise<BlockWait[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db.blockRequest.findMany({ where: { nextDnsId } });
  const on = blockKeys(settings);
  const stale = rows.filter((r) => !on.has(r.block as BlockKey)).map((r) => r.id);
  if (stale.length > 0) await db.blockRequest.deleteMany({ where: { id: { in: stale } } });
  const now = Date.now();
  return rows
    .filter((r) => on.has(r.block as BlockKey))
    .map((r) => ({
      block: r.block as BlockKey,
      leftMs: r.requestedAt.getTime() + BLOCK_WAIT_MS - now,
    }));
}

const strings = (x: unknown): string[] =>
  Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : [];

/** Untrusted input into the full shape, so the rules can be applied to it. */
function shape(input: unknown): EditableSettings {
  const s = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const security: Record<string, boolean> = {};
  if (s.security && typeof s.security === "object") {
    for (const [k, v] of Object.entries(s.security)) security[k] = v === true;
  }
  return enforceLockedSettings({
    categories: strings(s.categories),
    services: strings(s.services),
    safeSearch: s.safeSearch === true,
    youtubeRestrictedMode: s.youtubeRestrictedMode === true,
    blockBypass: s.blockBypass === true,
    security,
    blocklists: strings(s.blocklists),
    natives: strings(s.natives),
    disguisedTrackers: s.disguisedTrackers === true,
    allowAffiliate: s.allowAffiliate === true,
    denylist: strings(s.denylist).flatMap((d) => cleanDomain(d) ?? []),
    allowlist: strings(s.allowlist),
  });
}

/**
 * Save the editor's state, keeping every saved block it tried to drop. When
 * that happened, `settings` is what was really saved. Refuses to save when the current blocks can't be read.
 */
export async function saveKeepingBlocks(
  nextDnsId: string,
  input: unknown,
): Promise<{ ok: boolean; settings?: EditableSettings }> {
  const next = shape(input);
  if (!(await isCommitted(nextDnsId))) {
    return saveProfileSettings(nextDnsId, next);
  }
  const current = await loadProfileSettings(nextDnsId);
  if (!current.ok || !current.settings) return { ok: false };
  const wanted = blockKeys(next);
  const kept = [...blockKeys(current.settings)].some((k) => !wanted.has(k));
  const settings = keepingBlocks(next, current.settings);
  const { ok } = await saveProfileSettings(nextDnsId, settings);
  return ok && kept ? { ok, settings } : { ok };
}

export type BlockStepResult =
  | { ok: true; waits: BlockWait[]; off: boolean }
  | { ok: false; reason: "too-early" | "failed" };

/** One step of switching a saved block off: ask, change your mind, or confirm. */
export async function blockStep(
  nextDnsId: string,
  block: BlockKey,
  step: BlockStep,
): Promise<BlockStepResult> {
  const failed = { ok: false, reason: "failed" } as const;
  const db = getDb();
  if (!db) return failed;
  const loaded = await loadProfileSettings(nextDnsId);
  if (!loaded.ok || !loaded.settings) return failed;
  // Locked protections are forced on, so they never have a request.
  const locked = blockKeys(shape({}));
  if (locked.has(block)) return failed;
  const isOn = blockKeys(loaded.settings).has(block);

  if (step === "request" && isOn) {
    // Asking twice keeps the first request rather than restarting its wait.
    const existing = await db.blockRequest.findFirst({ where: { nextDnsId, block } });
    if (!existing) await db.blockRequest.create({ data: { nextDnsId, block } });
  }
  if (step === "keep") {
    await db.blockRequest.deleteMany({ where: { nextDnsId, block } });
  }
  if (step === "finish" && isOn) {
    const row = await db.blockRequest.findFirst({
      where: { nextDnsId, block },
      orderBy: { requestedAt: "asc" },
    });
    if (!row || row.requestedAt.getTime() + BLOCK_WAIT_MS > Date.now()) {
      return { ok: false, reason: "too-early" };
    }
    const next = withoutBlock(loaded.settings, block);
    if (!(await saveProfileSettings(nextDnsId, next)).ok) return failed;
    await db.blockRequest.deleteMany({ where: { nextDnsId, block } });
    return { ok: true, waits: await listBlockWaits(nextDnsId, next), off: true };
  }
  return { ok: true, waits: await listBlockWaits(nextDnsId, loaded.settings), off: !isOn };
}
