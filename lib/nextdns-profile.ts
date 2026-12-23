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
import { APP_SERVICES } from "@/lib/nextdns";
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

function cleanDomains(arr: unknown): string[] {
  const list = Array.isArray(arr) ? arr : [];
  const out = new Set<string>();
  for (const x of list) {
    if (typeof x !== "string") continue;
    const d = cleanDomain(x);
    if (d) out.add(d);
    if (out.size >= 200) break;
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
  const settings = parseProfile(res.data);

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
 * `mayAllow` is for admins only. It defaults to off so a new caller can't open
 * the allowlist by forgetting about it.
 */
export async function saveProfileSettings(
  nextDnsId: string,
  settings: unknown,
  { mayAllow = false }: { mayAllow?: boolean } = {},
): Promise<{ ok: boolean }> {
  const s = enforceLockedSettings((settings ?? {}) as Partial<EditableSettings>);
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
      cleanDomains(s.denylist).map((id) => ({ id, active: true })),
    ),
    allowlist === null
      ? Promise.resolve({ ok: true })
      : nextdns(
          "PUT",
          `${base}/allowlist`,
          allowlist.map((id) => ({ id, active: true })),
        ),
  ]);

  return { ok: results.every((r) => r.ok) };
}
