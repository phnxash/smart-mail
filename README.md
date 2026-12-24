<div align="center">

<img src="app/icons/icon-192.png" width="88" alt="Smart Mail logo">

# Smart Mail

**Your college inbox, sorted automatically. Free, private, and it installs like an app.**

[![Live app](https://img.shields.io/badge/Live-open%20the%20app-7c3aed?style=for-the-badge)](https://smart-mail-app-n3nd.onrender.com)
[![Tests](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml/badge.svg)](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Stars](https://img.shields.io/github/stars/ashishvegesna-crypto/smart-mail?style=social)](https://github.com/ashishvegesna-crypto/smart-mail/stargazers)

**[Open the app](https://smart-mail-app-n3nd.onrender.com)** · **[User guide](docs/USER_GUIDE.md)** · **[Privacy](https://smart-mail-app-n3nd.onrender.com/privacy.html)** · **[Terms](https://smart-mail-app-n3nd.onrender.com/terms.html)** · **[Suggest a feature](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=feature_request.yml)** · **[Report a bug](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=bug_report.yml)**

</div>

<p align="center">
  <img src="docs/images/home-desktop.png" width="68%" alt="Smart Mail Today page on a laptop, Warm Paper theme">
  <img src="docs/images/card-phone.png" width="25%" alt="Reading an email on a phone">
</p>

College inboxes are a mess: exam notices, hackathons, fee reminders, OTPs and spam all land in one pile, and the important deadline gets buried. **Smart Mail** reads your Gmail and puts every email into the right section: **Courses, Opportunities, People, OTPs & passwords and Everything else**. It pulls out deadlines, shows what needs you today, and puts dates on a calendar. It works on a laptop, phone and iPad.

Built for **SRM University-AP** students: open the link, tap **Sign in with Google**, press **Allow**, done. Your mail stays in Gmail and is sorted **on your own device**. AI help is optional and sends only what a feature needs, when you tap it. The [Privacy Policy](https://smart-mail-app-n3nd.onrender.com/privacy.html) says exactly what is kept and sent.

> **I'm a first-year student building this in the open, and I'm open to suggestions and new features.**
> Have an idea? [Open a feature request](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=feature_request.yml) or [browse open ideas](https://github.com/ashishvegesna-crypto/smart-mail/issues). If Smart Mail helps you, **please give it a star**. It helps other students find it.

## What's coming next

| | Planned feature | |
|---|---|---|
| 🏢 | **Office and work mail** | Sort work inboxes: meetings, approvals, invoices, newsletters |
| 📬 | **Personal Gmail** | Bills, orders, travel, banking alerts, promotions |
| 🎓 | **Every university** | Open Smart Mail to students of any college, not only SRM AP |
| 🔔 | **Notifications for everyone** | Push alerts and the 8 PM daily digest for all users |

Want one of these sooner, or something else? [Tell me](https://github.com/ashishvegesna-crypto/smart-mail/issues/new?template=feature_request.yml), or pick it up yourself. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Features

- **Auto-sorting** into five sections. When the app isn't sure, mail goes to Everything else. Mail is **never deleted**.
- **Smart cards** for opportunities. Each card shows the event, date and time, registration deadline, venue, cost, team size, prizes, eligibility and the registration link, with a live countdown and "Add to calendar". Anything the email doesn't say shows as "Not mentioned".
- **Today**: what needs you (Mark done, Skip, Remind me), the next 14 days, and your courses.
- **OTP view**: the newest code is shown big with a Copy button, then hidden after 10 minutes. Codes are never saved and never put in notifications.
- **Mail Assistant (Ask AI)**: ask your inbox in plain words, like *"What deadlines do I have this week?"* or *"Did the placement cell mail me?"*. It answers from your own mail and shows the emails it used. OTP mail is never sent to the AI, and the AI never sends an email by itself.
- **Ask search**: type what you are looking for (*"deadlines this week"*, *"mails from faculty"*) and get the matching emails. Only the words you type go to the AI; if it is off or busy, a normal search answers.
- **Calendar and reminders**: every deadline and event on one calendar, your own items (once, daily, weekly or monthly), Done per date, and "Remind me" pop-ups while the app is open.
- **Learns from you**: **Move to…** fixes a wrong category for this email only, or for all mail from that sender (new mail from them follows). Undo puts it back.
- **3D Mail Galaxy**: each section is a planet and every email is a card orbiting it.
- Search, filters, star and pin, a Comfortable or Compact mail list, three themes (Warm Paper, Slate Light, Quiet Dark), and offline use.
- **Admin page**: member stats, search, block, unblock, remove, add back, delete, and an announcement banner everyone sees. The main admin can make anyone an admin, with every power, but nobody can block, remove or demote the main admin. Admins just sign in with Google, no special link needed.
- For my own account: **notifications** on phone, iPad and laptop, an **8 PM daily digest**, and sorting around the clock, even when the app is closed.

## Screenshots

<p align="center">
  <img src="docs/images/galaxy-desktop.png" width="64%" alt="3D Mail Galaxy">
  <img src="docs/images/home-phone.png" width="25%" alt="Today on a phone, Quiet Dark theme">
</p>

## User guide

See **[docs/USER_GUIDE.md](docs/USER_GUIDE.md)** for step-by-step help: signing in, installing on iPhone, iPad, Android and laptop, using every section, and turning access off.

## How it works

There are two ways to connect, both free:

| Who | How it connects | What runs where |
|---|---|---|
| **Friends** (any SRM account) | **Sign in with Google**, then press Allow once | The browser talks straight to Gmail with a short-lived Google key (1 hour). Sorting happens in the browser while the app is open. Nothing is stored on a server. |
| **Me** (admin) | A private connect link, saved only on my devices | A Google Apps Script in my account sorts Gmail every minute, keeps results in a Google Sheet, and sends push notifications. |

Both use the same sorting rules (`backend/Rules.js` and `backend/Extract.js`).

### Project layout

| Folder | What's inside |
|---|---|
| `app/` | The installable web app: HTML, CSS, JavaScript and the service worker. Hosted as a free static site on Render. |
| `app/google.js` | "Sign in with Google": sign-in, reading Gmail, sorting in the browser. |
| `app/rules.js` | The sorting rules for the browser. Generated from `backend/`, don't edit by hand. |
| `backend/` | The Google Apps Script for my own account: sorter, API, push notifications, members list. |
| `tests/` | Tests for the sorting rules, smart cards and notification signing. |
| `tools/build-web.js` | Copies the sorting rules into `app/rules.js`. |
| `render.yaml` | Render hosting settings, including the security headers. |

## Development

Requires Node.js. No packages need to be installed.

```bash
node tests/rules.test.js      # sorting rules
node tests/extract.test.js    # smart cards
node tests/push.test.js       # notification signing
node tools/build-web.js       # after changing backend/Rules.js or backend/Extract.js
```

- **Run the app locally:** serve the `app/` folder, for example `python -m http.server 8765` inside `app/`, then open http://localhost:8765.
- **Update the backend:** `clasp push` inside `backend/`, then update the API deployment.
- **Deploy the app:** push to `main`. Render deploys automatically, and GitHub Actions runs the tests on every push.

## Security

- **No passwords anywhere.** People sign in on Google's own page, and the app never sees a password.
- **Friends' mail never leaves their device.** Their Google key lasts 1 hour, stays in their browser, and can be removed any time at myaccount.google.com/permissions.
- **Sign-in is limited to SRM accounts** (the Google app is "Internal" to srmap.edu.in).
- **Sign-in replies are checked.** Each one must carry a random state value, so faked sign-in links are ignored.
- **The admin backend needs a long secret key** on every request, compared in constant time. "Sign out all other devices" replaces the key instantly.
- **Email content is always shown as plain text.** No HTML from emails is ever run, and only `http(s)` links are allowed.
- **Strict security headers:** Content Security Policy, no framing, HSTS, no referrer.
- **Data written to the Google Sheet is protected** against formula injection.
- **Push notifications carry no data.** The device fetches the text itself over HTTPS, and OTP codes are never included.
- **Admin actions are checked on the server.** Each request carries the person's Google key, and the server confirms it with Google before trusting their email. The main admin can't be changed by anyone.
- **Speed limits** on new member sign-ups and public check-ins.

## Uptime

The app is a static site on Render's CDN, so it doesn't sleep or spin down. The admin backend runs on Google Apps Script. Neither needs a server of my own.

## Roadmap

See **[CHANGELOG.md](CHANGELOG.md)** for what's done. Planned next:

- [x] AI chat assistant: "What deadlines do I have this week?" (the Mail Assistant)
- [x] Calendar view for deadlines and events
- [ ] Office and work mail sorting
- [ ] Personal Gmail sorting (bills, orders, travel, banking)
- [ ] Open to students of every university, not only SRM AP
- [ ] Notifications and the 8 PM daily digest for everyone
- [ ] Sorting in the background, even when the app is closed
- [ ] Better smart cards (more date formats, venue detection)

## Contributing

Suggestions, bug reports and pull requests are all welcome, and beginners too: this is a student project. Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**. Good first ideas: new sorting rules for your college, better date detection, translations, and UI polish.

## Cost

Free: Google Apps Script, Gmail API and Render static hosting, with no paid APIs.

## License

[MIT](LICENSE): free to use, change and share.

---

<div align="center">

Made by **[Vegesna Ashish](https://github.com/ashishvegesna-crypto)**, B.Tech CSE, SRM University-AP.
If Smart Mail saved you from a missed deadline, **⭐ star the repo** and share it with a friend.

</div>
