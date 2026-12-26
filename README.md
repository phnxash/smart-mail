<div align="center">

<img src="app/icons/icon-192.png" width="88" alt="Smart Mail logo">

# Smart Mail

**A mail app for students that does one thing better than Gmail: you never miss a deadline that was in your email.**

[![Tests](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml/badge.svg)](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**[Try the demo (no sign-in)](https://smart-mail-app-n3nd.onrender.com/#tester)** · **[Case study](https://smart-mail-app-n3nd.onrender.com/case-study.html)** · **[Scores](eval/RESULTS.md)** · **[Privacy](https://smart-mail-app-n3nd.onrender.com/privacy.html)**

</div>

<p align="center">
  <img src="docs/images/today-desktop.png" width="70%" alt="Today: what needs you, with deadlines, done and skip buttons, and an Ask box">
  <img src="docs/images/today-phone.png" width="22%" alt="Today on a phone">
</p>

## In 30 seconds

College mail mixes exam timetables, fee deadlines, club events, internships, newsletters and one-time codes, and the deadline is usually one line in the middle of a long notice. Smart Mail reads a student's Gmail **in their browser**, sorts it into five categories with a reason for each, finds the dates that need action, merges "extended" and "postponed" notices into one item, and reminds them. A Mail Assistant answers questions from their mail, links the email behind every fact, and never acts without a tap.

- **Plain JavaScript PWA**: no framework, no CDN, a strict Content-Security-Policy. Installs on phones and laptops.
- **Private by design**: the mail stays in Gmail and in the browser. The small server (Google Apps Script) never stores mail.
- **Measured, not guessed**: scored on 210 hand-labelled, made-up student emails, with a held-back set. CI fails if a score drops more than 2 points.
- **Tested like a product**: 43 unit test files, 56 Playwright browser tests (desktop, phone, accessibility), lint, and the evaluation on every push.
- **Optional Google Calendar sync**: deadlines and your own items go into a "Smart Mail" calendar with reminders, using the narrowest permission (calendar.app.created: only calendars the app makes).

The demo link opens **test mode**: a made-up account with made-up mail. Nothing is sent, and nothing is kept after you close the tab.

## Scores

Measured on **210 made-up but realistic student emails** (exams, fees, internships, extensions, scams, OTPs, Indian date styles, mixed English with Hindi and Telugu; never real people's mail). Split 60% development / 40% held back; rules were never tuned on the held-back part. "Before" is commit `ba2c9dc`. Full tables: [`eval/RESULTS.md`](eval/RESULTS.md).

| Measure | Development: before → after | Held back: before → after |
|---|---|---|
| Deadlines found on the right day | 32/63 → **48/63** | 26/49 → **35/49** |
| Shown dates that are right (precision) | 62% → **86%** | 62% → **80%** |
| Exact time, where the mail gives one | 10/23 → **36/37** | 9/17 → **18/22** |
| Changed deadlines shown as one item with the final date | 0/12 → **9/12** | 0/10 → **6/10** |
| Sorting accuracy | 80.8% | 84.7% |
| Assistant search: right email in the top 5 | 26/29 | 16/19 |
| Trick emails that cannot make the assistant act | 0/22 → **22/22** (0 false alarms on 210 normal emails) | |

Run it yourself: `npm run eval` (development) or `npm run eval -- --final` (held back).

## Architecture

```
 Browser (PWA, plain JS)                                   Google
 ┌──────────────────────────────────────────┐   your sign-in   ┌──────────────┐
 │ sorting rules · date reader · merge      │ ───────────────► │  Gmail API   │  mail stays here
 │ Today · Calendar · reader · compose      │                  └──────────────┘
 │ Mail Assistant + prompt-injection guard  │   counts, crash  ┌──────────────────────────┐
 │ on this device: mail list copy, drafts,  │ ───────────────► │ Apps Script + Sheet      │  members, limits,
 │ calendar items, date fixes, settings     │   reports        │ (no mail stored)         │  announcements
 └──────────────────────────────────────────┘                  └────────────┬─────────────┘
                                                                only when    │
                                                                you ask      ▼
                                                                ┌──────────────────────────┐
                                                                │ AI: Claude or Groq       │
                                                                └──────────────────────────┘
```

| Folder | What is in it |
|---|---|
| `src/app/` | the app's screens, one file per screen or feature (built into `app/app.js`) |
| `app/` | the PWA as served: modules like `format.js`, `guard.js`, `deadlines.js`, `report.js`, `stats.js`, styles, service worker |
| `backend/` | Apps Script: sorting rules (`Rules.js`), date reading (`Extract.js`), members, AI calls, crash reports and counts (`Insights.js`) |
| `eval/` | the labelled dataset, prompt-injection cases and the scorer |
| `tests/`, `tests/browser/` | unit tests and Playwright browser tests |
| `docs/` | the user guide and the backend design (Phase 5, not built) |

## Run it

You need Node.js 20 or newer.

```bash
git clone https://github.com/ashishvegesna-crypto/smart-mail.git
cd smart-mail
npm ci
node tools/serve.js 8765        # then open http://localhost:8765/#tester
```

| Command | What it does |
|---|---|
| `npm test` | every unit test file |
| `npm run test:browser` | Playwright browser tests in test mode (desktop, phone, accessibility) |
| `npm run lint` / `npm run format` | ESLint checks and style fixes |
| `npm run eval` / `npm run eval:check` | the score table / fail if a score drops more than 2 points |
| `npm run build` | build `app/app.js` from `src/app/`, and the browser copy of the rules |

## Privacy and security

- **Mail is not stored on our server.** The browser reads Gmail directly with a short-lived Google key.
- **The AI gets something only when you ask,** and only what the feature needs. One-time codes are hidden first; OTP mail and attachments are never sent.
- **The AI cannot act by itself.** Sending needs Send and then "Yes, send it"; suggested calendar items open a form; a planted "memory" is refused; an address the AI took from an email is flagged.
- **Email HTML is cleaned** (DOMPurify) and shown in a sandboxed frame; no script from an email runs.
- **Crash reports and usage counts carry no mail:** cleaned in the app and again on the server, saved without names or emails, and both can be turned off.
- **Calendar sync touches one calendar only:** the permission is asked for only when you turn sync on, and it covers only the "Smart Mail" calendar the app makes. Events hold the subject, date, sender name and a link back, never the email text.
- **Strict headers:** Content-Security-Policy with no third-party scripts, no framing, HSTS, no referrer.

## What I would do next

- Reminders with the app closed for people who do not use a calendar (web push needs a small server: a privacy trade-off still to decide).
- Run the prompt-injection tests against the real AI (needs an API key).
- Turn more of `src/app/` into real modules, one at a time, like `app/format.js`.
- A free backend (Cloudflare Worker + D1 database) for the campus launch is designed in [`docs/backend-design.md`](docs/backend-design.md): staying signed in, sync across devices and push reminders.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md). Never paste real emails or codes into an issue. MIT licensed.
