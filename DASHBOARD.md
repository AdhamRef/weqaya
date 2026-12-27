# Dashboard: design and behaviour

Covers every signed-in page: `/dashboard/*` (people who protect a home) and `/admin/*` (us).
The app's rules in `vpn-app/DESIGN.md` apply here too: same shield, same words, same promises.

## Direction: "safe home, clear desk"
A navy side menu with the faint star lattice frames calm white pages on a cool canvas.
Navy is the frame and the one hero. Everything else is white, quiet and quick to read.

- **User pages answer "is everyone safe?" first.** Then "what do I do now?". Numbers come third.
- **Admin pages answer "who is waiting for me?" first.** Lists of people, then figures.
- One primary button per view. Gold (amber) means "waiting for you". Red is only for deleting, refusing and failures.
- State is words + dot or icon, never colour alone (`Pill`).
- One hero per page at most. No gradient on anything else, no blurred blobs, no icon above every number.
- No card inside a card. Group with space and hairlines.

## Words
Plain warm Arabic, short sentences, no jargon: not «ملف NextDNS», «استعلام», «DNS», «هارت بيت» on user pages.
Counts and dates in Arabic digits (`num`, `fmtDate`, `timeSince`). Phone numbers, site names and codes in Latin, `dir="ltr"`.
Never claim that nobody can see what is browsed: site names are processed by the filtering service.
Nothing invented: every number on a page comes from the data.

## Building
- Shared parts: `components/app-ui/kit.tsx`. Use them before writing new markup.
- Frame: `components/app-shell/app-shell.tsx`. Menu contents: `lib/app-nav.ts`.
- Pinned bars sit on `bottom: var(--app-bottom)` and start after `var(--app-side)`.
- Body text at least `text-sm`, `ink-500` or darker on white. Touch targets at least 44px (`min-h-11`).
- Lists of people are rows that open, not tables that scroll sideways on a phone.
- Every list has an empty state that says why it's empty. A failed load never looks like an empty list.
- Motion: 150–300ms on hover and opening only.
- Works at 360px wide, and with right-to-left layout (`ps/pe/ms/me/inset-s`, never `left/right`).

## The questionnaire
`components/questionnaire/`: `questionnaire.tsx` (state and steps), `parts.tsx`, `steps.tsx`, `plan-panel.tsx`.
- For the person or their home only: self, child, teen, family. Older audience values stay in `lib/types.ts` for existing accounts and older app versions.
- One memorable idea: on wide screens the protection builds up on navy, answer by answer, and every line can be edited.
- We recommend first, then they add. Pornography is always on.
- Only the first question moves on by itself.

## Messages
`/admin/messages` answers what people write in the app's «تواصل معنا» (`lib/messages.ts`). One conversation per account.
Whoever writes, asks for a stop or a deletion, or offers to help from the app (1.12.3 on) says which number to reach them on: their account's, ticked already, or another (`otherPhone` in `lib/phone.ts`). The dashboard's WhatsApp and call buttons use the one they last wrote. People can change their own name, number and password from the app's settings (`lib/account.ts`); a new number or password takes the current password, and the old number stays on the user's page.
A message that arrives while a reply is being written keeps the conversation waiting. Test: `node --test scripts/messages.test.mjs`.

## Journeys and problems
`/admin/journeys` («سجل المشاكل») shows where everyone stands, what stopped them and what would help, the freshest first. A person's page opens with the same, then every problem and the whole timeline.
The words, the kinds and the rules are in `lib/journey.ts`; `lib/journey-log.ts` writes. The server notices starts, stops, refusals, finished steps and wrong passwords by itself; app 1.12.4 also sends the setup steps opened, left unfinished or impossible to open. Only our own steps: never a site, never another app's name. The same thing within a day counts up. Erased with the account.
Test: `node --test scripts/journey.test.mjs`.

## Dangers we stopped
«أخطار أوقفناها» on `/admin`: porn, gambling and scam sites stopped, for everyone together. The rules are in `lib/dangers.ts`. NextDNS's own "blocked" figure is mostly ads, trackers and apps people closed, so never call it dangers. One site opened once is one visit, however many lookups it makes.
Only a number for each day is stored (`DangerDay`): never a person, a protection or a site, and never show how many were one person's. Counted when the page opens (at most every ten minutes) and once a day by `/api/cron/dangers`.
Test: `node --test scripts/dangers.test.mjs`.

## Marketing
`/admin/marketing` («التسويق») shows which links bring people who turn protection on (`lib/marketing.ts`, read by `lib/admin-marketing.ts`). One link for each influencer, post or ad: `weekaya.com/r/<code>`, with a QR code. Its clicks are counted by day, the site remembers it for 90 days, and on Android it opens Google Play once `PLAY_STORE_LIVE=1`, which hands the code to the app (`InstallSource.kt`, Play build only). `app` and `site` are the share buttons' own links.
Judge a link by protected people, not clicks. «بقوا محميين ٧ أيام» counts those who joined at least 7 days ago and whose protection ran 7 days after joining or later. Totals only: never show who came from where.
No ad network pixels and no session recording: a visit to Weqaya is private in itself. Public page views may go to Umami (`components/site-analytics.tsx`, on with `NEXT_PUBLIC_UMAMI_WEBSITE_ID`), without cookies or the address's other values.
Test: `node --test scripts/marketing.test.mjs`.

## One protection for each account
Someone and their protection are one thing: one row in «المستخدمون وحماياتهم», one page. Answering the questions again adds blocks and devices to the protection they have and never makes a second one (`provisionAndLink` in `lib/assessments.ts`). It covers as many devices as they like; a child who needs different blocks gets an account of their own. Pages still show several for the few accounts that got them earlier.
Test: `node --test scripts/one-protection.test.mjs`.

## Devices
`/admin/devices` groups phones by model, most troubled first (`lib/device-stats.ts`). Trouble is a «مشكلة» message, a stop request because something didn't work, protection that stopped by itself, or a day of silence while it should run. The app says which phone it is on when it opens (`/api/mobile/device`), and messages carry it. Test: `node --test scripts/device-stats.test.mjs`.

## Follow-up
`/admin/followup` lists phones whose protection stopped or went silent for a day, and setups left unfinished (`lib/followup.ts`). The team writes by hand on WhatsApp to the account's number, which sign-up asks for as the responsible person's: their own, or the parent's for a child. Messages say only how protection is doing, never a site. «تم التواصل» lasts until protection stops again; for setup, a week. A phone where Android refused the VPN is listed at once with the reason the app gave (`REFUSALS`).
`lib/protected-days.ts` counts the days a protection ran. A stop pauses the count and never takes from it. Test for both: `node --test scripts/followup.test.mjs`.

## Letting someone go
On a person's page (`/admin/users/[id]`) the team can act without a request from the app:
- **Per phone**, «أوقف الحماية واسمح بحذف التطبيق» (`releasePhone` in `lib/reviews.ts`): stops protection and reminders, lifts the lock and the uninstall block. It is stored as an approved stop request, so apps from 1.6 obey it. The account and other phones stay as they are.
- **The account**, «احذف الحساب» (`eraseNow`): deletes it at once and frees all its phones. Never an admin's account.

The phone hears it from its heartbeat, on opening the app, or (from 1.12.1) from the watchdog when protection is down. A phone whose own Private DNS setting points at us keeps filtering until its owner changes that setting; the app tells them. Test: `node --test scripts/reviews.test.mjs`.

## Volunteers
`/admin/volunteers` lists who offered to help, from `/volunteer` on the site or «تطوّع معنا» in the app (`lib/volunteers.ts`, ways in `lib/volunteer-ways.ts`). One row per phone: offering again adds to it and brings it back to «جديد», unless they already help. The app also asks a few quick things (age range, studies or work, hours a week, and optionally gender, city and skills) so we know where each person fits; the website doesn't. The ids are in `lib/volunteer-ways.ts` and the app's `VolunteerQuestions.kt`. Answers are kept only for someone with an account, and a new answer replaces the old one. Someone under 18 is marked, so they get suitable work with their parents' knowledge. Test: `node --test scripts/volunteers.test.mjs`.
