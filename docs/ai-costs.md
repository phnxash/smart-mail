# What the AI costs, and its limits

Nothing here has been bought. Numbers are estimates from the code, not a bill.

## Today: the free plan

Groq's free plan (checked 26 December 2026 on its limits page; confirm in your own Groq account) gives about **100 requests a day for each model**. Smart Mail uses two models, so about **200 AI answers a day for everyone together**. That is not enough for 2,500 students, and it can't be: 2,500 people asking once a day is 2,500 answers.

So Smart Mail shares it out and works without it:

| Limit | Value | Where |
|---|---|---|
| Each student | 10 questions a day ("Think deeper" counts as 4) | `CHAT_LIMITS` in `backend/Chat.js` |
| The owner | 30 a day | same |
| Everyone together | 200 a day | same, or Script property `AI_DAILY_LIMIT` |
| Smart search on the free key | 5 an hour for everyone together, then the same words are read on the device | `SEARCH_LIMITS` |

When it is used up, or switched off on the Admin page, the Mail Assistant gives a basic answer from the mail on the device and says why. Sorting, deadlines, search, calendar and writing keep working.

## If you ever want a paid key

Assumptions: a question sends about 10,000 tokens (the assistant's rules and app guide, up to 14 emails, a little history) and gets about 800 back; "Think deeper" gets about 2,500 back. A long question can cost twice this. Prices are Anthropic's list prices per million tokens as cached in November 2026: Haiku 5.5 $0.10 in and $0.50 out, Sonnet 5.5 $2 in and $10 out. **Check the price page before buying.**

| Kind of question | Each | 1,000 questions |
|---|---|---|
| Normal (Claude Haiku 5.5) | $0.0014 | **about $1.40** |
| "Think deeper" (Claude Sonnet 5.5) | $0.045 | **about $45** |

## A daily spending cap

1. The app's own cap: Script property `AI_DAILY_LIMIT` (1 to 600 questions a day). At 600 normal questions a day that is about **$0.85 a day**. If every one of them were "Think deeper" (which counts as 4), about **$7 a day**.
2. The cap that really protects you: buy a small amount of prepaid credit and leave automatic top-up off. When it is empty the AI stops, and the app goes on with basic answers.

Smart search is not in the daily count. With a paid key it is limited to 1,500 searches an hour for everyone together; each one is tiny.

## The other limit

The AI goes through Google Apps Script, which handles about 30 requests at the same time and stops at 20,000 outside calls a day. More than about 30 people waiting for an answer in the same few seconds will see "busy". Moving the AI calls to the Cloudflare server would remove this; it is not built.
