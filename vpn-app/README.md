# وقاية — Android companion app

A companion app for [Weqaya](https://weekaya.com). It exists for one reason: to
activate protection on Android phones whose vendors hide, cripple, or omit the
built-in **Private DNS** setting — common on Infinix, Tecno, Oppo, Redmi, and
Realme devices in Egypt. It is **not** a replacement for the website.

The user logs in with their existing Weqaya account, taps one button, and their
device starts forcing DNS to their own NextDNS profile over TLS. That's the
whole product.

---

## The privacy guarantee, and how the code keeps it

**No browsing traffic ever passes through a Weqaya server. There is no server to
pass it through.** This is a structural property of the code, not a policy:

- The app runs a **local** `VpnService` (`WeqayaVpnService`). Android only lets
  an app set the system resolver by holding a VPN interface, so this is the one
  mechanism available — but the tunnel routes a **single `/32`**: the address of
  an in-phone resolver. Every other packet on the device has no route into the
  tunnel and goes straight to the internet, untouched and unseen.
- The only packets the app ever handles are DNS queries. Each is forwarded over
  **DNS-over-TLS** (`DotClient`, RFC 7858) directly to
  `<profile>.dns.nextdns.io`. Weqaya operates no endpoint in that path.
- The backend (`/api/mobile/*`) receives only: your account login, your list of
  profiles, and a device liveness heartbeat. There is no endpoint that *could*
  carry browsing data.

The single most important lines in the codebase are the `addRoute(TUN_DNS, 32)`
call in `WeqayaVpnService.configure()` (which makes the tunnel local) and the
`endpointIdentificationAlgorithm = "HTTPS"` line in `DotClient.connect()` (which
makes the DoT connection un-interceptable). Both are commented at length.

---

## Architecture

Clean Architecture + MVVM, so the domain layer is pure Kotlin and the iOS port
(Network Extension) can reuse its shape.

```
domain/        Pure Kotlin. Models, repository interfaces, the Outcome type.
               No Android, no Retrofit — testable in isolation.
data/
  local/       DataStore + Keystore-encrypted token (SecureStore, WeqayaStore).
  remote/      Retrofit API + the apiCall() status→Outcome chokepoint.
  repository/  Implementations of the domain interfaces.
vpn/           The heart: VpnService, DoT client, IP/UDP packet codec,
               watchdog, boot receiver, Private DNS detector, notifications.
ui/            Jetpack Compose screens + ViewModels, Weqaya-branded theme.
di/            Hilt modules.
```

**Stack:** Kotlin, Jetpack Compose (Material 3), Hilt, Coroutines/Flow, Retrofit
+ OkHttp, kotlinx.serialization, DataStore, WorkManager. `minSdk 24`,
`targetSdk 35`.

### Why certain things are the way they are

- **Heartbeat lives in the service, not WorkManager** — WorkManager's 15-minute
  floor is longer than the server's staleness window, so it could never keep a
  device green. WorkManager runs the *watchdog* instead (restart-if-dead).
- **START_STICKY + WatchdogWorker + BootReceiver** together are what keep
  protection alive on ROMs that kill background services. See each file's header.
- **Private DNS strict mode** genuinely defeats this design (the platform
  overrides our resolver and, with only a /32 routed, its own servers become
  unreachable — DNS breaks device-wide). `PrivateDnsDetector` catches it and the
  home screen explains it rather than letting the user think the app broke their
  phone.

---

## Building

Requires **JDK 17** and the **Android SDK** (API 35, build-tools 35). Open the
`vpn-app/` folder in Android Studio — it will fetch what's missing — or from the
command line:

```bash
cd vpn-app
./gradlew :app:assembleWebRelease   # website APK → app/build/outputs/apk/web/release/app-web-release.apk
./gradlew :app:bundlePlayRelease    # Google Play → app/build/outputs/bundle/playRelease/app-play-release.aab
./gradlew :app:testWebDebugUnitTest :app:testPlayDebugUnitTest
```

Two builds: `web` has the full lock (device admin + guard); `play` leaves both out,
because Google Play forbids them. On Android 15+ a website install has no guard either: Android
locks its switches for apps installed from a file (see `Guard.guardOffered`). See `PLAY_STORE.md` §0 before publishing either.

`local.properties` must point `sdk.dir` at your SDK (Android Studio writes this
for you). It is machine-specific and gitignored.

### Before you ship a release

Two deliberate, informed steps — both are commented where they live:

1. **Certificate pinning** — `NetworkModule.PINS` is **empty**, so release builds
   currently use normal system-CA validation (still TLS, just not pinned). Fill
   in **at least two** SPKI pins (one live, one offline backup key) using the
   `openssl` recipe in that file. A wrong or expired pin bricks every installed
   app until users update — this is why it isn't guessed for you.
2. **Signing** — no release signing config is committed. Add your keystore via
   Android Studio or a `signingConfigs` block; never commit the keystore.

---

## Backend (`/api/mobile/*`)

These route handlers live in the **main Weqaya Next.js app**, not here
(`app/api/mobile/*` and `lib/mobile-auth.ts`, `lib/devices.ts`,
`lib/rate-limit.ts`). A `Device` model was added to `prisma/schema.prisma` — run
`npx prisma generate` and deploy a schema push before these work.

Auth is a **bearer JWT**, deliberately signed with a key *derived from* but not
equal to the web session secret (`lib/mobile-auth.ts`), so a token lifted off a
phone can't be replayed as a web `/admin` cookie and vice-versa.

| Method & path | Auth | Body → Response |
| --- | --- | --- |
| `POST /api/mobile/login` | none | `{phone, password}` → `{token, user}` |
| `GET /api/mobile/profiles` | bearer | → `{user, profiles[]}` — one per provisioned NextDNS profile |
| `POST /api/mobile/heartbeat` | bearer | `{deviceId, nextDnsId, vpnRunning, batteryOptimizationEnabled, androidVersion, manufacturer, model}` → `{ok, nextHeartbeatMs}` |
| `POST /api/mobile/protection-stopped` | bearer | `{deviceId, nextDnsId, reason, …}` → `{ok}` |

Errors are `{error: {code, message}}` — the app branches on the stable `code`;
`message` is Arabic user copy and may change freely. `deviceId` is an
app-generated random id (never a hardware identifier) and is refused if already
claimed by another account.

> The original brief specified a singular `GET /api/mobile/profile`. It's plural
> here because a Weqaya account can hold several NextDNS profiles (one per
> assessment — e.g. yourself *and* a relative), and the app lets you choose which
> one this device protects.
