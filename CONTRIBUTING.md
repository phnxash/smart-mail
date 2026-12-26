# Contributing to Smart Mail

Thanks for wanting to help! Smart Mail is a student project, and every kind of help is welcome: ideas, bug reports, sorting rules for your college, design tweaks and code. You don't need to be an expert.

## Suggest an idea or report a bug

- **New feature or idea:** [open a feature request](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=feature_request.yml).
- **Something broken:** [report a bug](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=bug_report.yml).
- **Never paste real emails, OTP codes or Google links** into an issue. Describe them in your own words instead.

## Features I'd love help with

- 🎯 **Dates the app misses or gets wrong:** write a made-up email that shows it, as a test
- 🗑️ **Better junk detection:** the weakest score today (see `eval/RESULTS.md`)
- 🎓 **Your university:** sorting rules and senders for colleges other than SRM AP
- 🌏 Hindi and Telugu: more words the rules should know, and a translated app
- 🔄 The same done marks and calendar items on phone and laptop

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/ashishvegesna-crypto/smart-mail.git
cd smart-mail
npm ci
node tools/serve.js 8765
```

Open http://localhost:8765/#tester for test mode: a made-up account with made-up mail. Nothing goes to Gmail
or the server. `tools/serve.js` sends the same security headers as the live site, so you see what would be blocked.

## Commands

| Command | What it does |
|---|---|
| `npm test` | every unit test file in `tests/` |
| `npm run test:browser` | the browser tests in `tests/browser/` (Playwright, test mode, desktop and phone, accessibility) |
| `npm run lint` | ESLint: mistakes and code style |
| `npm run format` | fixes the code style ESLint can fix |
| `npm run eval` | the score table on the made-up emails (`--final` for the held-back part) |
| `npm run eval:check` | fails if a score drops more than 2 points below `eval/baseline.json` |
| `npm run build` | builds `app/app.js` from `src/app/`, and the browser copies of the backend rules |
| `npm run check` | all of the above that CI runs |

## Making a change

1. Fork the repo and create a branch: `git checkout -b my-idea`.
2. Make your change. The main files:
   - `src/app/*.js`: screens and navigation, one file per screen (built into `app/app.js`; never edit that file)
   - `app/google.js`: Google sign-in and Gmail
   - `app/redesign.css` and `app/styles.css`: the look
   - `backend/Rules.js`: **the sorting rules** (the easiest place to start)
   - `backend/Extract.js`: dates, deadlines and venues
   - `worker/src/`: the server (TypeScript, a Cloudflare Worker with a D1 database)
3. Run `npm run build`, then `npm run check`. Everything must pass.
4. Add a test for your change, then open a pull request that says what changed and why.

## House rules

- **Privacy first.** Mail is processed on the user's device. Don't send mail content to any server or third-party service without a clear opt-in.
- **Never delete mail.** Junk is only archived.
- **Never store or show OTP codes in notifications.**
- **Keep it free to run.** No paid APIs or services in the default setup.
- **Plain HTML, CSS and JavaScript.** No framework and no CDN. The only build step joins `src/app/` into `app/app.js`.
- Be kind. Beginners are welcome here.
