/**
 * Switching a block off takes time; adding one doesn't.
 *
 * The rules, pure and client-safe, for the website and the Android app: ask, wait BLOCK_WAIT_MS, then confirm. Nothing switches itself off when the time
 * is up. Ad and tracker lists aren't covered: loosening those opens nothing harmful.
 */

import type { EditableSettings } from "@/lib/nextdns-settings";

/** Same as stopping protection in the app: long enough to outlast an urge. */
export const BLOCK_WAIT_MS = 72 * 60 * 60 * 1000;

/**
 * How long a finished wait can be confirmed. Without an end, asking for everything
 * once would leave every block one tap from off, for good.
 */
export const BLOCK_CONFIRM_MS = 72 * 60 * 60 * 1000;

/** Time left to wait; ≤ 0 means it can be confirmed; null means it ran out unused. */
export function waitLeft(requestedAt: Date, now: number): number | null {
  const left = requestedAt.getTime() + BLOCK_WAIT_MS - now;
  return left <= -BLOCK_CONFIRM_MS ? null : left;
}

export type BlockKind = "category" | "app" | "control" | "security" | "site";

/** One block, as `kind:id` — e.g. `app:tiktok`. */
export type BlockKey = `${BlockKind}:${string}`;

/** A pending request to switch a block off. `leftMs` ≤ 0 means it can be confirmed. */
export interface BlockWait {
  block: BlockKey;
  leftMs: number;
}

/** The steps of switching a block off: ask, change your mind, or confirm. */
export type BlockStep = "request" | "keep" | "finish";

/** Every block these settings have on. */
export function blockKeys(s: EditableSettings): Set<BlockKey> {
  const keys = new Set<BlockKey>();
  for (const id of s.categories) keys.add(`category:${id}`);
  for (const id of s.services) keys.add(`app:${id}`);
  if (s.safeSearch) keys.add("control:safeSearch");
  if (s.youtubeRestrictedMode) keys.add("control:youtubeRestrictedMode");
  if (s.blockBypass) keys.add("control:blockBypass");
  for (const [id, on] of Object.entries(s.security)) if (on) keys.add(`security:${id}`);
  for (const id of s.denylist) keys.add(`site:${id}`);
  return keys;
}

export function withoutBlock(s: EditableSettings, block: BlockKey): EditableSettings {
  const at = block.indexOf(":");
  const kind = block.slice(0, at) as BlockKind;
  const id = block.slice(at + 1);
  const drop = (list: string[]) => list.filter((x) => x !== id);
  switch (kind) {
    case "category":
      return { ...s, categories: drop(s.categories) };
    case "app":
      return { ...s, services: drop(s.services) };
    case "control":
      return { ...s, [id]: false };
    case "security":
      return { ...s, security: { ...s.security, [id]: false } };
    case "site":
      return { ...s, denylist: drop(s.denylist) };
  }
}

/** These settings with every one of `blocks` on. */
export function withBlocks(s: EditableSettings, blocks: BlockKey[]): EditableSettings {
  const ids = (kind: BlockKind) => blocks.filter((b) => b.startsWith(`${kind}:`)).map((b) => b.slice(kind.length + 1));
  const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])];
  return {
    ...s,
    categories: union(s.categories, ids("category")),
    services: union(s.services, ids("app")),
    // First: the writer caps the list, and a flood of others must not push these off.
    denylist: union(ids("site"), s.denylist),
  };
}

/** `next`, plus every block `saved` has that it lost: only ever stricter. */
export function keepingBlocks(next: EditableSettings, saved: EditableSettings): EditableSettings {
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  const security = { ...next.security };
  for (const [id, on] of Object.entries(saved.security)) if (on) security[id] = true;
  return {
    ...next,
    categories: union(next.categories, saved.categories),
    services: union(next.services, saved.services),
    safeSearch: next.safeSearch || saved.safeSearch,
    youtubeRestrictedMode: next.youtubeRestrictedMode || saved.youtubeRestrictedMode,
    blockBypass: next.blockBypass || saved.blockBypass,
    security,
    // Saved sites first: the writer caps the list, and a flood of new ones must
    // not push an existing block off the end.
    denylist: union(saved.denylist, next.denylist),
  };
}

/** Time left in Arabic, e.g. "يومان و٥ ساعات". */
export function formatWait(ms: number): string {
  const count = (n: number, one: string, two: string, few: string, many: string) =>
    n === 1 ? one : n === 2 ? two : `${n.toLocaleString("ar-EG")} ${n <= 10 ? few : many}`;
  const totalHours = Math.floor(ms / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const d = days > 0 ? count(days, "يوم واحد", "يومان", "أيام", "يومًا") : "";
  const h = hours > 0 ? count(hours, "ساعة", "ساعتان", "ساعات", "ساعة") : "";
  return d && h ? `${d} و${h}` : d || h || "أقل من ساعة";
}
