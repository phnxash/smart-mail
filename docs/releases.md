# Releasing Smart Mail, and undoing a bad release

`main` is what students use. Three parts go live separately:

| Part | Folder | How it goes live |
|---|---|---|
| Website | `app/` | Render, by itself, after a change reaches `main` and its tests pass |
| Server and database | `worker/` | By hand: `npx wrangler deploy` in `worker/` |
| AI server (Apps Script) | `backend/` | By hand: `npx clasp push`, then `npx clasp deploy` |

## Release

1. `git checkout main`, `git pull`, then `git checkout -b my-change`.
2. Make the change and its test. Run `npm run build`, then `npm run check`.
3. `git push -u origin my-change`, and open a pull request on GitHub.
4. Wait for the **Tests** check. Red or still running: do not merge.
5. If the server changed, put it live first. The old website must still work with it.
6. Merge. The tests run once more on `main`. If they pass, Render puts the website live. If they fail, nothing changes for students.
7. Open the site and `#tester`, and check `/api/health` answers `"ok":true`.

What guards this:

- **Render** waits for the tests (`autoDeployTrigger: checksPass` in `render.yaml`).
- **`.githooks/pre-push`** stops a push straight to `main` from this computer. `npm ci` turns it on.
- **GitHub** should also require a pull request and the **test** check for `main` (Settings > Rules > Rulesets). This may need a public repository or a paid plan. Without it, step 4 is a promise, not a lock.

## Undo a bad website release

Do this first and look for the cause later.

1. Open the [Render dashboard](https://dashboard.render.com/static/srv-dcifipuk1f9s73are2pg), then **Deploys**.
2. Find the last good deploy. Click **Rollback**, then **Rollback to this deploy**. Render keeps the last 5 on the free plan.
3. Open the site in a private window and check it works. Students get the old version the next time they open or reload the app.
4. **Render has now turned automatic deploys off.** That is good: the bad version cannot come back.
5. Undo the change in the code too, through a pull request:
   `git checkout -b undo-bad-change main`, then `git revert <commit>` (for a merge commit: `git revert -m 1 <commit>`).
6. When that pull request is merged, turn deploys on again: Render > **Settings** > **Auto-Deploy** > **After CI Checks Pass**.

## Undo a bad server release

In `worker/`:

1. `npx wrangler deployments list` shows the versions, newest last. Copy the id of the last good one.
2. `npx wrangler rollback <version-id>`
3. Check `https://smart-mail-app-n3nd.onrender.com/api/health`.

This changes only the code. **The database stays as it is.** So a database change must only add things: never rename or drop a column that the version before still uses.

## Undo a bad AI server release

1. `npx clasp list-versions` shows the versions. Pick the last good number.
2. `npx clasp deploy -i <deployment id> -V <number> -d "Rollback"`. The deployment id is the part of `SCRIPT_URL` in `worker/wrangler.jsonc` between `/s/` and `/exec`. Always give `-i`, or the address changes and the app cannot find it.

## If the database is damaged

Stop and think first: going back in time also removes everything saved since then.

1. `npx wrangler d1 time-travel info smart-mail` (in `worker/`) shows whether an earlier moment can be restored.
2. `npx wrangler d1 time-travel restore smart-mail --timestamp=<time>` restores it.

No email is ever in the database, so no mail can be lost this way.
