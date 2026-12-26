// The API at POST /api/<action> (index.ts sends /api/* here and serves the app's files otherwise).
// Each API request carries the person's Google key (Authorization: Bearer …); the email always comes from
// Google, never from the request. Mail never comes here: the app reads Gmail straight from the browser.
import { annDelete, annFields, annAdminList, annSave, readAudit, setAnnouncement } from './announce.ts';
import { signedIn } from './auth.ts';
import { metrics, readReports, saveDateMiss, saveReport, saveStats, saveSurvey } from './insights.ts';
import { join, membersList, ownerEmail, ping, roleOf, setMember, setRole, statusOf } from './members.ts';
import { fetchExport, importExport } from './move.ts';
import { aiOff, setSwitch, switches } from './switches.ts';
import { oneClickUnsub } from './unsub.ts';
import { type Env, Problem, json } from './util.ts';

export const VERSION = '1';
const MAX_BODY = 20000;
type Body = Record<string, unknown>;

// Actions any signed-in person may use.
type Handler = (env: Env, b: Body, email: string, fetcher: typeof fetch) => Promise<unknown>;
const ANYONE: Record<string, Handler> = {
  join: (env, b, email) => join(env, b, email),
  ping: (env, b, email) => ping(env, b, email),
  report: (env, b) => saveReport(env, b),
  stats: (env, b, email) => saveStats(env, b, email),
  survey: (env, b, email) => saveSurvey(env, b, email),
  dateMiss: (env, b, email) => saveDateMiss(env, b, email),
  oneClickUnsub: (env, b, email, f) => oneClickUnsub(env, b.url, email, f),
  announcements: (env) => annFields(env).then((a) => Object.assign({ ok: true }, a)),
  // moveNeeded: the data has not come over from the Apps Script server yet (no main admin here), so the app
  // offers the move. Only the real main admin can do it: Apps Script decides that (move.ts).
  // status and aiOff: the Apps Script server asks this before the AI answers someone (memberNow_ in backend/Admin.js).
  whoami: async (env, _b, email) => ({ ok: true, email, role: await roleOf(env, email), status: await statusOf(env, email), aiOff: await aiOff(env), moveNeeded: !(await ownerEmail(env)) })
};
// Actions for admins (and the main admin) only, checked here for every request.
const ADMINS: Record<string, Handler> = {
  members: (env) => membersList(env),
  annList: async (env) => ({ ok: true, announcements: await annAdminList(env) }),
  audit: async (env) => ({ ok: true, audit: await readAudit(env, 200) }),
  reports: async (env) => ({ ok: true, reports: await readReports(env, 200) }),
  metrics: (env) => metrics(env),
  switches: async (env) => Object.assign({ ok: true }, await switches(env)),
  setSwitch: (env, b, email) => setSwitch(env, b, email),
  setMember: (env, b, email) => setMember(env, b.member, b.status, email),
  setRole: (env, b, email) => setRole(env, b.member, b.role, email),
  announce: (env, b, email) => setAnnouncement(env, b.text, email),
  annSave: (env, b, email) => annSave(env, b, email),
  annDelete: (env, b, email) => annDelete(env, b.id, email)
};
const WAIT_FOR_MOVE = ['join', 'ping', 'report', 'stats', 'survey', 'dateMiss'];
export const ACTIONS = Object.keys(ANYONE).concat(Object.keys(ADMINS), ['moveData']);

export async function handleApi(req: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  const url = new URL(req.url);
  try {
    if (url.pathname === '/api/health') {
      const db = await env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>().then((r) => !!r, () => false);
      return json({ ok: db, version: VERSION }, db ? 200 : 503);
    }
    const action = url.pathname.slice('/api/'.length);
    if (!ACTIONS.includes(action)) throw new Problem('Unknown action', 404);
    if (req.method !== 'POST') throw new Problem('Use POST', 405);
    // Only the app's own pages may call the API (another site can't make a signed-in person's browser do it).
    const origin = req.headers.get('Origin');
    const own = [url.origin].concat(String(env.APP_ORIGINS || '').split(/\s+/).filter(Boolean));
    if (origin && !own.includes(origin)) throw new Problem('Not allowed from another site', 403);
    const text = await req.text();
    if (text.length > MAX_BODY) throw new Problem('Too big', 413);
    let body: Body;
    try { body = text ? JSON.parse(text) : {}; } catch { throw new Problem('Bad request'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Problem('Bad request');
    const auth = req.headers.get('Authorization');
    const email = await signedIn(env, auth, fetcher);
    // Until the data has come over from the Apps Script server, nothing is written here: the old list decides
    // who is blocked, and the first move would replace these rows anyway. The app keeps going on what it knows.
    if (WAIT_FOR_MOVE.includes(action) && !(await ownerEmail(env))) throw new Problem('The server is moving. Try again in a few minutes.', 503);
    if (ANYONE[action]) return json(await ANYONE[action](env, body, email, fetcher));
    const role = await roleOf(env, email);
    if (action === 'moveData') {
      // Before the first move there is no main admin here yet: the Apps Script server decides who it is.
      const token = /^Bearer (.+)$/.exec(auth || '')![1];
      return json(await importExport(env, await fetchExport(env, token, fetcher), email, body.replace === true));
    }
    if (role !== 'owner' && role !== 'admin') throw new Problem('Admin only', 403);
    return json(await ADMINS[action](env, body, email, fetcher));
  } catch (e) {
    if (e instanceof Problem) return json(e.code ? { ok: false, error: e.message, code: e.code } : { ok: false, error: e.message }, e.status);
    console.error(JSON.stringify({ at: url.pathname, error: String(e instanceof Error ? e.message : e).slice(0, 200) })); // never bodies or keys
    return json({ ok: false, error: 'Server error, try again' }, 500);
  }
}
