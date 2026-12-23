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

- Lantern gold means "your next step" or sharing. Nothing else.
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
| Share | Only once protected; WhatsApp first |
| Contact us | Write to us, and read the answer in the same place |
| Volunteer | Choose how to help; it arrives in `/admin/volunteers` |

**The questionnaire** is for the person or their home only: self, child, teen, family.
The shield asks on navy; the white sheet below is the answer. The header scrolls away
so the keyboard has room. What we recommend comes first («اخترناها لك»), extras after,
and rows never change places. Pornography is always on: a lock, not a dead switch.

**«تواصل معنا»** is a conversation, answered from `/admin/messages`. A failed send keeps
the text. Say that the answer arrives here, never how soon. The notification never
shows the message itself: a lock screen isn't private.

**Activation event:** protection turned on for the first time.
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
- Coming back is detected. Done → tick, then the next step by itself. Not done → a gentle nudge. Settings no app can read are asked about, never assumed.
- Every step can be skipped; the closing page says honestly what is still open.
- What the guard sees, and that stopping it needs our approval, stays above the button on the pages that grant it.
- The "another DNS" alert needs evidence (`FilterEvidence`), not just an odd setting.
