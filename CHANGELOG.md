# Changelog

## Version 3.0: Calm redesign (in progress, not released)

- **New look:** three themes (Warm Paper, Slate Light, Quiet Dark) plus Auto, Newsreader and Inter fonts, flat colours, and calm motion that respects "reduce motion".
- **Today:** "N things need you", a 14-day strip, Needs you cards with Mark done, Skip (with Undo) and Remind me, By course, and an All clear state.
- **Calendar:** month and week views, a day popover to add reminders, tasks, events and deadlines, repeats, and add from mail. Items stay on this device.
- **Five categories:** Courses, Opportunities, People, OTPs & passwords, Everything else, with Move to… and a sidebar you can reorder and hide.
- **Reading:** forwarded mail shows the real sender, plain-text mail gets lists, short link labels and a separate signature, and mailing lists get a safe Unsubscribe button. Mail HTML is cleaned with DOMPurify and pictures stay hidden until you allow them.
- **Compose:** a Gmail-style window with a formatting toolbar, local autosave and Undo send. Refine with AI is an on-device preview for now.
- **Ask:** "What I found" with source mail and "How I searched". It searches this device only.
- **Explore in 3D:** theme colours, no glow, View as list, and it pauses when the tab is hidden.
- **Sorting:** GitHub security mail goes to OTPs, teachers' course mail to Courses, scholarships to Opportunities, and college mail follows your own college account.

## Version 2.5: Safer (December 2026)

- **Security:** signing in from the website is now checked with Google, so nobody can fake a sign-in or add a device under someone else's email.
- **Security:** the assistant only shows links that really appear in your mail. A tricky email can no longer make it show a fake link.
- **Security:** before sending, you get a warning if someone in To has never emailed you. The assistant also ignores instructions inside emails, keeps other emails' details out of drafts, and warns about likely scams.
- **Privacy:** with pictures hidden, emails can no longer load remote fonts or styles to see that you opened them.
- **Security:** only normal pictures and PDFs open in a tab. Other attachments (SVG, HTML and so on) are downloaded instead, because they can carry code.
- **Fix:** Reply all no longer copies you in when you use your private link.
- **Fix:** times show as 12-hour (12:29 AM, not 0:29).
- **Tests:** new security tests run on every change.

## Version 2.3: Faster mail and a new look (December 2026)

- **Faster:** new mail shows up within seconds while the app is open. It used to wait for Gmail search, which can lag a minute or more, and sometimes until the next change in Gmail. Smart Mail now reads Gmail's change history, which lists new mail the moment it arrives, and keeps search as a backup.
- **Fix:** if a check fails, the next check tries again instead of skipping that mail.
- **Fix:** an email deleted while it was being sorted no longer stops sorting.
- **New look:** warm paper and ink colours with one lime accent, thin lines instead of shadows and glows, and a typewriter font for dates and counts. The AI button is now a plain button.

## Version 2.2: Open for ideas (December 2026)

- **Fix:** the admin page no longer stays hidden for 10 minutes after one failed admin check.
- **New:** MIT license, contributing guide, feature request and bug report forms, and screenshots in the README.
- **Roadmap:** AI chat assistant, office and personal mail, and support for every university.

## Version 2.1: More admin power (December 2026)

- **New:** make anyone an admin. Admins get every power: block, unblock, remove, add back, delete, make admins and post announcements.
- **The main admin is protected:** nobody can block, remove or demote them.
- **Admins just sign in with Google.** The server checks their Google key, so no special link is needed. The main admin's student email opens the admin page automatically.
- **New:** member stats (members, active, used this week, admins, blocked, removed) and member search.
- **New:** announcements. Post a short message that everyone sees at the top of their Home page.
- **New:** "Copy invite link" button.

## Version 2: Sign in with Google (December 2026)

- **New:** friends sign in with one button and one **Allow**. No setup and no copies.
- The browser reads Gmail directly with a short-lived Google key, and sorts with the same rules as the backend.
- Friends join the admin's Members list automatically, where the admin can block or remove them.
- Removed the old multi-step "Create account" service.
- **New:** user guide, roadmap and automatic tests on GitHub.

## Version 1.3: Admin and security (December 2026)

- **New:** Members page for the admin: block, remove, allow again or delete people.
- **New:** "Sign out all other devices": a new secret key takes effect instantly.
- Speed limits for new sign-ups and public check-ins.
- Notifications repair themselves after a key change.
- Security headers: Content Security Policy, no framing, HSTS, no referrer.

## Version 1.2: Login screen (December 2026)

- Welcome screen with sign-in and a demo mode with sample mail.
- Clear messages when access is needed, blocked or expired.

## Version 1.1: App everywhere (December 2026)

- Installable on laptop, iPhone, iPad and Android.
- Hosted free on Render.

## Version 1.0: Smart Mail (December 2026)

- Sorts SRM Gmail into Exams & Academics, Opportunities, OTPs & Codes, Other and Junk (archived, never deleted).
- Smart cards for opportunities with deadlines, countdowns and "Add to calendar".
- OTP view that hides codes after 10 minutes and never stores them.
- Push notifications and an 8 PM daily digest.
- 3D Mail Galaxy, search, filters, star and pin, activity log, dark and light mode, offline use.
- Learns from corrections.
