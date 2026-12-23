/** Names and wording for single blocks. Pure, so server and client components can both use it. */
import { APP_SERVICES } from "@/lib/nextdns";
import { PARENTAL_CATEGORIES, SECURITY_OPTIONS } from "@/lib/nextdns-settings";
import { formatWait, type BlockWait } from "@/lib/block-wait";
import { num } from "@/components/app-ui/kit";
import { SWITCH_LABELS, type SwitchField } from "@/components/dashboard/settings-changes";

/** «TikTok» for `app:tiktok`. */
export function blockLabel(block: string): string {
  const at = block.indexOf(":");
  const id = block.slice(at + 1);
  const from = { category: PARENTAL_CATEGORIES, app: APP_SERVICES, security: SECURITY_OPTIONS }[block.slice(0, at)];
  return from?.find((o) => o.id === id)?.label ?? SWITCH_LABELS[id as SwitchField] ?? id;
}

/** Requests to switch blocks off, in one line: what waits for a decision first. */
export function waitsLine(waits: BlockWait[]): string | null {
  if (waits.length === 0) return null;
  const [first] = [...waits].sort((a, b) => a.leftMs - b.leftMs);
  if (waits.length > 1) {
    const all = waits.length === 2 ? "طلبا إيقاف" : `${num(waits.length)} ${waits.length <= 10 ? "طلبات" : "طلبًا"} إيقاف`;
    return first.leftMs <= 0 ? `${all}، منها ما ينتظر قرارك` : `${all} في الانتظار. باقي ${formatWait(first.leftMs)} على أولها`;
  }
  // Isolated, so a Latin name can't reorder the sentence around it.
  const name = `\u2068${blockLabel(first.block)}\u2069`;
  return first.leftMs <= 0 ? `طلب إيقاف ${name} ينتظر قرارك` : `باقي ${formatWait(first.leftMs)} على طلب إيقاف ${name}`;
}

/**
 * Apps a blocked kind of content is sure to cover: the ones its description in
 * lib/nextdns-settings.ts names, or that are the very thing it describes (a dating
 * app, a gaming platform). The filtering service doesn't publish the full list, so
 * an app that isn't here may still be covered: never call it allowed because of that.
 */
const COVERED_BY: Record<string, string[]> = {
  "social-networks": ["facebook", "instagram", "tiktok", "twitter"],
  "video-streaming": ["youtube", "netflix"],
  gaming: ["playstation-network", "xboxlive", "steam"],
  dating: ["tinder"],
};

/** The blocked kinds of content that take whole groups of apps with them. */
export const appCategories = (blocked: string[]) => PARENTAL_CATEGORIES.filter((c) => c.id in COVERED_BY && blocked.includes(c.id));

/** «شبكات التواصل» when that blocked kind already covers this app. */
export const coveredBy = (app: string, blocked: string[]): string | undefined =>
  appCategories(blocked).find((c) => COVERED_BY[c.id].includes(app))?.label;
