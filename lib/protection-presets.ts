import type { Audience, BlockCategory } from "./types";

/**
 * Age-based protection presets.
 *
 * The whole point for a non-technical parent: don't make them reason about
 * "categories" cold. We infer a safe, sensible starting configuration from WHO
 * they're protecting (the audience/age band) and pre-fill the choices — always
 * editable afterward. Some things are on in EVERY preset because they're never a
 * good idea for anyone we protect: pornography, malware, dating, and VPN/proxy
 * bypass tools (which would otherwise let someone tunnel around the whole
 * filter). Porn is locked on downstream anyway. The rest scales with age.
 *
 * Used by the questionnaire to pre-fill the block step from the chosen audience.
 */
export interface ProtectionPreset {
  key: string;
  /** Short Arabic label shown on a card. */
  label: string;
  /** One-line Arabic description. */
  description: string;
  /** lucide icon name (see components/icon registry). */
  icon: string;
  block: BlockCategory[];
  /** NextDNS app-service ids to block by default (kept empty — categories cover the big ones). */
  apps: string[];
  safeSearch: boolean;
  /** Block VPNs/proxies used to get around the filter. */
  blockBypass: boolean;
}

/**
 * Under ~10 — the widest net: blocks dating and social categories, and on top of
 * that explicitly blocks the individual apps that are most harmful for a young
 * child (short-video, disappearing-message, and stranger-chat apps), since these
 * are the ones a parent most wants gone and shouldn't have to hunt for by hand.
 */
export const PRESET_YOUNG_CHILD: ProtectionPreset = {
  key: "young_child",
  label: "طفل صغير",
  description: "أقل من 10 سنوات — حماية شاملة",
  icon: "Baby",
  block: ["pornography", "malware", "violence", "gambling", "dating", "social"],
  apps: [
    "tiktok",
    "snapchat",
    "instagram",
    "discord",
    "reddit",
    "telegram",
    "twitter",
    "tinder",
    "9gag",
  ],
  safeSearch: true,
  blockBypass: true,
};

/** 10–17 — blocks the clearly harmful, leaves social/gaming to the parent. */
export const PRESET_TEEN: ProtectionPreset = {
  key: "teen",
  label: "مراهق",
  description: "من 10 إلى 17 سنة — حماية متوازنة",
  icon: "GraduationCap",
  block: ["pornography", "malware", "violence", "gambling", "dating"],
  apps: [],
  safeSearch: true,
  blockBypass: true,
};

/** Whole home — a protective baseline that won't disrupt adults. */
export const PRESET_FAMILY: ProtectionPreset = {
  key: "family",
  label: "العائلة كلها",
  description: "حماية أساسية لكل المنزل",
  icon: "Users",
  block: ["pornography", "malware", "gambling", "violence", "dating"],
  apps: [],
  safeSearch: true,
  blockBypass: true,
};

/** Protecting oneself — a personal self-lockout against temptation. */
export const PRESET_SELF: ProtectionPreset = {
  key: "self",
  label: "نفسي",
  description: "التزام شخصي — حماية من الإغراءات",
  icon: "User",
  block: ["pornography", "malware", "gambling", "dating"],
  apps: [],
  safeSearch: true,
  blockBypass: true,
};

/**
 * The starting preset for an audience. Where the audience encodes age we use it;
 * for "someone else / another family" (age unknown) we default to the protective
 * family baseline — safe, and editable.
 */
export function presetForAudience(audience: Audience): ProtectionPreset {
  switch (audience) {
    case "child":
      return PRESET_YOUNG_CHILD;
    case "teen":
      return PRESET_TEEN;
    case "self":
      return PRESET_SELF;
    case "family":
      return PRESET_FAMILY;
    default:
      return PRESET_FAMILY;
  }
}

