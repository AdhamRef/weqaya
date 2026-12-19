# Publishing Weekaya on Google Play

Everything Play Console will ask for, answered to match what the code does.
Re-check this file whenever a permission or data flow changes.

## 1. Build & signing

- Upload the **App Bundle**: `./gradlew :app:bundleRelease` →
  `app/build/outputs/bundle/release/app-release.aab` (Play no longer accepts APKs
  for new apps).
- `targetSdk = 36` (Play requirement since 31 Aug 2026). `compileSdk` is still 35;
  move it to 36 with the next AGP upgrade.
- **Play App Signing — choose “Use my own key / export and upload a key from Java
  keystore”** and upload `weqaya-release.jks`. If Google generates a new signing key,
  the Play build and the website APK get different signatures and people can't
  move from one to the other without uninstalling — which the device-admin lock
  makes painful.
- Bump `versionCode` for every upload.

## 2. App content declarations

### VpnService declaration
- **Core functionality:** Parental control / content filtering (blocking pornography
  and harmful content on the device).
- **How it's used:** A local VpnService routes *only DNS queries* (a single /32 route
  to an in-device address) to the user's own filtering profile over DNS-over-TLS
  (encrypted). No other traffic enters the tunnel; there is no remote VPN server
  operated by us; traffic is never modified, logged by us, or used for ads.
- Mention the VPN use in the store description (see §4).

### Foreground service
- Type `systemExempted` on the VpnService (platform-sanctioned for VPN apps). If the
  console asks: "Keeps the user-enabled content filter (VPN) running."

### Sensitive permissions — justifications
| Permission | Why |
|---|---|
| `PACKAGE_USAGE_STATS` (usage access, user-granted) | Optional "guard": detects when a system screen that would switch filtering off (VPN settings, device admin, the guard's own permission pages) or a filter-bypass app is in front, and covers it. Package/screen names stay on the device. |
| `SYSTEM_ALERT_WINDOW` | Shows the guard's cover card and the "protection stopped — turn back on" card. |
| `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` | Core function (continuous filtering) is killed by battery managers on many devices; the user is asked with the system dialog. |
| `RECEIVE_BOOT_COMPLETED` | Restart filtering after reboot. |
| `POST_NOTIFICATIONS` | Tell the user when filtering stopped. |
| Device admin (no policies) | Optional, user-enabled: blocks uninstall during a self-chosen commitment; released from inside the app after a 72-hour wait. Fully disclosed before activation. |

No accessibility service, no `QUERY_ALL_PACKAGES`, no SMS/contacts/location/storage.

### Prominent disclosures (already in the app)
- VPN: consent screen before the system VPN dialog (strings `consent_*`, `trust_*`).
- Usage access + overlay: `guard_disclosure` in the guard setup dialog, shown before
  the user is sent to Settings.
- Device admin: `admin_explanation` on the system activation screen.

### Data safety form
Collected (all encrypted in transit, none sold, none used for ads):
- **Personal info → Name, Phone number** — account management. Required.
- **Web browsing → Web browsing history** — *domain names only*, logged by our
  service provider NextDNS for the account owner's protection reports. App
  functionality. (Provider = service provider, not "shared".)
- **App info and performance → Crash logs** — only if the user chooses to send one
  (share sheet). Optional.
- **Device or other IDs** — an app-generated device id for the dashboard's device
  list. App functionality.
- Device model, manufacturer, Android version, battery-optimisation state (sent with
  the heartbeat) → "Device or other IDs"/"App info" as Play's form words it.
- Usage access data is **not collected** (never leaves the device).
- **Data deletion:** users can request deletion in the app (Settings → حذف الحساب)
  and at **https://www.weekaya.com/account/delete**. Deleted after a 3-day waiting
  period that the user can cancel.

### Other forms
- **Target audience:** 18+ (the app is for adults protecting themselves/their family).
  Not designed for children → stays out of the Families program.
- **Ads:** No ads.
- **App access:** give reviewers a test account (phone + password) with protection
  *unlocked*, and note that the device-admin/guard steps are optional.
- **Privacy policy URL:** https://www.weekaya.com/privacy

## 3. Server setup the app relies on
- Vercel env var **`CRON_SECRET`** (any long random string) — enables the daily
  account-deletion sweep (`vercel.json`). Without it deletions only happen when the
  user finishes them on the web page.
- After deploying the schema change: `npx prisma db push` (creates the
  `allowlist_requests` index; MongoDB needs no migration otherwise).

## 4. Store listing notes
- Say plainly: "uses Android's VPN service locally to filter adult content via
  DNS; your internet traffic does not pass through our servers."
- Describe the optional anti-uninstall lock and the 72-hour release, so reviewers
  and users aren't surprised by it.
