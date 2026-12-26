// Who sent a request: the Google key from the app (Authorization: Bearer …) is checked with Google once,
// then remembered by its hash until it runs out. Requests are counted per person, only after Google has said who it
// is: made-up keys are refused by Google, write nothing here and take nothing from anybody else's allowance.
import { type Env, Problem, getSetting, sha256Hex } from './util.ts';

// Per person, per 10 minutes.
export const LIMITS = { person: 300 };

// Counts one request in a time window and says whether it went over max.
export async function limitHit(env: Env, name: string, max: number, windowMs = 600000): Promise<boolean> {
  const now = Date.now(), slot = name + ':' + Math.floor(now / windowMs);
  const row = await env.DB.prepare('INSERT INTO limits (slot, n, expires) VALUES (?, 1, ?) ON CONFLICT (slot) DO UPDATE SET n = n + 1 RETURNING n')
    .bind(slot, now + windowMs).first<{ n: number }>();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM limits WHERE expires < ?').bind(now).run();
  return !!row && row.n > max;
}

// The same for a big limit, without a database write for every request: this copy of the server counts in memory and
// adds to the shared count in the database once every STEP. A normal student never gets there; someone sending
// hundreds of requests does. (Cloudflare can run several copies, so the limit can be passed by a few STEPs.)
const STEP = 20;
const memory = new WeakMap<object, Map<string, number>>();
export async function busy(env: Env, name: string, max: number, windowMs = 600000): Promise<boolean> {
  if (max < STEP * 10) return limitHit(env, name, max, windowMs);
  const now = Date.now(), slot = name + ':' + Math.floor(now / windowMs);
  let seen = memory.get(env.DB);
  if (!seen || seen.size > 20000) { seen = new Map(); memory.set(env.DB, seen); }
  const n = (seen.get(slot) || 0) + 1;
  seen.set(slot, n);
  if (n % STEP) return n > max;
  const row = await env.DB.prepare('INSERT INTO limits (slot, n, expires) VALUES (?, ?, ?) ON CONFLICT (slot) DO UPDATE SET n = n + excluded.n RETURNING n')
    .bind(slot, STEP, now + windowMs).first<{ n: number }>();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM limits WHERE expires < ?').bind(now).run();
  if (row && row.n > max) seen.set(slot, Math.max(n, max)); // over: refuse the rest of this window here too
  return !!row && row.n > max;
}

// Only college accounts may sign in: ALLOWED_DOMAINS in wrangler.jsonc. The main admin and the admins named in the
// settings always can, so a wrong setting never locks them out.
export async function allowedAccount(env: Env, email: string): Promise<boolean> {
  const domains = String(env.ALLOWED_DOMAINS || 'srmap.edu.in').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  const at = email.split('@').pop() || '';
  if (domains.includes(at)) return true;
  if (email === (await getSetting(env, 'owner_email')).toLowerCase()) return true;
  return (await getSetting(env, 'admin_emails')).toLowerCase().split(/[\s,;]+/).includes(email);
}

const TOKEN_RE = /^[\w.\-~+/=]{20,4096}$/;

// The email for a Google key, or throws a Problem (401 sign in again, 429 busy).
export async function signedIn(env: Env, authHeader: string | null, fetcher: typeof fetch = fetch): Promise<string> {
  const token = /^Bearer (.+)$/.exec(authHeader || '')?.[1] || '';
  if (!TOKEN_RE.test(token)) throw new Problem('Sign in again', 401);
  const hash = (await sha256Hex(token)).slice(0, 40), now = Date.now();
  const known = await env.DB.prepare('SELECT email FROM token_cache WHERE hash = ? AND expires > ?').bind(hash, now).first<{ email: string }>();
  let email = known ? known.email : '';
  if (!email) {
    const info = await fetcher('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token));
    if (info.status !== 200) throw new Problem('Sign in again', 401);
    const j = await info.json() as { aud?: string; azp?: string; expires_in?: string | number };
    // The key must be made for Smart Mail's own sign-in, not for some other app.
    if (j.aud !== env.CLIENT_ID && j.azp !== env.CLIENT_ID) throw new Problem('Sign in again', 401);
    // The mail permission gives no email in tokeninfo, so Gmail says whose key it is.
    const prof = await fetcher('https://gmail.googleapis.com/gmail/v1/users/me/profile', { headers: { Authorization: 'Bearer ' + token } });
    if (prof.status !== 200) throw new Problem('Sign in again', 401);
    email = String(((await prof.json()) as { emailAddress?: string }).emailAddress || '').toLowerCase();
    if (!email) throw new Problem('Sign in again', 401);
    if (!(await allowedAccount(env, email))) throw new Problem('Smart Mail is only for college accounts (name@' + String(env.ALLOWED_DOMAINS || 'srmap.edu.in').trim().split(/[\s,;]+/)[0] + ').', 403, 'domain');
    const ttl = Math.max(60, Math.min(Number(j.expires_in) || 300, 3000)) * 1000;
    const steps = [
      env.DB.prepare('INSERT INTO token_cache (hash, email, expires) VALUES (?, ?, ?) ON CONFLICT (hash) DO UPDATE SET email = excluded.email, expires = excluded.expires').bind(hash, email, now + ttl)
    ];
    // Clearing out old keys reads the whole table, so only now and then (tests/load.test.js counts the rows).
    if (Math.random() < 0.005) steps.push(env.DB.prepare('DELETE FROM token_cache WHERE expires < ?').bind(now));
    await env.DB.batch(steps);
  }
  if (await busy(env, 'p:' + (await sha256Hex(email)).slice(0, 24), LIMITS.person)) throw new Problem('Busy, try again later', 429);
  return email;
}
