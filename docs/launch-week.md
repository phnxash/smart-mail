# Launch week: what to check each day

Five minutes, once a day. Free limits start again at 5:30 AM India time (midnight UTC), unless it says otherwise.

| What | Where | Fine | Act when |
|---|---|---|---|
| **People, crashes, wrong dates** | Smart Mail → Admin | A few wrong or missing dates | Crashes go up after a release, or many wrong dates: stop sharing and look |
| **Server requests** | https://dash.cloudflare.com → Workers & Pages → smart-mail → Metrics | Under 70,000 a day | Over 70,000 of 100,000 |
| **Database** | https://dash.cloudflare.com → Storage & databases → D1 → smart-mail → Metrics | Under 70,000 rows written and 3.5 million read a day | Over that. At 100,000 written or 5 million read, sign-in and the Admin page stop until 5:30 AM. Mail keeps working for people already signed in |
| **Website traffic** | https://dashboard.render.com → Billing | Under 3 GB this month | Over 3 GB of 5 GB: no more releases this month unless needed, and read `docs/move-to-cloudflare.md` |
| **Gmail** | https://console.cloud.google.com/apis/api/gmail.googleapis.com/quotas (project `smart-mail-signup`) | Under 800,000 units in any minute | Over that: share more slowly |
| **AI** | https://console.groq.com → Usage | Under 200 requests a day | Used up every day: normal on the free plan, the app says so. See `docs/ai-costs.md` |
| **AI server** | https://script.google.com → Executions | Few red lines | Many red lines: turn the AI off (below) |

## If something goes wrong

- **Smart Mail → Admin → Switches.** "New sign-ups" off: nobody new can join, members keep everything. "AI help" off: everyone gets basic answers. Both work without a new version. The AI switch reaches everyone within about 30 minutes.
- A bad release: `docs/releases.md` says how to go back.

## Share in steps

10 → 100 → 500 → 2,500. Go to the next step only after two quiet days: no new crash, no complaint about a wrong date that is not fixed, and every line above is "fine".
