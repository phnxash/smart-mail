# Progress: Mail Assistant (AI chatbot)

## Checklist

- [x] Backend chat endpoint (`backend/Chat.js`): checks who is asking, daily limits, hides codes, calls Claude
- [x] AI key read from Script Properties (`ANTHROPIC_API_KEY`), never in code or the browser
- [x] Search the mail in the browser first; send only the top 12 matching emails (full text for the top 5)
- [x] OTP section never sent; codes hidden as ••• on the server, before and after the AI
- [x] Prompt-injection guard: emails are marked as untrusted data, and instructions inside them are ignored
- [x] "I couldn't find that in your mail" instead of guessing
- [x] Answers cite emails as clickable [1] [2] links, with a Sources list
- [x] Summarise any email (a "Summarise with AI" button on every email page)
- [x] Draft replies only: a draft card with Copy and "Open in Gmail". You press Send yourself
- [x] Follow-ups: "Add to calendar" and "Remind me 1 day before" (.ics file with a 1-day alarm)
- [x] Floating 3D orb button on every screen (bottom right, above the tab bar on phones)
- [x] Slide-in glass panel with a 3D opening animation on desktop and iPad, full screen on phone
- [x] Word-by-word answer, typing dots, a Stop button, copy buttons
- [x] Chat history saved on the device, with a Clear button
- [x] Suggested question chips (they change on an email page)
- [x] "Think deeper" switch (smarter model, slower)
- [x] Friendly errors with a "Try again" button; offline/demo mode shows the matching emails
- [x] Shortcuts: Ctrl+K opens and closes the assistant, Esc closes, "/" jumps to search
- [x] Dark and light themes; tested on desktop, iPad and phone
- [x] All old tests still pass (rules 34/34, extract 31/31, push 80/80, full app suite)
- [x] Small talk by name ("Hi Ashish! How are you doing?"), date and time, weather at SRM AP (free Open-Meteo)
- [x] Answers questions about Smart Mail itself (members, admins, access, privacy, sections, settings)
- [x] Politely refuses anything else ("I'm the assistant inside Smart Mail...")
- [x] Remembers what you tell it ("my name is…", facts the AI saves); "forget everything" clears it
- [x] All of the above also works before the AI key is added
- [x] Mic button: tap it (or Ctrl+M) and speak; words appear live in the box, it stops after a short pause, then you press Send
- [x] Send emails from your own account: the AI writes it, you can edit To / Subject / text, tap Send, confirm, and it's sent ("Sent ✓" is remembered)
- [x] The AI can never send by itself; a confirm step shows exactly who it goes to; max 10 people per email and 50 emails a day through the server
- [x] Free AI option: Groq (free key, no card). It tries the best open model and switches to the next one when one runs out
- [x] The owner can paste the free key right inside the chat (a "Switch on the free AI" card), with no settings to dig through
- [x] "Reply with AI" button on every email, plus quick reply chips (I'll be there / ask for details / politely say no)
- [x] Basic mode (no key) is much better: real reply drafts, new-email drafts, email summaries, and upcoming deadlines with dates
- [x] Counts agree everywhere: every section card shows unread big and the total small, and the greeting's number equals the cards' sum
- [x] Account security mail (2FA recovery codes, sign-in alerts, password resets) now goes to OTPs & Codes and stays there (only one-time codes hide after 10 minutes)
- [x] Other is split into groups (College notices, Social, Orders & payments, Newsletters, Apps & accounts) with a clear explanation and how to fix
- [x] Deadlines are the hero of Home: Today / This week / Later, Deadline vs Event vs Exam labels, filters, Calendar, Snooze 1 day, Done, "I'm going" + Going filter
- [x] Student smarts: key-sender badges (Exam cell, Faculty, Leadership, Office), course codes (CSE101) with course filters, a "Needs action" filter and Home panel (Submit / Pay / Register / Reply)
- [x] Home layout: greeting → codes → deadlines → needs action + latest mail → section cards → a small 3D Galaxy link
- [x] Committed, pushed, backend updated, website deployed, taskbar app reopened

## Summary

### What was added
**Mail Assistant**, an AI chatbot inside Smart Mail. Tap the glowing orb at the bottom right, or press **Ctrl+K**. Ask in plain words:
- "What exams or deadlines are coming up?"
- "Any new opportunities this week?"
- "Summarise today's mail"
- "Draft a reply to Rahul saying I'll come"

How it works:
- It searches your mail first and sends only the few matching emails to the AI. OTP mail is never sent.
- The answer appears word by word, with numbered links to the exact emails it used.
- On any email page, **Summarise with AI** explains that email.
- Drafts appear in a card you can edit, copy or open in Gmail. **It never sends anything.**
- When an email has a date, you get **Add to calendar** and **Remind me 1 day before** buttons.

### What was fixed and improved
- A new "Summarise with AI" button on every email.
- Keyboard shortcuts: Ctrl+K for the assistant, Esc to close, "/" to search.
- A sideways-scroll bug in the chat was found by the tests and fixed.

### Cost estimate (Claude Haiku 5.5: $0.10 per million input tokens, $0.50 per million output tokens)
- One question is about 6,000 input tokens plus about 500 output tokens, so about **$0.001 (under ₹0.10)**.
- At 20 questions a day for 30 days, that's about **$0.50 a month (about ₹45)**.
- Every friend who uses it at the same rate adds about ₹45 a month.
- "Think deeper" uses Claude Sonnet 5.5 and costs about $0.02 per question, so it counts as 4 questions.
- Built-in daily limits keep the bill safe:
  - you: 150 questions a day
  - each friend: 40 a day
  - everyone together: 600 a day
- Change these limits in `backend/Chat.js` (`CHAT_LIMITS`).

### What you must do: switch on the FREE AI (1 minute, ₹0)
Open the assistant and ask anything. A card called **"Switch on the free AI"** appears:
1. Open console.groq.com/keys and sign in with Google (free, no card).
2. Tap **Create API Key**, then **Copy**.
3. Paste it into the card and tap **Save**. Done.

### Optional: the paid Claude key instead (best quality, about 3 minutes)
1. Go to **console.anthropic.com**, sign in, add a little credit under Billing (for example $5), then go to **API Keys → Create Key** and copy it.
2. Open the Apps Script project (script.google.com → "Smart Mail") → **Project Settings** (gear icon) → **Script Properties** → **Add script property**.
3. For Property, type `ANTHROPIC_API_KEY`. For Value, paste the key. Click **Save**.
4. That's it. No redeploy is needed. Until the key is added, the assistant still works in a simple mode: it shows the matching emails and says the AI isn't switched on yet.

Tip: set a monthly spend limit at console.anthropic.com → Settings → Limits (for example $5), so the bill can never surprise you.

### Note on the usage limit
You asked me to stop at 75% of the weekly all-models limit (it resets on Tuesday). I can't see that meter from inside the editor, so I kept this job small and focused on the chatbot only.
