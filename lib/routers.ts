import type { RouterType } from "./types";
import { ROUTER_TYPE_LABELS } from "./types";

/**
 * Home-router profiles per Egyptian ISP.
 *
 * The three providers ship different routers with different admin panels, so the
 * DNS setup path genuinely differs. This module holds the *pure* pieces the UI
 * and the guide builder need: the provider's brand (label + logo for the picker)
 * and the router-specific facts (gateway, default login, where DNS lives, the
 * typical models) that `guides.ts` weaves into a tailored router guide.
 *
 * Steps here are intentionally at the level a non-technical person can follow;
 * exact wording per firmware can be tuned later from admin, and every guide keeps
 * the "contact us" escape hatch for panels that differ.
 */
export interface RouterProfile {
  type: RouterType;
  /** Arabic ISP label (matches ROUTER_TYPE_LABELS). */
  label: string;
  /** Brand logo shown in the picker (favicon service, like the apps step). */
  img: string;
  /** The router's admin address. */
  gateway: string;
  /** Alternative address to try if the gateway doesn't open. */
  gatewayAlt: string;
  /** Default login hint (username / password) for this ISP's routers. */
  login: string;
  /** Where the DNS fields live in this router's menu. */
  dnsLocation: string;
  /** Typical router models this ISP hands out — helps the person recognize theirs. */
  models: string;
}

/**
 * The DNS the router always uses: Cloudflare for Families (the "family" tier at
 * 1.1.1.3 / 1.0.0.3 blocks malware *and* adult content). It works over plain
 * IPv4, so it protects the whole home even on the IPv4-only networks common in
 * Egypt — unlike a personal NextDNS profile, which needs the dedicated IPv6 pair
 * to bind and can't apply on a router without IPv6.
 *
 * This is why the router is a whole-home *extra layer*, not a replacement for the
 * per-device NextDNS profile: it filters the harmful/adult stuff for everyone,
 * but the advanced, customized options (blocking specific apps, custom lists,
 * safe search) live on the personal devices.
 */
export const CLOUDFLARE_FAMILY_DNS = {
  primary: "1.1.1.3",
  secondary: "1.0.0.3",
} as const;

/** Favicon-based logo (same convention as the NextDNS app picker). */
const logo = (domain: string) =>
  `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;

export const ROUTER_PROFILES: Record<RouterType, RouterProfile> = {
  we: {
    type: "we",
    label: ROUTER_TYPE_LABELS.we,
    img: logo("te.eg"),
    gateway: "192.168.1.1",
    gatewayAlt: "192.168.1.254",
    login: "غالبًا admin كاسم مستخدم و admin ككلمة مرور (أو المكتوبة على ملصق الراوتر).",
    dnsLocation:
      "من القائمة افتح (Network) ثم (WAN)، أو (Local Network) ← (LAN) ← (DHCP Server)، وابحث عن خانتَي (DNS Server).",
    models: "راوترات WE غالبًا من نوع ZTE (مثل ZXHN H168N / H188A) أو Huawei.",
  },
  vodafone: {
    type: "vodafone",
    label: ROUTER_TYPE_LABELS.vodafone,
    img: logo("vodafone.com.eg"),
    gateway: "192.168.1.1",
    gatewayAlt: "192.168.0.1",
    login: "غالبًا admin / admin، أو user / user (أو المكتوبة على ملصق الراوتر).",
    dnsLocation:
      "افتح (Advanced) ثم (Network) ← (WAN)، أو (DHCP)، وابحث عن خانتَي (DNS Server).",
    models: "راوترات فودافون غالبًا Huawei (مثل H500-s / HG series) أو ZTE.",
  },
  orange: {
    type: "orange",
    label: ROUTER_TYPE_LABELS.orange,
    img: logo("orange.eg"),
    gateway: "192.168.1.1",
    gatewayAlt: "192.168.1.254",
    login: "غالبًا admin / admin (أو المكتوبة على ملصق الراوتر).",
    dnsLocation:
      "افتح (Advanced / الإعدادات المتقدمة) ثم (WAN) أو (DHCP Server)، وابحث عن خانتَي (DNS Server).",
    models: "راوترات أورنج غالبًا من نوع ZTE أو Technicolor أو Huawei.",
  },
};

/** All profiles as a list, for the picker UI. */
export const ROUTER_PROFILE_LIST: RouterProfile[] =
  Object.values(ROUTER_PROFILES);
