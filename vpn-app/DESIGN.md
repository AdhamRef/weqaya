# Weekaya app: design, message and journey

## Who it is for
Egyptian parents and adults who want harmful content off their phones. Many are
not technical, many are on budget phones (360dp wide), some use a large font.

- **Promise:** turn it on once, and your home's phones stay clean.
- **Doubts to answer:** Is it free? Can it see what I browse? Will it keep working?
- **Voice:** warm, plain, honest. Everyday words (موبايلك), Arabic digits, no jargon.
- **Privacy claims:** filtering uses site *names*, which the filtering service
  processes and logs. Never write "we see nothing" or "nothing leaves your phone".

- **Say it before, not after:** that stopping needs a request we approve, that the filter runs on
  this phone only, and what Android's dialog will say.
- **Adding a block is instant, removing one waits 3 days** while protection is
  locked. Before protection has ever been on, nothing waits.
  The server keeps the requests and the clock (`lib/block-requests.ts`), so every phone
  and the website share one wait. A finished wait can be confirmed for 3 days, then runs out.
- **Locks belong to the person** (`samePerson` in `lib/block-locks.ts`): they hold in every
  protection made for the same one, and never touch another child's or the parent's own.
- **Two audiences, always:** young people protecting themselves and parents protecting
  children. Every feature and every line has to work for both.
- **A block can be locked for good** («القفل النهائي», `LockForGood.kt`). Nothing is chosen
  for them, and they tick that they can't undo it. The server enforces it; only an admin
  opens it, by switching it off in the protection's settings on the dashboard. The way to
  ask is «تواصل معنا», with the first line already written.
- **X, Reddit and the like are blocked for everyone** (`ALWAYS_BLOCKED_APPS`, in the app and
  in `lib/nextdns.ts`): shown first, as tiles with a padlock instead of a choice. An app
  someone locked for good has the same padlock.
- **Apps are shown by their own logo**, from our site (`/api/app-icon`, `AppIcons.kt`), so no
  phone tells a third party what it blocks. No logo to be had: the name alone.
- **Stopping protection, removing the app and deleting the account are requests.** The
  person says why, we answer from `/admin/reviews`, the phone applies it by itself
  (`RequestCenter.kt`) and tells them. Never promise how long an answer takes.
- **The devices tab is a guide**, open at any time. It never marks a device as set up.
- Offer only what a phone really enforces. "Violence" is on the website but has no
  filter category, so the app leaves it out.

## Look: "safe home"
Navy → teal hero with a faint eight-point star lattice, white cards on a cool
canvas, Almarai type. The logo's shield is the app's face: it winks when
protection is on, sleeps when off, and worries when something broke.

**The logo is never redesigned.** White shield, mint-to-navy rim, one eye, a wink, a
small smile (`public/weqaya_logo.png`). It comes alive only by moving: it floats,
breathes, blinks, looks around, opens the winking eye for a moment, and laughs when
tapped. `Mascot.kt` and the site's `components/ui/shield-face.tsx` draw the same shapes.
On «هذه الصفحة مقفلة» (`ui/guard/GuardCard.kt`, website build only) both eyes follow the finger
and its halo breathes with «خذ نفسًا عميقًا», under the icon's own night sky. «رجوع» never scrolls away.
The launcher icon is that logo in a quiet night sky (`ic_launcher_*.xml`; the store
picture is `store/play-icon-512.png`). Calm and grown-up, never cartoonish.

- Feelings: a greeting and short dhikr by time of day (`Greeting.kt`), a kind line when
  the shield is tapped, and a small burst with a light buzz when a step is done.
- Lantern gold means "your next step". Nothing else; sharing and volunteering are night blue and mint.
- One primary button per screen.
- Red is only for stopping, deleting and failures.
- State is always face + words + icon, never colour alone.
- Tokens live in `ui/theme`, shared pieces in `ui/components`.

## Journey

| Step | The screen's one job |
|---|---|
| Welcome | Tap "Start" |
| Questions | Build a protection worth keeping; account comes last |
| Home, off | One button: turn protection on |
| Consent | Explain Android's VPN dialog before it appears |
| Home, on | **Activation.** Celebrate, then ask for notifications |
| Next step card | One task at a time that keeps protection alive |
| Devices | Protect the rest of the house |
| Share | Only once protected; one button, «شارك وقاية الآن»: someone needs it and doesn't know it exists, and the hadith on the reward for telling them. The Play build's message never says it blocks ads |
| «وقفة» | A calm minute after a block, then put the phone down |
| Contact us | Write to us, and read the answer in the same place |
| Volunteer | Three short pages: how to help (or their own way), about them (age range, studies or work), then hours a week and skills. Only what we need to place them is required; the rest says «اختياري». It arrives in `/admin/volunteers` |

**The questionnaire** is for the person or their home only: self, child, teen, family.
The shield asks on navy; the white sheet below is the answer. The header scrolls away
so the keyboard has room. What we recommend comes first («اخترناها لك»), extras after,
and rows never change places. Pornography is always on: a lock, not a dead switch.

**«تواصل معنا»** is a conversation, answered from `/admin/messages`. A failed send keeps
the text. Say that the answer arrives here, never how soon. The notification never
shows the message itself: a lock screen isn't private.

**«وقفة»** follows a blocked adult page: a silent notification, then one calm page
(`PauseRules.kt`, `ui/pause`). It says something was blocked, never what, and never "you
tried": it may reach a child who opened a wrong link. No timer, no count, no question.
At most once in 10 minutes, and only when a browser asked; where Android can't say who
asked, only for the best-known sites. The du'a is quoted from Sahih Muslim (2721); never reword it.

**Activation event:** protection turned on for the first time.
**Notifications** say what happened first, then a warm Islamic line; never blame, never what was
blocked. «جمعة مباركة» comes silently each Friday between 9 and 16, on the weekly channel.

**Watch weekly:** sign-up → activation, still protected after 7 days, second device added.

The app has no analytics today. If added, count these events without any browsing
data, and update the privacy policy and Play data-safety form first.

## Before changing a screen
Screens are split into `XScreen` (view model) and `XContent` (plain state), so they
can be rendered without a phone:

```
./gradlew :app:testWebDebugUnitTest --tests '*ScreenshotTest*'
```

Images land in `app/build/screens`.

## Keeping protection on: the walk-through

`SetupFlow.kt` (pages) and `StepGuides.kt` (what each page shows).

- One system screen per page: why, a drawing of the screen about to open, the taps, one button.
- Gold ring + number = "touch here, in this order". Nothing else in the drawing is gold.
- **Never ask anyone to allow Android's "restricted settings".** The page that does it also
  removes and stops the app. Where Android would grey out the guard's switches (15+, installed
  from a file) the guard isn't part of the setup at all (`Guard.guardOffered`); the uninstall
  lock, the screen going off when it's being removed, and always-on VPN carry it.
- Our words are Arabic; a button's name is written as the phone writes it, Arabic or English
  (`PhoneLabels.kt`, read from the phone's own Settings when possible).
- A switch turned on brings them back to the app by itself, where Android allows it.
- Coming back is detected. Done → tick, then the next step by itself. Not done → a gentle nudge. Settings no app can read are asked about, never assumed.
- Most important first (`StepId`). The essential ones (no removing, no stopping from Settings,
  always on) have no "skip" until they were tried once: some phones can't do one, and nobody
  may be stuck. The app opens on them again on later visits (`remind`), and a notification
  comes at most once a day. The hero says "locked" only once they're done.
- The button always leads somewhere: the maker's page, else the battery list, else the app's own
  page, else Settings (`openFirst`, `OemPowerManager.autoStartScreens`). If nothing opens at all,
  the page says so with help and "later". A step no app can read always has a way past it too.
- The other steps can be skipped; the closing page says honestly what is still open.
- What the guard sees, and that stopping it needs our approval, stays above the button on the pages that grant it.
- The "another DNS" alert needs evidence (`FilterEvidence`), not just an odd setting.
