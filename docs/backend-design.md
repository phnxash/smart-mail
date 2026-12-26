# Phase 5 design: a proper backend (proposal, not built)

Status: **waiting for a yes.** My advice is to wait (see the end). Prices are estimates from public price lists I know of; check them before buying anything.

## What it would replace

Today the server is Google Apps Script with a Google Sheet as the database. It holds the members list, sign-ins, limits, announcements, the audit log, crash reports and the AI calls. Mail is not stored on the server, and that must stay true.

## The design

```
Browser (the same PWA) ──HTTPS──> Node API (Express, one small service) ──> PostgreSQL
        │                                │
        └── Gmail API (directly, as now)  └── AI provider (Claude / Groq), with per-user limits
```

- **API:** Node 22 + Express, about 10 routes: `/auth/*`, `/me`, `/members`, `/announcements`, `/audit`, `/reports`, `/stats`, `/ai/chat`, `/ai/compose`, `/health`. JSON in, JSON out, with schema checks on every body.
- **Database (PostgreSQL):** `members(id, email, name, role, status, joined_at, last_seen)`, `sign_ins`, `announcements`, `audit_log`, `error_reports`, `daily_counts(day, user_hash, counts)`, `ai_usage(day, user_hash, n)`. There is no table for mail, and no column could hold it.
- **Migrations:** numbered SQL files (`migrations/001_init.sql`, …) run by a 30-line script at start-up, with a `schema_version` table. **Backups:** the host's daily backups, plus a weekly `pg_dump` to the owner's Drive.
- **Limits:** per-user counters in `ai_usage` (the same numbers as `CHAT_LIMITS` now), and a global daily cap on AI spend.
- **Logs:** one JSON line per request with time, route, status, duration and a user hash. Never bodies, subjects, addresses or tokens. **Health:** `/health` checks the database and returns the version.

## Sign-in: authorization code flow with PKCE, storing the least

Google requires the client secret to exchange the code, even with PKCE, for a "web application" client. So the exchange must happen on our server. The choices:

| Option | What we store | Effect |
|---|---|---|
| A. Server keeps refresh tokens in the database (encrypted) | A long-lived key to every user's Gmail | Worst case if the server leaks. For an External app with Gmail scopes, Google's yearly security assessment (CASA) applies. |
| **B. Refresh token only in the user's own cookie**, encrypted with a server key (AES-256-GCM), `HttpOnly; Secure; SameSite=Strict` | Nothing per user on the server, only one encryption key | **Recommended.** A database leak gives no Gmail access. The browser never sees the refresh token either (`HttpOnly`). |
| C. Keep today's implicit flow | Nothing | Sign in again every hour. Google discourages this flow. |

With B, the browser asks `/auth/refresh` for a new access token about once an hour, and the access token stays in memory, not in `localStorage`. While the app is **Internal** (SRM accounts only), Google's verification and assessment do not apply. Going **External** with Gmail scopes would need verification and the restricted-scope assessment, whichever option we choose. That is the real blocker for other colleges, and it is a paperwork and cost question, not a code question.

## Moving members safely, with a way back

1. Export the Sheet tabs to CSV and import them into PostgreSQL (a script checks that the row counts match).
2. Run both for two weeks: the app writes to the new API, and a nightly job copies the changes back to the Sheet.
3. Switch the app with a setting (`SERVER = 'node' | 'script'`). The way back is to flip the setting. The Sheet stays up to date until we remove it.

## Monthly cost (estimates)

| | 100 users | 1,000 users |
|---|---|---|
| API hosting (an always-on small instance; free tiers sleep, so the first request is slow) | about $7 | about $7–25 |
| PostgreSQL (managed, with backups) | $0 on a free tier (small storage limits) to about $7 | about $7–20 |
| AI questions (estimate: 5 a day per user, about 3,000 tokens in and 300 out each, on a small model) | about $5–10 | about $50–100 |
| **Total** | **about $7–25** | **about $65–145** |

The AI cost is a guess: `--ai` has never been run (no API key on this laptop), so there is no measured cost per question yet. Groq's free tier could cover 100 users for $0, within its rate limits.

## My recommendation: not now

- The current backend has no measured problem: a handful of users, and Apps Script's quotas are far away.
- It adds a monthly bill. Your rule is that Smart Mail is free to run.
- The real limit for growth is Google's verification for an External app, which a new backend does not remove.
- Phase 6 (proof of impact) tells us whether there are enough weekly users to justify it.

**Build it when** there are about 50 weekly users, or another college wants it, or Apps Script quotas show up in the crash reports. Until then, the highest-value piece is option B's sign-in alone, as one small serverless function, if hourly sign-ins annoy people.
