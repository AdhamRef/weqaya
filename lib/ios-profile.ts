import { createHash } from "node:crypto";
import { deriveNextDnsEndpoints } from "@/lib/nextdns";

/**
 * The iPhone/iPad equivalent of the Android app: an Apple configuration profile
 * (.mobileconfig) that points the whole device's DNS at the user's NextDNS
 * profile over encrypted DNS (DoH). Installed from Safari in a few taps, it
 * works on Wi‑Fi *and* mobile data — unlike manual Wi‑Fi DNS, which is per
 * network.
 *
 * On an ordinary (unsupervised) iPhone the person can still remove the profile
 * from Settings; `PayloadRemovalDisallowed` and `ProhibitDisablement` only take
 * effect on supervised devices, and are set so they apply where they can.
 */

/** A stable UUID per (profile, purpose), so reinstalling replaces, not duplicates. */
function stableUuid(seed: string): string {
  const h = createHash("sha256").update(seed).digest("hex");
  return [
    h.slice(0, 8),
    h.slice(8, 12),
    "4" + h.slice(13, 16),
    ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16) + h.slice(17, 20),
    h.slice(20, 32),
  ].join("-").toUpperCase();
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** NextDNS ids are short lowercase hex; anything else is refused upstream. */
export function isValidNextDnsId(id: string): boolean {
  return /^[a-z0-9]{4,12}$/.test(id);
}

export function buildIosProfile(nextDnsId: string, label: string): string {
  const { doh } = deriveNextDnsEndpoints(nextDnsId);
  const name = esc(label);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>DNSSettings</key>
      <dict>
        <key>DNSProtocol</key>
        <string>HTTPS</string>
        <key>ServerURL</key>
        <string>${esc(doh)}</string>
      </dict>
      <key>ProhibitDisablement</key>
      <true/>
      <key>PayloadDisplayName</key>
      <string>Weekaya</string>
      <key>PayloadDescription</key>
      <string>يحجب المحتوى الإباحي والضار على هذا الجهاز.</string>
      <key>PayloadIdentifier</key>
      <string>com.weekaya.dns.${nextDnsId}</string>
      <key>PayloadType</key>
      <string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key>
      <string>${stableUuid(`dns:${nextDnsId}`)}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>
  </array>
  <key>PayloadDisplayName</key>
  <string>Weekaya — ${name}</string>
  <key>PayloadDescription</key>
  <string>حماية Weekaya: يحجب المحتوى الإباحي والضار على الواي‑فاي وبيانات الجوّال.</string>
  <key>PayloadOrganization</key>
  <string>Weekaya</string>
  <key>PayloadIdentifier</key>
  <string>com.weekaya.profile.${nextDnsId}</string>
  <key>PayloadRemovalDisallowed</key>
  <true/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${stableUuid(`profile:${nextDnsId}`)}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}
