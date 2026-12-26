// Members (one row per device), sign-ins and roles. A port of Admin.js for "Sign in with Google" users:
// the email always comes from Google, never from the request. The main admin (owner) can never be
// blocked, removed or demoted, and admins named in the settings can't be changed from the app.
// Private-link copies (the old per-friend Apps Script copies, no Google key) stay on the Apps Script server.
import { annAdminList, annFields, audit } from './announce.ts';
import { busy } from './auth.ts';
import { aiOff, signupsOff } from './switches.ts';
import { type Env, Problem, EMAIL_RE, cleanName, getSetting, nowIso, sameText, sha256Hex } from './util.ts';

// Higher than the Apps Script server (500 members, 15 new an hour): a database can take a campus launch.
export const MEMBER_LIMIT = 20000, NEW_PER_HOUR = 4000, SIGNINS_PER_HOUR = 6000, DEVICES_EACH = 5, SIGNIN_KEEP = 1000;
// "Last active" is written at most twice a day per device: one more write for each open would use up the free plan.
const SEEN_EVERY = 12 * 3600000;
const STATUSES = ['active', 'blocked', 'removed'];

interface Row { member: string; secret_hash: string; name: string; email: string; joined: string; last_seen: string; status: string; role: string }

export async function ownerEmail(env: Env): Promise<string> { return (await getSetting(env, 'owner_email')).toLowerCase(); }
export async function adminEmails(env: Env): Promise<string[]> {
  return (await getSetting(env, 'admin_emails')).toLowerCase().split(/[\s,;]+/).filter((e) => EMAIL_RE.test(e));
}

// 'owner', 'admin' or 'member'.
export async function roleOf(env: Env, emailIn: string): Promise<string> {
  const email = String(emailIn || '').toLowerCase();
  if (!email) return 'member';
  if (email === await ownerEmail(env)) return 'owner';
  if ((await adminEmails(env)).includes(email)) return 'admin';
  const r = await env.DB.prepare("SELECT 1 FROM members WHERE email = ? AND role = 'admin' AND status = 'active' LIMIT 1").bind(email).first();
  return r ? 'admin' : 'member';
}

function validIds(p: { member?: unknown; secret?: unknown }): boolean {
  return /^[a-f0-9]{32}$/.test(String(p.member || '')) && /^[a-f0-9]{64}$/.test(String(p.secret || ''));
}
// One status for a person from their rows: removed beats blocked beats active.
function personStatus(rows: Row[]): string {
  return rows.some((m) => m.status === 'removed') ? 'removed' : rows.some((m) => m.status === 'blocked') ? 'blocked' : 'active';
}

// May this person use Smart Mail? '' = not in the list (anyone with an SRM account may join, so not refused).
export async function statusOf(env: Env, email: string): Promise<string> {
  const rows = (await env.DB.prepare("SELECT * FROM members WHERE email = ? AND status != 'pending'").bind(email).all<Row>()).results;
  return rows.length ? personStatus(rows) : '';
}

async function signIn(env: Env, name: string, email: string, device: unknown, first: boolean): Promise<void> {
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO sign_ins (at, name, email, device, first) VALUES (?, ?, ?, ?, ?)').bind(nowIso(), name, email, cleanName(device, 40), first ? 1 : 0),
      env.DB.prepare('DELETE FROM sign_ins WHERE id <= (SELECT MAX(id) FROM sign_ins) - ?').bind(SIGNIN_KEEP)
    ]);
  } catch { /* history is optional */ }
}

// A device introduces itself after a Google sign-in. p: { member, secret, name, device }.
export async function join(env: Env, p: { member?: unknown; secret?: unknown; name?: unknown; device?: unknown }, email: string) {
  if (!validIds(p)) return { ok: false, error: 'Bad member' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Bad email' };
  const name = cleanName(p.name, 60) || email.split('@')[0];
  const member = String(p.member), hash = await sha256Hex(String(p.secret)), now = nowIso();
  const same = await env.DB.prepare('SELECT * FROM members WHERE member = ?').bind(member).first<Row>();
  if (same) {
    // A device row belongs to one person for good. Moving it to another account would take a block away from the
    // first one (the app makes new ids when another account signs in).
    if (!sameText(same.secret_hash, hash) || same.email.toLowerCase() !== email) return { ok: false, error: 'Bad member' };
    await env.DB.prepare('UPDATE members SET name = ?, last_seen = ? WHERE member = ?').bind(name, now, member).run();
    return Object.assign({ ok: true, status: same.status }, await annFields(env));
  }
  const known = (await env.DB.prepare("SELECT * FROM members WHERE email = ? AND status != 'pending'").bind(email).all<Row>()).results;
  // Counting reads every row, so only when the table could be full (the highest row number is one read).
  const top = (await env.DB.prepare('SELECT MAX(rowid) AS n FROM members').first<{ n: number | null }>())?.n || 0;
  const count = top < MEMBER_LIMIT ? top : (await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE status != 'pending'").first<{ n: number }>())!.n;
  if (known.length) {
    // The same person on a new device, or after signing out and in again: not a new member. Their first join
    // date, status (blocked stays blocked) and role carry over; only a sign-in is logged.
    if (count >= MEMBER_LIMIT && known.length < 2) return { ok: false, error: 'Member list is full' };
    if (await busy(env, 'signins', SIGNINS_PER_HOUR, 3600000)) return { ok: false, error: 'Too many sign-ins right now. Try again in an hour.' };
    const first = known.reduce((a, b) => (a.joined <= b.joined ? a : b));
    const st = personStatus(known);
    const role = st === 'active' && known.some((m) => m.role === 'admin') ? 'admin' : '';
    const steps = [env.DB.prepare('INSERT INTO members (member, secret_hash, name, email, joined, last_seen, status, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(member, hash, name, email, first.joined, now, st, role)];
    // At most 5 devices each: the longest-unused ones go.
    if (known.length >= DEVICES_EACH) {
      known.slice().sort((a, b) => a.last_seen.localeCompare(b.last_seen)).slice(0, known.length - (DEVICES_EACH - 1))
        .forEach((m) => steps.push(env.DB.prepare('DELETE FROM members WHERE member = ?').bind(m.member)));
    }
    await env.DB.batch(steps);
    await signIn(env, name, email, p.device, false);
    return Object.assign({ ok: true, status: st }, await annFields(env));
  }
  if (count >= MEMBER_LIMIT) return { ok: false, error: 'Member list is full' };
  if (await signupsOff(env)) return { ok: false, error: 'New sign-ups are paused for now. Please try again later.', code: 'signups_off' };
  if (await busy(env, 'joins', NEW_PER_HOUR, 3600000)) return { ok: false, error: 'Too many new members right now. Try again in an hour.' };
  await env.DB.prepare("INSERT INTO members (member, secret_hash, name, email, joined, last_seen, status, role) VALUES (?, ?, ?, ?, ?, ?, 'active', '')")
    .bind(member, hash, name, email, now, now).run();
  await signIn(env, name, email, p.device, true);
  return Object.assign({ ok: true, status: 'active' }, await annFields(env));
}

// A device checks whether it is still allowed. It must belong to the person Google says this is.
export async function ping(env: Env, p: { member?: unknown; secret?: unknown }, email: string) {
  if (!validIds(p)) return { ok: false, error: 'Bad member' };
  const m = await env.DB.prepare('SELECT * FROM members WHERE member = ?').bind(String(p.member)).first<Row>();
  if (!m || !sameText(m.secret_hash, await sha256Hex(String(p.secret))) || m.email.toLowerCase() !== email) return { ok: true, status: 'unknown' };
  if (Date.now() - new Date(m.last_seen).getTime() > SEEN_EVERY) await env.DB.prepare('UPDATE members SET last_seen = ? WHERE member = ?').bind(nowIso(), m.member).run();
  return Object.assign({ ok: true, status: m.status, aiOff: await aiOff(env) }, await annFields(env));
}

// ---------- Admin only ----------
export async function membersList(env: Env) {
  const owner = await ownerEmail(env), fixed = await adminEmails(env);
  // The database groups the devices into people (the free plan gives the Worker 10 ms for each request).
  // "newest" is the last-used device's time, id and name in one text, so one pass finds all three (a time is
  // always 24 characters and an id 32).
  const rows = (await env.DB.prepare(`SELECT email, MAX(last_seen || member || name) AS newest, MIN(joined) AS joined, COUNT(*) AS devices, MAX(role = 'admin') AS admin,
      CASE WHEN MAX(status = 'removed') THEN 'removed' WHEN MAX(status = 'blocked') THEN 'blocked' WHEN MAX(status = 'pending') THEN 'pending' ELSE 'active' END AS st
    FROM members GROUP BY email ORDER BY newest DESC`).all<{ email: string; newest: string; joined: string; devices: number; admin: number; st: string }>()).results;
  const people = rows.map((m) => {
    const isFixed = m.email === owner || fixed.includes(m.email);
    return { member: m.newest.slice(24, 56), name: m.newest.slice(56), email: m.email, status: m.st, devices: m.devices,
      role: m.email === owner ? 'owner' : m.admin || isFixed ? 'admin' : 'member', fixed: isFixed, joined: m.joined, lastSeen: m.newest.slice(0, 24) };
  });
  const signIns = (await env.DB.prepare('SELECT at, name, email, device, first FROM sign_ins ORDER BY id DESC LIMIT 300').all<{ at: string; name: string; email: string; device: string; first: number }>()).results
    .map((s) => ({ at: s.at, name: s.name, email: s.email, device: s.device, first: !!s.first }));
  const ann = await annFields(env);
  return { ok: true, owner, configAdmins: fixed, announcement: ann.announcement, announcements: await annAdminList(env), signIns, members: people };
}

// The person a member id belongs to, with all their devices. Throws if it can't be changed.
async function findPerson(env: Env, memberIn: unknown): Promise<{ m: Row; all: Row[] }> {
  const member = String(memberIn || '');
  if (!/^[a-f0-9]{32}$/.test(member)) throw new Problem('Bad member');
  const m = await env.DB.prepare('SELECT * FROM members WHERE member = ?').bind(member).first<Row>();
  if (!m) throw new Problem('Member not found', 404);
  const email = m.email.toLowerCase();
  if (email === await ownerEmail(env)) throw new Problem('Nobody can change the main admin', 403);
  if ((await adminEmails(env)).includes(email)) throw new Problem('This admin is set in the server settings (ADMIN_EMAILS). Change it there.', 403);
  const all = (await env.DB.prepare('SELECT * FROM members WHERE email = ?').bind(email).all<Row>()).results;
  return { m, all };
}

export async function setMember(env: Env, member: unknown, status: unknown, by: string) {
  const st = String(status || '');
  if (st !== 'forget' && st !== 'decline' && !STATUSES.includes(st)) throw new Problem('Bad status');
  const { m, all } = await findPerson(env, member);
  if (st === 'decline') {
    const waiting = all.filter((x) => x.status === 'pending');
    if (!waiting.length) throw new Problem('Nothing is waiting for approval');
    await env.DB.batch(waiting.map((x) => env.DB.prepare('DELETE FROM members WHERE member = ?').bind(x.member)));
    await audit(env, by, 'declined a private-link copy', m.email, m.name);
    return { ok: true, member: m.member, status: 'decline' };
  }
  if (st === 'forget') {
    // Deleting the rows also lets them join again later.
    await env.DB.prepare('DELETE FROM members WHERE lower(email) = ?').bind(m.email.toLowerCase()).run();
    await audit(env, by, 'member deleted from list', m.email, m.name);
    return { ok: true, member: m.member, status: 'forget' };
  }
  // Blocked or removed people lose admin.
  await env.DB.prepare("UPDATE members SET status = ?, role = CASE WHEN ? != 'active' AND role = 'admin' THEN 'member' ELSE role END WHERE lower(email) = ?")
    .bind(st, st, m.email.toLowerCase()).run();
  await audit(env, by, 'member set to ' + st, m.email, m.name);
  return { ok: true, member: m.member, status: st };
}

export async function setRole(env: Env, member: unknown, roleIn: unknown, by: string) {
  const role = String(roleIn || '');
  if (role !== 'admin' && role !== 'member') throw new Problem('Bad role');
  const { m, all } = await findPerson(env, member);
  if (role === 'admin' && all.some((x) => x.status !== 'active')) throw new Problem('Allow them again first');
  await env.DB.prepare('UPDATE members SET role = ? WHERE lower(email) = ?').bind(role, m.email.toLowerCase()).run();
  await audit(env, by, role === 'admin' ? 'made admin' : 'removed admin', m.email, m.name);
  return { ok: true, member: m.member, role };
}
