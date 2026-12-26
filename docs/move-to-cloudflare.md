# Moving the app's address to Cloudflare

**Status: prepared, not done. Nothing changes until the owner says so.**

## Why

Render's free plan includes 5 GB of traffic a month. Without a card it stops the site when that is used up. By our estimate (0.8 MB for each new device, 0.1 MB for each device at each release), 2,500 students with a phone and a laptop use about 4 GB, plus 0.5 GB for each release. That is too close.

Cloudflare Workers serves an app's files for free with no traffic limit. Our Worker already holds the same files: https://smart-mail.smartmail-app.workers.dev

## Decide before sharing widely

An installed app belongs to its address. After a move, each person has to sign in once more and install the app again. What is kept **only on their device** does not come along: done marks, their own calendar items, date fixes, pins, drafts and settings. Their mail and its labels are safe in Gmail. With 10 friends that is a small thing. With 1,000 students it is not.

So: move **before** the step from 100 to 500 people, or stay on Render and accept paying for traffic or a pause.

## What the owner does in Google Cloud (about 3 minutes)

1. Open https://console.cloud.google.com/auth/clients and choose the project `smart-mail-signup`.
2. Open the web client Smart Mail uses (its id starts with `150624307082-`).
3. Under **Authorized JavaScript origins**, press **Add URI** and paste `https://smart-mail.smartmail-app.workers.dev`
4. Under **Authorized redirect URIs**, press **Add URI** and paste `https://smart-mail.smartmail-app.workers.dev/`
5. **Keep the two Render lines.** Press **Save**. Google says it can take from 5 minutes to a few hours.
6. Open https://console.cloud.google.com/auth/branding and check the home page, privacy and terms links. After the move they should show the new address.

## What changes in the code (one release)

1. `render.yaml`: every page answers with a redirect to the same page at the new address. The part after `#` stays, because browsers keep it.
2. `APP_ORIGINS` in `worker/wrangler.jsonc` keeps the Render address for a while, so open tabs go on working.
3. The new address in: `tools/make-launch-images.js` (then run it, for the QR code and link picture), `app/index.html`, the invite message, `docs/launch-kit.md`, `README.md`.
4. A note on the old address the week before: "Smart Mail is moving. Sign in again at the new address."

The old service worker keeps showing the saved app to people who already have it. So `app/sw.js` on Render must be replaced by a small one that empties its store and opens the new address. This is the step to test most.

## The test before the switch

Sign in at the new address with 2 or 3 real SRM accounts (this needs step 3 and 4 above), on a phone and a laptop: mail loads, the Admin page opens, sign out works. Then switch.

## The way back

Put the old `render.yaml` and `sw.js` back. Both addresses use the same server and database, so no member data is lost either way.
