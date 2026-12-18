# Contributing to Smart Mail

Thanks for wanting to help! Smart Mail is a student project, and every kind of help is welcome: ideas, bug reports, sorting rules for your college, design tweaks and code. You don't need to be an expert.

## Suggest an idea or report a bug

- **New feature or idea:** [open a feature request](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=feature_request.yml).
- **Something broken:** [report a bug](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=bug_report.yml).
- **Never paste real emails, OTP codes or Google links** into an issue. Describe them in your own words instead.

## Features I'd love help with

- 🤖 **AI chat assistant** that answers questions about your inbox
- 🏢 **Office mail** and 📬 **personal Gmail** sorting rules
- 🎓 **Your university:** sorting rules and senders for colleges other than SRM AP
- 📅 Calendar view, better date and venue detection, translations

## Run it on your computer

You need [Node.js](https://nodejs.org) and Python (or any static file server). There's nothing to install.

```bash
git clone https://github.com/ashishvegesna-crypto/smart-mail.git
cd smart-mail/app
python -m http.server 8765
```

Open http://localhost:8765 and choose **Try the demo** to use sample mail. No Google account needed.

## Making a change

1. Fork the repo and create a branch: `git checkout -b my-idea`.
2. Make your change. The main files:
   - `app/app.js`: screens and navigation
   - `app/google.js`: Google sign-in and Gmail
   - `app/styles.css`: the look
   - `backend/Rules.js`: **the sorting rules** (the easiest place to start)
   - `backend/Extract.js`: dates, deadlines and venues for the smart cards
3. If you changed `backend/Rules.js` or `backend/Extract.js`, run `node tools/build-web.js` to update `app/rules.js`.
4. Run the tests (they must pass):

   ```bash
   node tests/rules.test.js
   node tests/extract.test.js
   node tests/push.test.js
   ```

5. Add a test for your change if you can, then open a pull request that says what changed and why.

## House rules

- **Privacy first.** Mail is processed on the user's device. Don't send mail content to any server or third-party service without a clear opt-in.
- **Never delete mail.** Junk is only archived.
- **Never store or show OTP codes in notifications.**
- **Keep it free to run.** No paid APIs or services in the default setup.
- **Plain HTML, CSS and JavaScript.** No framework or build step for the app.
- Be kind. Beginners are welcome here.
