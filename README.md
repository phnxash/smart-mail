# Smart Mail

My college mail, sorted automatically. Smart Mail reads my SRM University-AP Gmail, puts every new email into the right section within about a minute, and shows it in a fast app that I can install on my laptop, phone and iPad.

## Features

- **Auto-sorting** into Exams & Academics, Opportunities, OTPs & Codes, Other and Junk (Junk is only archived, never deleted). When unsure, mail goes to Other.
- **Smart cards** for opportunities: event, date and time, deadline, venue, cost, team size, prizes, eligibility and the registration link, with a live countdown and "Add to calendar". Anything not in the email shows "Not mentioned".
- **OTP view**: the newest code shown big with a Copy button, hidden after 10 minutes. Codes are never stored and never put in notifications.
- **Notifications** on iPhone/iPad (after Add to Home Screen), Android and desktop, plus an **8 PM daily digest**.
- **3D Mail Galaxy**: each section is a planet and every email is a card orbiting it. New mail flies in as a shooting star.
- Search, filters, star and pin, activity log, dark and light mode, works offline.
- Learns from corrections: move an email once and mail from that sender goes there from then on.

## How it is built

| Part | What it is |
|---|---|
| `app/` | The installable web app (HTML, CSS, JavaScript, service worker). Hosted as a free static site on Render. |
| `backend/` | Google Apps Script running in my own college account: sorts Gmail every minute, stores results in a Google Sheet, sends push notifications. |
| `tests/` | Tests for the sorting rules, smart-card extraction and the notification signing. Run with `node tests/<name>.test.js`. |

The app talks only to my own Apps Script web app, using a long secret key that is saved only on my devices (never in this repository).

## Friends can use it too

Open the app and tap **Sign in with Google**. Pick your SRM account and press **Allow**. That's it: your mail shows up sorted.

The app talks straight to Gmail from your browser with a short-lived Google key (`app/google.js`). Nothing is stored on any server, and your password is only typed on Google's own page. New users show up on the admin's **Members** page, where the admin can block or remove them.

The sorting rules are shared with the backend. After changing `backend/Rules.js` or `backend/Extract.js`, run `node tools/build-web.js` to update `app/rules.js`.

## Security

- No passwords are stored anywhere; Gmail access is granted with Google's own consent screen.
- Every request needs the secret key (compared in constant time).
- Email text is always shown as plain text (no HTML from emails is ever run), only `http(s)` links are allowed, and a strict Content Security Policy is applied.
- Text written to the Google Sheet is protected against formula injection.
- Push notifications carry no data; the device fetches the text itself over HTTPS.
- Only real push services can be registered, so the backend cannot be used to call other sites.

## Cost

Free. Google Apps Script and Render's static hosting are free, and there are no paid APIs.

## Pause or change rules

- **Pause**: Settings → Pause sorting (or run `pause()` in the Apps Script editor).
- **Fix a section**: open the email → "Wrong section?" → pick the right one. Corrections are saved in the "Corrections" tab of the data sheet.
- **Change the rules**: edit the word lists in `backend/Rules.js`, run the tests, then `clasp push`.
