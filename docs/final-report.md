# Smart Mail 3.0: final report before launch

Written 23 December 2026 for the owner (Ashish), to decide what goes live. Plain language on purpose, so it can also be shared with Parthiv.

**State of the work:** everything is on the local branch `ui-redesign` (19 commits after `main`). **Nothing is pushed, nothing is deployed, and the Apps Script server has not been touched.** Render redeploys the live site by itself whenever `main` changes (checked today), so `main` stays untouched until you say so.

---

## 0. What is done and what is waiting for your yes

| # | Phase 2 item | State | New Google permission? | Server change? |
|---|---|---|---|---|
| 1 | Send mail (Compose, Reply, Reply all, Forward) | Built and tested with fakes | No. `gmail.modify` already allows sending | Only for private-link mode (optional) |
| 2 | AI writing help (Refine, Reply with AI, optional Ask summary) | Built and tested with fakes | No | Yes, a new `compose` action. Without it the app uses your browser's AI or a basic rewrite |
| 3 | Courses from Google Classroom | **Not built. Waiting for your yes** | **Yes** (Classroom) | No |
| 4 | Google Calendar sync | **Not built. Waiting for your yes** | **Yes** (Calendar) | No |
| 5 | Edit a copy (Word, Excel, PowerPoint, Docs) | **Not built. Waiting for your yes.** The button stays disabled | **Yes** (Drive) | No |
| 6 | Unsubscribe from the sender's own headers | Built and tested with fakes | No | Yes for the one-click kind (a new `oneClickUnsub` action). The other kinds work without it |
| 7 | Admin (roles, members, announcements, activity log) | Built and tested with fakes | No | Yes. Roles, announcements and the log live on the server |
| 8 | Year detection | Built (sign-in address and mail). The Classroom part waits for item 3 | No | No |

You said before each item to tell you whether it needs a new permission or a server change, and to wait for your yes if it does. Items 3, 4 and 5 need a new Google permission, so I stopped there.

---

## 1. Every service the app uses, and what for

| Service | Used for | Who talks to it |
|---|---|---|
| **Gmail API** (`gmail.googleapis.com`) | Read your mail, labels, "what changed" checks, move to a category (a label), stars and read state, send, attachments | Your browser, with your own short-lived Google key |
| **Google sign-in (OAuth)** (`accounts.google.com`, `oauth2.googleapis.com`) | Sign in, check who is asking, sign out (the key is revoked) | Your browser, and the Apps Script server (it checks every key with Google) |
| **Google Apps Script web app** | Members list, roles, announcements, activity log, one-click unsubscribe, the AI relay, and the private-link mode | Your browser. It runs as the owner |
| **Google Sheets** (inside Apps Script) | The server's storage (see section 2) | Apps Script |
| **Anthropic API** (Claude), optional | AI writing help and the Mail Assistant, only if the owner set a key | The Apps Script server |
| **Groq API**, optional | Same, with free open models, if there is no Anthropic key | The Apps Script server |
| **Chrome's built-in AI** (`LanguageModel`), optional | Same, on your own device, when the server has no AI key | Your browser only. Nothing leaves the device |
| **Open-Meteo** (weather) | One weather line for the Mail Assistant. Fixed location (Amaravati), no key, nothing about you is sent | The Apps Script server |
| **Web push services** (for Chrome this is Firebase Cloud Messaging) | Notifications in private-link mode. The message is empty; the app then asks your own server what is new | Apps Script |
| **Render** | Hosts the website files only (static). Auto-deploys `main` | n/a |
| **GitHub** | Code, and tests that run on every push | n/a |
| **Self-hosted code** | DOMPurify (cleans mail HTML), the Inter and Newsreader fonts, three.js (3D view). All served from the app's own address | n/a |

No analytics, no ads, no trackers and no outside fonts or CDNs. The browser may only talk to the addresses in the security policy in `render.yaml`: the app itself, `script.google.com`, `script.googleusercontent.com`, `gmail.googleapis.com` and `oauth2.googleapis.com`. You can see this in the browser's Network tab.

---

## 2. Where each kind of data is kept

| Data | Where | What is NOT stored | How to check |
|---|---|---|---|
| Your mail | Your Gmail. Smart Mail only adds labels named "Smart Mail/…" | No other server keeps it (for people who sign in with Google) | Gmail → Labels |
| A working copy of your mail list (sender, subject, short preview, category), calendar items, reminders, done and skipped, course edits, drafts, theme, year, AI switches | This browser: `localStorage` and one IndexedDB called `smart-mail` | Not in the cloud. Clearing site data removes it | Browser DevTools → Application. Keys all start with `sm-` |
| Your Google key (about 1 hour) | `localStorage` key `sm-gtoken` | No refresh key is kept. The server never stores your key, only a hash for up to about 50 minutes so it does not ask Google every time | DevTools → Application → Local storage |
| Members: name (the part of the email before the @), email, joined, last active, role, status, a private hash of a device secret | Apps Script's spreadsheet, tab **Members**. Also a **SignIns** tab (time, name, email, device) | No mail, no mail subjects, no unsubscribes, no AI text | Open the spreadsheet "Smart Mail - Data" in the owner's Drive |
| Announcements (text, pinned, dates, who wrote it) | Tab **Announcements** | n/a | Same spreadsheet |
| What admins did (time, which admin, action, the person's email or the message's first words) | Tab **Audit**. The newest 1000 are kept | No mail | Same spreadsheet, and the Admin page |
| Private-link mode only (the owner's own mailbox): the newest 600 mails (sender, subject, a 300-character preview, category), an activity log and sorting fixes | Tabs **Mail**, **Log**, **Corrections** in the owner's own Drive | Only the owner can open them | Same spreadsheet |
| Server settings and secrets (keys, daily counters, notification subscriptions) | Apps Script **Script properties** (names in section 5) | n/a | Apps Script editor → Project settings → Script properties |
| App files | The Render server, and a copy in the browser's cache | The browser cache holds only the app's own files, never mail data | DevTools → Application → Cache storage |
| One-click unsubscribe | Nothing is saved for members. The server sends one request and forgets it. A per-person daily counter (40 a day) lives in a short-lived cache | The sender's address and the person are not written down. In private-link mode only the owner's own activity log notes the sender's website name | See `backend/Unsub.js` |
| AI text | Not stored anywhere by Smart Mail. It passes through the server for a moment to reach the AI service | See section 3 for what is sent | See `backend/Chat.js`, function `composeAi_` |

Admins can see each member's name, email, joined date and last active time. They cannot see anyone's mail: no admin screen or server answer carries mail. This is written in Settings → Privacy.

---

## 3. AI: which model, for which feature, and what is sent

Nothing is sent in the background. Only when you tap a button. The AI never sends mail by itself. OTP mail, Junk and attachments are never sent. Codes inside text are replaced by dots before sending.

| Feature | What is sent | Tried in this order |
|---|---|---|
| **Refine with AI** (Improve, Shorter, Friendlier, More formal, Fix grammar) | Your draft, first 4,000 characters | 1. Smart Mail server (Claude `claude-haiku-5-5` if an Anthropic key is set, otherwise Groq open models). 2. Chrome's built-in AI on your device. 3. A basic rewrite on your device |
| **Reply with AI** (Short, Polite, Detailed) | The one email you reply to: sender, subject and first 3,000 characters, plus your own notes if any (1,500). Never sent for OTP or Junk mail | Same order |
| **AI summary on Ask** (off by default, a Settings switch) | Your question (300 characters) and up to 6 emails: sender, subject and the first 600 characters of each. Never OTP or Junk | Same order |
| **Mail Assistant** (existing chat) | Your question and the few emails that match it | Claude Haiku (Claude Sonnet for "think deeper", which counts 4 times), or Groq. Without a key: Chrome's built-in AI, then a basic mode that only lists matching mail |
| Sorting, Smart cards, deadlines, year detection, unsubscribe detection | Nothing. These are plain rules on your device | n/a |

Limits (per day, India time): owner 150, each member 40, everyone together 600. Costs money only if you set `ANTHROPIC_API_KEY`. Groq has a free tier. If neither key is set the server answers "not_configured" and the app falls back by itself.

---

## 4. Google sign-in setup (OAuth)

- **Google Cloud project:** `smart-mail-signup` (number 150624307082). **OAuth client:** web client `150624307082-0bmtpuilljr0308o0t4cas13sltsn3ph.apps.googleusercontent.com` (a public id, not a secret).
- **Permission asked (scope):** one only, `https://www.googleapis.com/auth/gmail.modify` (read, label, archive and send; it cannot delete mail permanently, and the app never deletes). Phase 2 did **not** add any scope, in the app or in the server (`backend/appsscript.json` is unchanged).
- **Flow:** the browser flow that returns the key in the address ("implicit"). Key lifetime about 1 hour. No refresh key. After it ends the app signs in again quietly if you are still signed in to Google, otherwise it asks.
- **Redirect addresses and allowed origins** (from my notes, I could not open the console): `https://smart-mail-app-n3nd.onrender.com/` and `http://localhost:8765/`. The code sends `location.origin + '/'`.
- **Consent screen:** from my notes of 18 December it is **Internal**, so only accounts of the college's Google Workspace can sign in, and no Google review is needed. **I could not check this today.** Please confirm in Google Cloud → APIs & Services → OAuth consent screen.
- **Where to change things:** the client id, scope and a sign-in hint are at the top of `app/google.js` (`CLIENT_ID`, `SCOPE`, and `q.hd`, the line that suggests only `srmap.edu.in` accounts). The server's copy of the client id is `WEB_CLIENT_ID` in `backend/Admin.js`. Consent screen and redirect addresses are in the Google Cloud console.
- **Revoking:** Sign out in the app revokes the key. Anyone can also remove the app at myaccount.google.com/permissions.

---

## 5. Settings and secrets (names only, never the values)

Apps Script → Project settings → **Script properties**:

| Name | What for | Needed? |
|---|---|---|
| `OWNER_EMAIL` | The main admin. Found by itself from the deploying account if empty. Should be `ashish_vegesna@srmap.edu.in` | Recommended to set |
| `ADMIN_EMAILS` | Admins fixed in server settings, comma separated. For Parthiv. Nobody can change them from the app | **Needs Parthiv's full email** |
| `ANTHROPIC_API_KEY` | Claude for the Mail Assistant and AI writing | Optional (costs money) |
| `GROQ_API_KEY` | Free AI. It can also be saved from the Mail Assistant's setup card in the app | Optional. **Not set** as of 22 December |
| `API_TOKEN` | The private-link key | Existing |
| `VAPID_PUBLIC`, `VAPID_PRIVATE` | Notification signing | Existing |
| `DATA_SHEET_ID`, `DRY_RUN_SHEET_ID` | Which spreadsheet is the storage | Existing |
| `CHAT_USE`, `SEND_COUNT`, `NOTIFY`, `PUSH_SUBS`, `PUSH_QUEUE`, `LAST_RUN`, `LAST_DIGEST`, `LAST_DIGEST_DAY`, `HIST_ID`, `MAIL_VER`, `TRIGGER_MINUTES`, `SETUP_DONE`, `PERSONAL_DONE`, `MEMBER_ID`, `MEMBER_SECRET`, `MEMBER_STATUS`, `MEMBER_CHECKED` | Counters and state, kept by the code itself | Existing |

Nothing in the repository holds a key, token or the private connect link. Render needs no settings of its own (it serves static files).

---

## 6. Not verified, known issues, and decisions for you

### Not verified (honest list)

1. **Nothing was tested against the real Gmail, the real Apps Script, the AI services or the live Google sign-in.** I have no credentials in this session. What was tested: the email builder (also checked with Python's own email reader), the roles and announcements (with a fake spreadsheet and a fake Google check), unsubscribe, the AI prompts and clean-up, year detection, the Gmail send calls with a pretend Gmail in headless Chrome, and every new screen against a pretend server.
2. **The server changes are written but not deployed**, so on the live site the new Admin announcements, activity log, AI relay and one-click unsubscribe do not exist yet.
3. **No screen reader was used** (NVDA, VoiceOver). Instead I checked the browser's accessibility tree: every button and field has a name, one main heading per page, no skipped heading levels, and keyboard focus is visible. I fixed four places where it was not (Ask box, list search, compose fields, Mail Assistant inputs).
4. **Only desktop Chrome, in headless mode.** Not tried on a real phone, Safari or Firefox.
5. The consent-screen type and redirect addresses in section 4 come from my notes, not from the console.
6. There is no linter in this project. The checks that exist (all pass): 10 test files, 254 tests; a syntax check of every JavaScript file; and CI runs the same on every push.

### Known issues and limits

- Announcements reach a signed-in member within about 30 minutes (their membership check is cached that long). Admins see their own changes at once.
- A mail still counts as sent only after the 5-second Undo. If you close the tab during those 5 seconds it is not sent; the draft stays on the device.
- Year detection is a guess unless your own address shows it. Mail-based guesses are never shown under your name until you press "Use this year". An accepted year moves up by itself each 1 July (change it if your college differs).
- **Still specific to one college**, which your brief said must not be: the sign-in hint `hd=srmap.edu.in` and the sentence "Use your SRM account (…@srmap.edu.in)" on the sign-in screen; the Mail Assistant's instructions ("students of SRM University-AP"); its weather (Amaravati); and India time (`Asia/Kolkata`) for the 8 PM digest, dates found in mail and daily limits.
- The one-click unsubscribe and AI relay only work after the server is deployed. Until then the app opens the sender's page, or uses the basic on-device rewrite.

### Decisions I need from you

1. **Google permissions for items 3, 4 and 5.** Each means: enable the API in the Google Cloud project, add the permission to the consent screen, and everyone signs in once more to agree. My suggestion, smallest first: Classroom `classroom.courses.readonly` (courses only; related mails come from Gmail search, no extra permission); Drive `drive.file` (only the copy it creates); Calendar `calendar.events` (read and write events, a "sensitive" permission). **Do you say yes to each of these, one by one?**
2. **Deploy the server (Apps Script).** I need your one-time approval for the exact command. Before it, set `ADMIN_EMAILS` (Parthiv's full email) and ideally `OWNER_EMAIL`.
3. **Push and merge.** Pushing the branch `ui-redesign` is safe (Render only watches `main`) and gives you a backup. Merging into `main` goes live within a minute because Render auto-deploys. I will not do either without your yes.
4. **Open to any Google account, or SRM only?** Your brief says the app must work for any Google account. Today the consent screen is Internal, so only SRM accounts can sign in. Opening it means an External consent screen. An unverified External app shows Google's "unverified app" warning and is capped at 100 users. To lift that, Google requires verification, and because `gmail.modify` is a "restricted" Gmail permission it may also require a yearly security assessment. I could not check Google's current rules from here, so please read them before promising it to friends. This is the biggest decision before launch. Once you decide, I change the sign-in hint, the sign-in text and the assistant's wording to match.
5. **Sample mail:** keep the built-in "Try with sample mail" demo, or remove it? (Your brief says no dummy data.)
6. **AI key:** set a free Groq key, a paid Anthropic key, or neither (the app then uses the browser's AI or a basic rewrite).
7. **Render's repository is `github.com/phnxash/smart-mail`**, while your local copy points at `ashishvegesna-crypto/smart-mail` (GitHub redirects). Please confirm you control both names.

---

## 7. Files changed on the branch

38 files, about 5,400 lines added. By area:

- **New look:** `app/redesign.css`, `app/theme.js`, `app/space.js`, `app/index.html`, `app/sw.js`, `app/fonts/*` (with the license), `app/vendor/purify.min.js`
- **Reading and sorting:** `app/mailtext.js` (forwarded mail, unsubscribe detection), `backend/Rules.js` and its browser copy `app/rules.js`, `backend/Reader.js`
- **Sending:** `backend/Mime.js` and its browser copy `app/mime.js` (made by `tools/build-web.js`), `app/google.js`, `backend/Chat.js`
- **AI writing:** `app/aiwrite.js`, `backend/Chat.js`
- **Unsubscribe:** `backend/Unsub.js`, `app/mailtext.js`
- **Admin:** `backend/Admin.js`, `backend/Announce.js`, `backend/Api.js`
- **Year:** `app/year.js`
- **The app itself:** `app/app.js`, `app/chat.js`
- **Tests and CI:** `tests/admin.test.js`, `composeai`, `mailtext`, `mime`, `unsub`, `year` (new), `rules`, `security` (updated), `.github/workflows/test.yml`
- **Docs:** `CHANGELOG.md`, this report

## 8. How the two tricky readers work (short)

- **Unsubscribe.** First the mail's own headers: `List-Unsubscribe` (a web address, a mailto address, or both) and `List-Unsubscribe-Post`. If the sender supports one-click, an `https` address is used, but only after you confirm in a box that names the website. The server (not your browser, whose rules forbid it) sends one request. Otherwise a prepared email, or the sender's page. If a mail has no headers the old text search (an "Unsubscribe" link in the footer) is used. Addresses with numbers, private names, odd ports or passwords in them are refused.
- **Forwarded mail.** A forwarded block ("---------- Forwarded message ---------" and similar) is parsed for its real From, Date, Subject and To, so the reading view shows the real sender and the forwarding person as a small note. Plain text gets lists, short link labels and a separate signature.

## 9. Evidence

- 254 automated tests pass (admin 19, AI writing 8, extract 31, mailtext 14, email builder 15, push 80, rules 49, security 11, unsubscribe 7, year 20).
- Screenshots at 360, 390, 768 and 1440 pixels wide, in all three themes, for the new screens (Today with announcements, Admin, Settings with the year suggestion): 36 images, no sideways scrolling anywhere, no console errors. The Phase 1 screens were checked the same way.
- Browser checks with a pretend server: Today shows pinned messages first and each person can hide one; posting, editing, pinning and deleting announcements; the typed draft survives a refresh; year suggestions can be accepted, rejected and cleared.
