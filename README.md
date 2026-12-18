# Smart Mail

[![Tests](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml/badge.svg)](https://github.com/ashishvegesna-crypto/smart-mail/actions/workflows/test.yml)

**Live app: https://smart-mail-app-n3nd.onrender.com**

My college mail, sorted automatically. Smart Mail reads SRM University-AP Gmail and puts every email into the right section: Exams & Academics, Opportunities, OTPs & Codes, Other and Junk. It works as an app on a laptop, phone and iPad, and it's free.

My friends use it too: they open the link, tap **Sign in with Google**, press **Allow**, and their mail shows up sorted.

## Features

- **Auto-sorting** into five sections. When the app isn't sure, mail goes to Other. Junk is only archived (taken out of the inbox), **never deleted**.
- **Smart cards** for opportunities. Each card shows the event, date and time, registration deadline, venue, cost, team size, prizes, eligibility and the registration link, with a live countdown and "Add to calendar". Anything the email doesn't say shows as "Not mentioned".
- **Upcoming deadlines** on the Home page, nearest first.
- **OTP view**: the newest code is shown big with a Copy button, then hidden after 10 minutes. Codes are never saved and never put in notifications.
- **Learns from you**: move an email once and mail from that sender goes there from then on.
- **3D Mail Galaxy**: each section is a planet and every email is a card orbiting it.
- Search, filters, star and pin, activity log (what was sorted and why), dark and light mode, and offline use.
- **Admin page**: member stats, search, block, unblock, remove, add back, delete, and an announcement banner everyone sees. The main admin can make anyone an admin, with every power, but nobody can block, remove or demote the main admin. Admins just sign in with Google, no special link needed.
- For my own account: **notifications** on phone, iPad and laptop, an **8 PM daily digest**, and sorting around the clock, even when the app is closed.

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

- [ ] Notifications for friends (Sign in with Google accounts)
- [ ] 8 PM daily digest for friends
- [ ] Sorting in the background for friends, even when the app is closed
- [ ] AI chat assistant: "What deadlines do I have this week?"
- [ ] Better smart cards (more date formats, venue detection)
- [ ] Calendar view for deadlines and events

## Cost

Free: Google Apps Script, Gmail API and Render static hosting, with no paid APIs.
