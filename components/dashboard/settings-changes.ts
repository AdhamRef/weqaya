/** What someone changed on the settings page and hasn't saved. Pure and client-safe. */
import { APP_SERVICES, isAlwaysBlockedApp } from "@/lib/nextdns";
import {
  PARENTAL_CATEGORIES,
  PRIVACY_BLOCKLISTS,
  PRIVACY_NATIVES,
  SECURITY_OPTIONS,
  isLockedCategory,
  isLockedControl,
  isLockedSecurity,
  type EditableSettings,
} from "@/lib/nextdns-settings";

export type ListField = "categories" | "services" | "blocklists" | "natives" | "denylist" | "allowlist";
export type SwitchField = "safeSearch" | "youtubeRestrictedMode" | "blockBypass" | "disguisedTrackers" | "allowAffiliate";
export type SettingsTab = "content" | "apps" | "sites" | "safety" | "ads";

export const SWITCH_LABELS: Record<SwitchField, string> = {
  safeSearch: "البحث الآمن",
  youtubeRestrictedMode: "وضع يوتيوب المقيّد",
  blockBypass: "منع وسائل التحايل",
  disguisedTrackers: "حجب المتتبّعات المتخفّية",
  allowAffiliate: "السماح بروابط الإحالة",
};

const LISTS: Record<ListField, { options?: { id: string; label: string }[]; tab: SettingsTab }> = {
  categories: { options: PARENTAL_CATEGORIES, tab: "content" },
  services: { options: APP_SERVICES, tab: "apps" },
  denylist: { tab: "sites" },
  allowlist: { tab: "sites" },
  blocklists: { options: PRIVACY_BLOCKLISTS, tab: "ads" },
  natives: { options: PRIVACY_NATIVES, tab: "ads" },
};
const SWITCH_TABS: Record<SwitchField, SettingsTab> = {
  safeSearch: "content",
  youtubeRestrictedMode: "content",
  blockBypass: "content",
  disguisedTrackers: "ads",
  allowAffiliate: "ads",
};

export interface Change {
  key: string;
  tab: SettingsTab;
  /** «حجب TikTok», «إيقاف حجب TikTok»… */
  text: string;
  /** A protection that is always on, but wasn't on yet: saving turns it on. */
  locked: boolean;
  /** Adds something that would then need the wait to switch off. */
  addsBlock: boolean;
  /** Puts this one thing back as it was saved. */
  undo: (s: EditableSettings) => EditableSettings;
}

function listText(field: ListField, name: string, on: boolean): string {
  if (field === "allowlist") return on ? `السماح بـ ${name}` : `إلغاء السماح بـ ${name}`;
  if (field === "blocklists") return on ? `تشغيل «${name}»` : `إيقاف «${name}»`;
  if (field === "natives") return on ? `منع تتبّع ${name}` : `إيقاف منع تتبّع ${name}`;
  return on ? `حجب ${name}` : `إيقاف حجب ${name}`;
}

export function settingsChanges(saved: EditableSettings, now: EditableSettings): Change[] {
  const out: Change[] = [];

  for (const [field, { options, tab }] of Object.entries(LISTS) as [ListField, (typeof LISTS)[ListField]][]) {
    for (const id of new Set([...now[field], ...saved[field]])) {
      const on = now[field].includes(id);
      if (on === saved[field].includes(id)) continue;
      out.push({
        key: `${field}:${id}`,
        tab,
        text: listText(field, options?.find((o) => o.id === id)?.label ?? id, on),
        locked: field === "categories" ? isLockedCategory(id) : field === "services" && isAlwaysBlockedApp(id),
        addsBlock: on && (field === "categories" || field === "services" || field === "denylist"),
        undo: (s) => ({ ...s, [field]: on ? s[field].filter((x) => x !== id) : [...s[field], id] }),
      });
    }
  }
  for (const [field, tab] of Object.entries(SWITCH_TABS) as [SwitchField, SettingsTab][]) {
    const on = now[field];
    if (on === saved[field]) continue;
    out.push({
      key: field,
      tab,
      text: `${on ? "تشغيل" : "إيقاف"} «${SWITCH_LABELS[field]}»`,
      locked: isLockedControl(field),
      addsBlock: on && tab === "content",
      undo: (s) => ({ ...s, [field]: !on }),
    });
  }
  for (const o of SECURITY_OPTIONS) {
    const on = Boolean(now.security[o.id]);
    if (on === Boolean(saved.security[o.id])) continue;
    out.push({
      key: `security:${o.id}`,
      tab: "safety",
      text: `${on ? "تشغيل" : "إيقاف"} «${o.label}»`,
      locked: isLockedSecurity(o.id),
      addsBlock: on,
      undo: (s) => ({ ...s, security: { ...s.security, [o.id]: !on } }),
    });
  }
  return out;
}
