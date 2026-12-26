// Who sent a request: the Google key from the app (Authorization: Bearer …) is checked with Google once,
// then remembered by its hash until it runs out. Request limits per person and for new keys, like the
// Apps Script server (C2), so nobody can use up the server for everybody else.
import { type Env, Problem, sha256Hex } from './util.ts';

// Per 10 minutes. newKey (for everyone together) leaves room for a whole campus signing in at once: tests/load.test.js.
export const LIMITS = { person: 300, newKey: 4000 };

// Counts one request in a time window and says whether it went over max.
export async function limitHit(env: Env, name: string, max: number, windowMs = 600000): Promise<boolean> {
  const now = Date.now(), slot = name + ':' + Math.floor(now / windowMs);
  const row = await env.DB.prepare('INSERT INTO limits (slot, n, expires) VALUES (?, 1, ?) ON CONFLICT (slot) DO UPDATE SET n = n + 1 RETURNING n')
    .bind(slot, now + windowMs).first<{ n: number }>();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM limits WHERE expires < ?').bind(now).run();
  return !!row && row.n > max;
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
    if (await limitHit(env, 'newkey', LIMITS.newKey)) throw new Problem('Busy, try again later', 429);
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
    const ttl = Math.max(60, Math.min(Number(j.expires_in) || 300, 3000)) * 1000;
    const steps = [
      env.DB.prepare('INSERT INTO token_cache (hash, email, expires) VALUES (?, ?, ?) ON CONFLICT (hash) DO UPDATE SET email = excluded.email, expires = excluded.expires').bind(hash, email, now + ttl)
    ];
    // Clearing out old keys reads the whole table, so only now and then.
    if (Math.random() < 0.02) steps.push(env.DB.prepare('DELETE FROM token_cache WHERE expires < ?').bind(now));
    await env.DB.batch(steps);
  }
  if (await limitHit(env, 'p:' + (await sha256Hex(email)).slice(0, 24), LIMITS.person)) throw new Problem('Busy, try again later', 429);
  return email;
}
