# Publishing Weekaya on Google Play

Everything Play Console will ask for, answered to match what the code does.
Re-check this file whenever a permission or data flow changes.

## 0. Two builds: only the `play` one may be uploaded

| | Website (`web`) | Google Play (`play`) |
|---|---|---|
| Filtering, in-app lock, 3-day wait on blocks, locking a block for good | yes | yes |
| Device admin (blocks uninstalling) | yes | **not in the build** |
| Guard (leaves the Settings pages that stop protection) | yes | **not in the build** |
| VPN disconnected in Settings | comes back by itself | stays off, with a notification |

Why: Play's [Malware policy](https://support.google.com/googleplay/android-developer/answer/9888380)
says "Don't use device admin features to block uninstallation", and lists apps that keep
themselves from being stopped. Neither rule excepts adults who ask for it (checked
2026-12-23). The parental-control and enterprise exceptions elsewhere don't describe an
adult protecting themselves, so don't claim them. `PlayBuildTest` fails if either
feature finds its way back in. Never link to the website build from the Play app or listing.

The website build isn't bound by Play's rules, but Play Protect scans it too and uses
similar definitions, so a warning on install remains possible.

On Android 15+ a website install has no guard: Android greys out its switches for apps
installed from a file, and we never tell people to lift that. An install from a store isn't
greyed, so listing the website build in a store that allows device admin would bring the guard
back. Check that store's rules first.

## 0b. The developer account (checked 2026-12-24)

- **It must be an organization account.** Apps that use `VpnService` can't be published
  from a personal one ([account types](https://support.google.com/googleplay/android-developer/answer/13634885)).
- That needs a D-U-N-S number: free, up to 30 days, and the legal name and address must
  match the Google payments profile exactly.

## 1. Build & signing

- Upload the **App Bundle**: `./gradlew :app:bundlePlayRelease` →
  `app/build/outputs/bundle/playRelease/app-play-release.aab` (Play no longer accepts
  APKs for new apps).
- `targetSdk = 36` (Play requirement since 31 Aug 2026). `compileSdk` is still 35;
  move it to 36 with the next AGP upgrade.
- **Play App Signing — choose “Use my own key / export and upload a key from Java
  keystore”** and upload `weqaya-release.jks`. If Google generates a new signing key,
  the Play build and the website APK get different signatures and people can't
  move from one to the other without uninstalling — which the device-admin lock
  makes painful. (Moving a website install to the Play build drops the admin and guard.)
- Bump `versionCode` for every upload.
- Store icon: `store/play-icon-512.png`.

## 2. App content declarations

### VpnService declaration
- **Core functionality:** Local DNS content filter for adult self-control (blocks
  pornography and harmful content on the device). No listed category matches this
  exactly, so approval isn't certain; describe it as it is.
- **How it's used:** A local VpnService routes *only DNS queries* (a single /32 route
  to an in-device address) to the user's own filtering profile over DNS-over-TLS
  (encrypted). The provider keeps the names for 90 days (US). No other traffic enters the tunnel; there is no remote VPN server
  operated by us; traffic is never modified, logged by us, or used for ads.
- The form asks for a video of up to 90 seconds of the VPN in use, and one of the data notice.
- Mention the VPN use in the store description (see §4).

### Foreground service
- Type `systemExempted` on the VpnService (platform-sanctioned for VPN apps). If the
  console asks: "Keeps the user-enabled content filter (VPN) running."

### Sensitive permissions — justifications
| Permission | Why |
|---|---|
| `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` | Core function (continuous filtering) is killed by battery managers on many devices; the user is asked with the system dialog. |
| `RECEIVE_BOOT_COMPLETED` | Restart filtering after reboot. |
| `POST_NOTIFICATIONS` | Tell the user when filtering stopped, and offer «وقفة» after a block (own silent channel). |

No device admin, no usage access, no display over other apps, no accessibility service, no `QUERY_ALL_PACKAGES`, no SMS/contacts/location/storage.

`<queries>` lists only apps that open web links (browsers) and the phone's own Settings, whose
button names the setup guide shows as the phone writes them. It isn't a permission and needs
no declaration. When a site is blocked, the app checks on the phone whether a browser asked,
to decide if «وقفة» should appear. The site's name, the asking app and the decision are not
stored, shown or sent by this check, so it adds nothing to the data safety form.

### Prominent disclosures (already in the app)
- Data: its own page, agreed to by a tap, before anything about the VPN (strings `data_*`).
- VPN: a second page before the system VPN dialog (strings `consent_*`).
- The in-app lock, and that the VPN can always be stopped or the app removed in
  Settings: `lock_disclosure` (Play wording in `src/play`).

### Data safety form
Collected (all encrypted in transit, none sold, none used for ads):
- **Personal info → Name, Phone number** — account management. Required.
- **Web browsing → Web browsing history** — *domain names only*, processed and
  kept 90 days by our service provider NextDNS so it can block. Never shown in the app or
  the dashboard, to a parent or anyone else. App functionality. (Provider = service provider, not "shared".)
  Our server also adds up how many visits to harmful sites were blocked each day, for everyone
  together (`lib/dangers.ts`; also Analytics): daily totals only, no person and no site name.
- **Personal info → Other info** — two things. How they heard about us, if they answer, and the name of our own
  link they installed from (Play install referrer; permission `BIND_GET_INSTALL_REFERRER_SERVICE` comes with
  its library). And for people who volunteer: age range, studies or work, hours a week, and if they answer,
  gender, city and skills. App functionality, Analytics. Optional: the app works fully without them.
- **Messages → Other in-app messages** — what people write to us in «تواصل معنا» and «تطوّع معنا», kept
  with their account so we can answer. App functionality. Optional.
- **App info and performance → Crash logs** — only if the user chooses to send one
  (share sheet). Optional.
- **Device or other IDs** — an app-generated device id for the dashboard's device
  list. App functionality.
- Device name (as set in the phone's settings), model, manufacturer, Android version,
  battery-optimisation state, unfinished setup steps, setup steps opened or left unfinished, why protection could not start, and days protected (sent when the app opens and with the heartbeat) → "Device or other IDs"/"App info" as Play's form words it.
- **Data deletion:** in the app (Settings → حذف الحساب) and at
  **https://www.weekaya.com/account/delete**. No reason needed, no approval: it runs by
  itself after 3 days (daily at `/api/cron/deletions`, or when a phone checks in) and can be
  cancelled until then. Admins can do it sooner, not refuse it.

### Monitoring apps
Weekaya isn't declared with `isMonitoringTool`: it shows nobody which sites were opened, only
whether protection runs and how many times it blocked. Adding a list of sites to any page
would change that, and Play's monitoring rules exclude adults. Google may still see it
differently because parents use it.

### Other forms
- **Target audience:** 18+ (the app is for adults protecting themselves/their family).
  Not designed for children → stays out of the Families program.
- **Ads:** No ads.
- **App access:** give reviewers a test account (phone + password, no code needed) with
  protection *unlocked*. Instructions in English; the account must keep working from any country.
- **Privacy policy URL:** https://www.weekaya.com/privacy

## 3. Server setup the app relies on
- After deploying the schema change: `npx prisma db push` (creates the
  indexes, such as `review_requests`; MongoDB needs no migration otherwise).

## 4. Store listing notes
- Say plainly: "uses Android's VPN service locally to filter adult content via
  DNS; your internet traffic does not pass through our servers."
- Say that stopping from inside the app needs a request we answer, and that the VPN can
  be stopped or the app removed at any time in the phone's settings.
- Don't promise that protection "can't be stopped" or the app "can't be removed".
- Never promise ad blocking: Google forbids it for VPN apps. The `play` build has no ads page
  (`BlockingPage.shown`), and `PlayBuildTest` fails if it returns.
- The listing's pictures start from `StoreShotsTest` (the `play` build's own screens).
