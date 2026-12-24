/**
 * Auth-free core for reading and writing a NextDNS profile's settings.
 *
 * Extracted so the web dashboard action and the mobile API route share ONE
 * implementation — and, critically, one enforcement point for the locked
 * (recovery-critical) protections. Two copies of that logic is exactly how a
 * relapse-proofing guarantee quietly rots: a fix lands in one and not the other.
 *
 * Neither function checks permissions — every caller must authorize the request
 * and confirm the person may manage `nextDnsId` BEFORE calling in.
 */

import { nextdns } from "@/lib/nextdns-api";
import { getDb } from "@/lib/prisma";
import { ALWAYS_BLOCKED_APPS, ALWAYS_BLOCKED_SITES, APP_SERVICES } from "@/lib/nextdns";
import { addLocks, listLocks, removeLocks, samePerson } from "@/lib/block-locks";
import { blockKeys, withBlocks, type BlockKey } from "@/lib/block-wait";
import {
  parseProfile,
  normalizeSecurity,
  cleanDomain,
  enforceLockedSettings,
  PARENTAL_CATEGORIES,
  PRIVACY_BLOCKLISTS,
  PRIVACY_NATIVES,
  type EditableSettings,
} from "@/lib/nextdns-settings";

const CATEGORY_IDS = new Set(PARENTAL_CATEGORIES.map((o) => o.id));
const SERVICE_IDS = new Set(APP_SERVICES.map((s) => s.id));
const BLOCKLIST_IDS = new Set(PRIVACY_BLOCKLISTS.map((o) => o.id));
const NATIVE_IDS = new Set(PRIVACY_NATIVES.map((o) => o.id));

/** Keep only known ids, de-duplicated. */
function keep(arr: unknown, allowed: Set<string>): string[] {
  const list = Array.isArray(arr) ? arr : [];
  return [
    ...new Set(
      list.filter((x): x is string => typeof x === "string" && allowed.has(x)),
    ),
  ];
}

function cleanDomains(arr: unknown, max = 200): string[] {
  const list = Array.isArray(arr) ? arr : [];
  const out = new Set<string>();
  for (const x of list) {
    if (typeof x !== "string") continue;
    const d = cleanDomain(x);
    if (d) out.add(d);
    if (out.size >= max) break;
  }
  return [...out];
}

/* ── Delayed allowlist ─────────────────────────────────
   The allowlist beats every block at NextDNS — the locked porn category
   included — so an instant allowlist would be a one-tap way around the whole
   commitment. Only support (an admin) can add one, on request: waiting alone would
   let anyone open a porn site by asking today and coming back tomorrow. What an
   admin adds still waits ALLOWLIST_DELAY_MS before going live.
   Removing entries (stricter) is instant. Pending entries are applied whenever
   the profile is read or saved, and by the device heartbeat. */

export const ALLOWLIST_DELAY_MS = 24 * 60 * 60 * 1000;

export interface PendingAllow {
  domain: string;
  dueAt: string;
}

function activeAllowlist(data: unknown): string[] {
  const list = Array.isArray(data) ? data : [];
  return list
    .filter(
      (x): x is { id: string; active?: boolean } =>
        Boolean(x) && typeof (x as { id?: unknown }).id === "string" &&
        (x as { active?: unknown }).active !== false,
    )
    .map((x) => x.id);
}

/**
 * Bring a profile's allowlist up to date: every pending entry whose wait is
 * over goes live. Returns the entries still waiting. Safe to call often.
 */
export async function applyDueAllowlist(
  nextDnsId: string,
  current?: string[],
): Promise<{ active: string[]; pending: PendingAllow[] } | null> {
  const db = getDb();
  if (!db) return null;
  const rows = await db.allowlistRequest.findMany({ where: { nextDnsId } });
  // Nothing waiting: nothing to do, and no call to NextDNS (the heartbeat
  // runs this every few minutes per device).
  if (rows.length === 0 && !current) return { active: [], pending: [] };
  let active = current;
  if (!active) {
    const res = await nextdns("GET", `/profiles/${nextDnsId}/allowlist`);
    if (!res.ok) return null;
    active = activeAllowlist(res.data);
  }
  if (rows.length === 0) return { active, pending: [] };

  const now = Date.now();
  const due = rows.filter((r) => r.dueAt.getTime() <= now);
  if (due.length > 0) {
    const next = [...new Set([...active, ...due.map((r) => r.domain)])];
    const put = await nextdns(
      "PUT",
      `/profiles/${nextDnsId}/allowlist`,
      next.map((id) => ({ id, active: true })),
    );
    if (put.ok) {
      await db.allowlistRequest.deleteMany({ where: { id: { in: due.map((r) => r.id) } } });
      active = next;
    }
  }
  const pending = rows
    .filter((r) => !active!.includes(r.domain))
    .map((r) => ({ domain: r.domain, dueAt: r.dueAt.toISOString() }));
  return { active, pending };
}

/**
 * Switch on what must be on and isn't: the always-blocked apps and sites (protections
 * made before there were any) and permanent locks a racing save wrote over. Touches
 * only the lists that miss something. Returns the settings as they are afterwards.
 */
async function switchOnMissing(nextDnsId: string, raw: unknown, locks: BlockKey[]): Promise<EditableSettings> {
  const now = parseProfile(raw);
  const must = withBlocks({ ...now, services: [...now.services, ...ALWAYS_BLOCKED_APPS] }, locks);
  const services = [...new Set(must.services)];
  const denied = activeAllowlist((raw as { denylist?: unknown } | null)?.denylist);
  const deny = [...new Set([...must.denylist, ...ALWAYS_BLOCKED_SITES])];
  const put = (path: string, list: string[]) =>
    nextdns("PUT", `/profiles/${nextDnsId}${path}`, list.map((id) => ({ id, active: true })));
  const [apps, kinds, sites] = await Promise.all([
    services.some((id) => !now.services.includes(id)) ? put("/parentalControl/services", services) : null,
    must.categories.some((id) => !now.categories.includes(id)) ? put("/parentalControl/categories", must.categories) : null,
    deny.some((d) => !denied.includes(d)) ? put("/denylist", deny) : null,
  ]);
  // One that failed is shown as it really is, and tried again at the next read.
  return {
    ...now,
    services: apps?.ok ? services : now.services,
    categories: kinds?.ok ? must.categories : now.categories,
    denylist: sites?.ok ? must.denylist : now.denylist,
  };
}

/** Read + parse a profile's current settings (and its name). No auth. */
export async function loadProfileSettings(
  nextDnsId: string,
): Promise<{
  ok: boolean;
  settings?: EditableSettings;
  name?: string;
  pendingAllowlist?: PendingAllow[];
}> {
  const res = await nextdns("GET", `/profiles/${nextDnsId}`);
  if (!res.ok || !res.data) return { ok: false };
  const rawName = (res.data as { name?: unknown }).name;
  const settings = await switchOnMissing(nextDnsId, res.data, await listLocks(nextDnsId).catch(() => []));

  // Waiting entries are listed with the live ones, so a client that sends the
  // whole list back on save keeps them waiting instead of cancelling them.
  const state = await applyDueAllowlist(nextDnsId, settings.allowlist).catch(() => null);
  const pending = state?.pending ?? [];
  if (state) settings.allowlist = [...new Set([...state.active, ...pending.map((p) => p.domain)])];

  return {
    ok: true,
    settings,
    name: typeof rawName === "string" ? rawName : undefined,
    pendingAllowlist: pending,
  };
}

/**
 * Decide what the allowlist may be right now: entries already live stay,
 * removals happen at once, and anything new is queued for later when the caller
 * may add sites (`mayAllow`) and ignored otherwise. Returns
 * null when it can't be decided safely (no DB, NextDNS unreadable) — the
 * allowlist is then left untouched rather than opened up.
 */
async function allowlistToWrite(
  nextDnsId: string,
  requested: string[],
  mayAllow: boolean,
): Promise<string[] | null> {
  const db = getDb();
  if (!db) return null;
  const res = await nextdns("GET", `/profiles/${nextDnsId}/allowlist`);
  if (!res.ok) return null;
  const live = new Set(activeAllowlist(res.data));
  const rows = await db.allowlistRequest.findMany({ where: { nextDnsId } });
  const now = Date.now();

  const write: string[] = [];
  for (const domain of requested) {
    if (live.has(domain)) {
      write.push(domain);
      continue;
    }
    const row = rows.find((r) => r.domain === domain);
    if (row && row.dueAt.getTime() <= now) {
      write.push(domain);
      await db.allowlistRequest.delete({ where: { id: row.id } });
    } else if (!row && mayAllow) {
      await db.allowlistRequest.create({
        data: { nextDnsId, domain, dueAt: new Date(now + ALLOWLIST_DELAY_MS) },
      });
    }
  }
  // Waiting entries the person took off the list are cancelled.
  const cancelled = rows.filter((r) => !requested.includes(r.domain)).map((r) => r.id);
  if (cancelled.length > 0) await db.allowlistRequest.deleteMany({ where: { id: { in: cancelled } } });
  return write;
}

/**
 * Write the whole settings object to NextDNS. Each section goes to its own
 * endpoint (arrays via PUT to replace, scalars via PATCH). Input is untrusted
 * and fully sanitized here. Returns ok only when every section saved.
 *
 * The locked protections are forced ON first — this is THE enforcement point:
 * no client, tampered request, or relapse can disable them.
 *
 * Blocks the person locked for good stay on too, for admins as well, except the ones
 * named in `open`: that is how support opens one, and it forgets the lock. Named, not
 * worked out from what's off: an admin's page may be older than the lock.
 *
 * `mayAllow` is for admins only. It defaults to off so a new caller can't open
 * the allowlist, or a locked block, by forgetting about it.
 */
export async function saveProfileSettings(
  nextDnsId: string,
  settings: unknown,
  { mayAllow = false, open = [] }: { mayAllow?: boolean; open?: BlockKey[] } = {},
): Promise<{ ok: boolean }> {
  const wanted = enforceLockedSettings((settings ?? {}) as EditableSettings);
  // Can't tell what is locked: save nothing rather than open something.
  const locks = await listLocks(nextDnsId).catch(() => null);
  if (!locks) return { ok: false };
  const opened = mayAllow ? locks.filter((b) => open.includes(b)) : [];
  const s = withBlocks(wanted, locks.filter((b) => !opened.includes(b)));
  const base = `/profiles/${nextDnsId}`;
  const allowlist = await allowlistToWrite(nextDnsId, cleanDomains(s.allowlist), mayAllow).catch(() => null);

  const results = await Promise.all([
    nextdns(
      "PUT",
      `${base}/parentalControl/categories`,
      keep(s.categories, CATEGORY_IDS).map((id) => ({ id, active: true })),
    ),
    nextdns(
      "PUT",
      `${base}/parentalControl/services`,
      keep(s.services, SERVICE_IDS).map((id) => ({ id, active: true })),
    ),
    nextdns("PATCH", `${base}/parentalControl`, {
      safeSearch: s.safeSearch === true,
      youtubeRestrictedMode: s.youtubeRestrictedMode === true,
      blockBypass: s.blockBypass === true,
    }),
    nextdns("PATCH", `${base}/security`, normalizeSecurity(s.security)),
    nextdns(
      "PUT",
      `${base}/privacy/blocklists`,
      keep(s.blocklists, BLOCKLIST_IDS).map((id) => ({ id })),
    ),
    nextdns(
      "PUT",
      `${base}/privacy/natives`,
      keep(s.natives, NATIVE_IDS).map((id) => ({ id })),
    ),
    nextdns("PATCH", `${base}/privacy`, {
      disguisedTrackers: s.disguisedTrackers === true,
      allowAffiliate: s.allowAffiliate === true,
    }),
    nextdns(
      "PUT",
      `${base}/denylist`,
      [...new Set([...cleanDomains(s.denylist, 200 + locks.length), ...ALWAYS_BLOCKED_SITES])].map((id) => ({ id, active: true })),
    ),
    allowlist === null
      ? Promise.resolve({ ok: true })
      : nextdns(
          "PUT",
          `${base}/allowlist`,
          allowlist.map((id) => ({ id, active: true })),
        ),
  ]);

  if (!results.every((r) => r.ok)) return { ok: false };
  try {
    await removeLocks(nextDnsId, opened);
    // Locked by the person while this was being written: put back what we wrote over.
    const added = (await listLocks(nextDnsId)).filter((b) => !locks.includes(b));
    if (added.length > 0) {
      const res = await nextdns("GET", `/profiles/${nextDnsId}`);
      if (!res.ok) return { ok: false };
      await switchOnMissing(nextDnsId, res.data, added);
    }
  } catch {
    return { ok: false };
  }
  return { ok: true };
}

/**
 * Lock blocks for good. The lock is written first; reading the settings then switches
 * on anything of it that isn't, and a save already under way looks for new locks when
 * it ends, so racing the two can't leave a locked block off.
 *
 * The person's other protections get it too. One that can't be reached now gets it
 * the next time it's read.
 */
export async function lockBlocks(
  nextDnsId: string,
  blocks: BlockKey[],
): Promise<{ ok: true; locks: BlockKey[] } | { ok: false }> {
  // A site is locked only if it's already blocked: a flood of new ones would crowd out
  // the saved ones, which must wait.
  if (blocks.some((b) => b.startsWith("site:"))) {
    const before = await loadProfileSettings(nextDnsId);
    if (!before.ok || !before.settings) return { ok: false };
    const have = blockKeys(before.settings);
    if (blocks.some((b) => b.startsWith("site:") && !have.has(b))) return { ok: false };
  }
  await addLocks(nextDnsId, blocks);
  const loaded = await loadProfileSettings(nextDnsId);
  if (!loaded.ok || !loaded.settings) return { ok: false };
  const on = blockKeys(loaded.settings);
  if (blocks.some((b) => !on.has(b))) return { ok: false };
  const others = (await samePerson(nextDnsId)).filter((id) => id !== nextDnsId);
  await Promise.allSettled(others.map((id) => loadProfileSettings(id)));
  return { ok: true, locks: await listLocks(nextDnsId) };
}
