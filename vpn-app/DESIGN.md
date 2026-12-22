# Weekaya app: design, message and journey

## Who it is for
Egyptian parents and adults who want harmful content off their phones. Many are
not technical, many are on budget phones (360dp wide), some use a large font.

- **Promise:** turn it on once, and your home's phones stay clean.
- **Doubts to answer:** Is it free? Can it see what I browse? Will it keep working?
- **Voice:** warm, plain, honest. Everyday words (موبايلك), Arabic digits, no jargon.
- **Privacy claims:** filtering uses site *names*, which the filtering service
  processes and logs. Never write "we see nothing" or "nothing leaves your phone".

- **Say it before, not after:** the 3-day wait to stop, that the filter runs on
  this phone only, and what Android's dialog will say.
- **Adding a block is instant, removing one waits 3 days** while protection is
  locked, same as stopping it. Before protection has ever been on, nothing waits.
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

**Activation event:** protection turned on for the first time.
**Watch weekly:** sign-up → activation, still protected after 7 days, second device added.

The app has no analytics today. If added, count these events without any browsing
data, and update the privacy policy and Play data-safety form first.

## Before changing a screen
Screens are split into `XScreen` (view model) and `XContent` (plain state), so they
can be rendered without a phone:

```
./gradlew :app:testDebugUnitTest --tests '*ScreenshotTest*'
```

Images land in `app/build/screens`.

## Keeping protection on: the walk-through

`SetupFlow.kt` (pages) and `StepGuides.kt` (what each page shows).

- One system screen per page: why, a drawing of the screen about to open, the taps, one button.
- Gold ring + number = "touch here, in this order". Nothing else in the drawing is gold.
- Coming back is detected. Done → tick, then the next step by itself. Not done → a gentle nudge. Settings no app can read are asked about, never assumed.
- Every step can be skipped; the closing page says honestly what is still open.
- What the guard sees, and that stopping it takes 3 days, stays above the button on the pages that grant it.
- The "another DNS" alert needs evidence (`FilterEvidence`), not just an odd setting.
