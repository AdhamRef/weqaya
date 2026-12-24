import type { Answers, Device } from "./types";
import { ALL_DEVICES, orderedGuides, type DeviceGuide, type GuideDevice } from "./guides";
import { needsNextDns, deriveNextDnsEndpoints } from "./nextdns";
import { getProfileSetup } from "./nextdns-api";
import { CLOUDFLARE_FAMILY_DNS } from "./routers";
import { PROVIDERS } from "./providers";

/**
 * The full set of setup guides for one protection — SERVER ONLY (reads the
 * profile's real addresses from the NextDNS API).
 *
 * Every device we support is included, not just the ones picked in the
 * questionnaire: people buy a new laptop, or want to cover the TV via the
 * router later, and the "تركيب" page must not hide those paths. Picked devices
 * are flagged `chosen` and come first.
 *
 * Shared by the web activation page and the mobile app's guide endpoint, so the
 * two can never show different steps or different numbers.
 */
export async function buildSetupGuides(answers: Answers): Promise<DeviceGuide[]> {
  const useNextDns = needsNextDns(answers.block) && !!answers.nextDnsId;
  const nextDnsId = useNextDns ? answers.nextDnsId! : null;

  // NextDNS is the per-device engine: personal devices bind to the profile. The
  // router is excluded — it can't bind the profile without IPv6 (rare on
  // Egyptian home networks), so it uses the IPv4-only family resolver instead.
  const nextDnsDevices = useNextDns ? ALL_DEVICES.filter((d): d is Device => d !== "router" && d !== "tv") : [];

  const endpoints = nextDnsId ? deriveNextDnsEndpoints(nextDnsId) : null;
  // The profile's own IPv4 pair (e.g. 45.90.28.181) only exists in the API —
  // the derived generic 45.90.28.0 is just a fallback for when it's unreachable.
  const setup = nextDnsId ? await getProfileSetup(nextDnsId).catch(() => null) : null;
  const ipv4 = setup?.ipv4 ?? endpoints?.ipv4;
  const ipv6 = setup?.ipv6 ?? endpoints?.ipv6;
  const linkIp = setup?.linkIpUrl ?? null;
  const nextdns = PROVIDERS[0];

  const chosen = new Set<GuideDevice>(answers.devices);
  const guides = orderedGuides(ALL_DEVICES, answers.deviceLanguages, {
    windowsVersion: answers.windowsVersion,
    routerType: answers.routerType,
    nextDnsDevices,
  }).map((g): DeviceGuide => {
    const values: Record<string, string> =
      // The router always points at the family resolver (IPv4-only), a
      // whole-home extra layer independent of the personal NextDNS profile.
      // So does the TV, for the reason given at TV_GUIDE.
      g.device === "router" || g.device === "tv"
        ? {
            primary: CLOUDFLARE_FAMILY_DNS.primary,
            secondary: CLOUDFLARE_FAMILY_DNS.secondary,
            // Only the profile's real pair can be linked, never the derived fallback.
            ...(g.device === "tv" && setup?.ipv4 && linkIp ? { profile1: setup.ipv4[0], profile2: setup.ipv4[1], linkIp } : {}),
          }
        : g.nextDns && endpoints && ipv4 && ipv6
          ? {
              id: endpoints.id,
              dot: endpoints.dot,
              doh: endpoints.doh,
              appUrl: endpoints.appUrl,
              primary: ipv4[0],
              secondary: ipv4[1],
              primary6: ipv6[0],
              secondary6: ipv6[1],
              ...(linkIp ? { linkIp } : {}),
            }
          : {
              primary: nextdns.ipv4[0],
              secondary: nextdns.ipv4[1],
              doh: nextdns.doh ?? nextdns.ipv4[0],
            };

    // A tip that points at the link-IP URL is useless without one — drop it
    // rather than render the bare token.
    const troubleshooting = values.linkIp
      ? g.troubleshooting
      : g.troubleshooting.filter((t) => !t.a.includes("{{linkIp}}"));

    return { ...g, values, troubleshooting, chosen: chosen.has(g.device) };
  });

  // Picked devices first (keeping the catalog order within each group).
  return [...guides.filter((g) => g.chosen), ...guides.filter((g) => !g.chosen)];
}

/** Whether the profile we'd auto-detect activation on exists for these answers. */
export function detectableProfileId(answers: Answers): string | null {
  return needsNextDns(answers.block) && answers.nextDnsId ? answers.nextDnsId : null;
}
