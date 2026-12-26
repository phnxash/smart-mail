// One-click unsubscribe (RFC 8058), a port of Unsub.js. After the person confirms in the app, the server sends
// the one POST a mailing list asks for in its headers. Only that address is contacted; nothing about the
// person is sent, and a member's unsubscribes are not written down. 40 a day each.
import { limitHit } from './auth.ts';
import { type Env, dayText, sha256Hex } from './util.ts';

export function unsubTarget(urlIn: unknown): { ok: true; host: string } | { ok: false; error: string } {
  const url = String(urlIn || '').trim();
  const m = /^https:\/\/([^/?#\s"'<>@]+)(\/[^\s"'<>]*)?$/i.exec(url);
  if (!m || url.length > 2000) return { ok: false, error: 'Not a safe https address' };
  let host = m[1].toLowerCase(), port = '';
  const pm = /^(.*):(\d{1,5})$/.exec(host);
  if (pm) { host = pm[1]; port = pm[2]; }
  if (port && port !== '443') return { ok: false, error: 'Unusual port' };
  if (/^\[/.test(host) || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || /^\d+$/.test(host) || /^0x/i.test(host)) return { ok: false, error: 'Addresses by number are not allowed' };
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return { ok: false, error: 'Not a normal website name' };
  if (/(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(host)) return { ok: false, error: 'Private addresses are not allowed' };
  return { ok: true, host };
}

export async function oneClickUnsub(env: Env, urlIn: unknown, email: string, fetcher: typeof fetch = fetch) {
  const t = unsubTarget(urlIn);
  if (!t.ok) return t;
  if (await limitHit(env, 'unsub:' + (await sha256Hex(email)).slice(0, 24) + ':' + dayText(), 40, 864e5)) return { ok: false, error: 'Too many unsubscribe requests today. Try again tomorrow.' };
  const res = await fetcher(String(urlIn).trim(), {
    method: 'POST', redirect: 'manual', body: 'List-Unsubscribe=One-Click',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SmartMail-Unsubscribe' }
  });
  const code = res.status;
  if (code >= 200 && code < 300) return { ok: true, status: code, host: t.host };
  if (code >= 300 && code < 400) return { ok: false, error: 'The sender asked to finish on their page.', redirected: true, host: t.host };
  return { ok: false, error: t.host + ' did not accept the request (answer ' + code + ').', host: t.host };
}
