# Backend design v2: Cloudflare, free

> **Built (26 December 2026).** The members list, admin, counts and reports run on the Worker; Render passes `/api/` on
> to it, so the app kept its address. Not built yet: staying signed in, sync across devices, push reminders.
>
> **How many people can it hold?** `tests/load.test.js` runs 1,000 students joining within ten minutes and then
> using the app all day (6 opens each): nobody is refused, 13% of the free daily requests and 33% of the free daily
> rows written. It checks the logic and the limits, not Cloudflare's speed. Other limits: Gmail lets one person use
> 6,000 units a minute, so a new account's first 400 emails come in over about 6 minutes, newest first; Render's free
> plan includes 5 GB a month (about 0.8 MB for each new device, about 0.1 MB for each device at each release); the AI
> is capped at 600 questions a day for everyone together, and the AI provider's free plan may allow fewer.

## The plan as it was written

Status: **waiting for a yes.** This replaces the December plan (Node + PostgreSQL, about $7–25 a month), which I advised against because of the bill and the low number of users. Two things changed: the goal is now a campus launch with thousands of students, and the rule is that everything must be free. Free-tier numbers below are from Cloudflare's public pages as I know them; check them before relying on them.

## Why a new backend at all

Apps Script with a Google Sheet as the database will not hold a launch. It handles about 30 requests at a time, has daily quotas, and Sheets get slow and lock when many people write at once. Students will also expect three things the current setup can't do: **staying signed in**, **the same items on phone and laptop**, and **reminders when the app is closed**.

## The design

```
                 one site: smart-mail.<you>.workers.dev
Browser (same PWA) ──HTTPS──> Cloudflare Worker ──> D1 (SQLite database)
      │                         │   ├─ serves the app's files (free, unlimited)
      │                         │   ├─ /api/*   members, sign-ins, announcements, audit, reports, stats, survey, metrics
      │                         │   ├─ /auth/*  sign-in that lasts (code flow, locked cookie)
      │                         │   └─ cron     push reminders (later step)
      └── Gmail API, straight from the browser, as now. Mail never goes through the Worker.
Apps Script stays for: the owner's private-link sorting (every minute) and the AI calls, until a later step.
```

- **Code:** TypeScript, one Worker, about 12 routes, a schema check on every request body, the same tests-first rule and CI as the app.
- **Database (D1):** `members`, `sign_ins`, `announcements`, `audit_log`, `error_reports`, `daily_counts(day, user_hash, …)`, `survey`. No table or column can hold mail. Numbered migrations (`migrations/0001_init.sql`, …); D1 keeps 30 days of point-in-time restore.
- **Free limits (Workers free plan):** 100,000 API requests a day (static files don't count), D1 5 GB and 5 million row reads / 100,000 writes a day. A few thousand daily users fit with room to spare.

## The one big decision: the app moves to the Worker's address

Staying signed in safely means the long-lived Google key (refresh token) lives in an **encrypted, `HttpOnly`, `SameSite=Strict` cookie**. Page scripts can't read it, and the server stores nothing per user. Browsers only send such a cookie to the **same site**. The app is on `onrender.com`; a Worker is on `workers.dev`, a different site. Safari blocks that kind of cookie, and Chrome is moving the same way. So the app's files move to the Worker too, and the address becomes something like `smart-mail.<you>.workers.dev` (free; a custom domain would cost about $10 a year).

- The Render address keeps working as a redirect to the new one, so old links and installed apps find their way.
- **Do this before printing posters**: the QR code and link preview are remade for the new address (one command, `node tools/make-launch-images.js`).

The alternative is keeping Render and putting the encrypted key in the page's storage instead of a cookie. It needs no move, but a script injected into the page could steal a key that lasts weeks, instead of one that lasts an hour. I don't recommend it.

## The order I'd build it in

1. **Worker + D1 + the app's files**, at the new address, next to the current Render site. Members, sign-ins, announcements, audit, crash reports, usage counts and the survey move from the Sheet (a script copies the rows and checks the counts match). The app gets one setting, `SERVER = 'worker' | 'script'`; the way back is to flip it.
2. **Staying signed in:** Google's code flow with PKCE; the token exchange happens in the Worker (Google requires the client secret for that).
3. **Sync across devices:** your own calendar items and done marks. *Choice for later:* store them as they are (simple; titles can come from mail subjects, so the Privacy Policy must say so), or encrypted so only your devices can read them (stronger, more work).
4. **Push reminders when the app is closed:** a cron every minute sends web push. To keep mail off the server, a push would say only "A deadline is due in 1 hour" and the app shows which one. Google Calendar sync already covers this for anyone who turns it on, so this comes last.

## What only you can do (about 10 minutes, once)

1. Make a free Cloudflare account (no card on the free plan, as far as I know).
2. Approve `wrangler login` in the browser when I run it.
3. In Google Cloud Console → Credentials → the Smart Mail web client: add the new address under *Authorized JavaScript origins* and `…/auth/callback` under *Authorized redirect URIs*. There's no API for this setting, so it must be done by hand.
4. Run one command yourself to store the client secret in Cloudflare (`npx wrangler secret put GOOGLE_CLIENT_SECRET`), so the secret never passes through me or the chat.

## Risks, honestly

- **Moving address** confuses people who installed the app; the redirect and a one-line notice in the app cover most of it.
- **Free tiers can change.** Everything runs on standard SQL and plain HTTP, so moving to another host later is a few days of work, not a rewrite.
- **Still SRM-only.** A new backend doesn't remove Google's paid verification for opening Smart Mail to every Google account.
