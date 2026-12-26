// The Smart Mail server (worker/): every API route, run against a real SQLite database with the real migration
// (node:sqlite standing in for Cloudflare D1) and a made-up Google. Nothing reaches Google or Cloudflare.
// Run with:  node tests/worker.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}

// ---------- A D1 stand-in on node:sqlite (the calls the server uses: prepare/bind/first/all/run, batch) ----------
function d1() {
  const db = new DatabaseSync(':memory:');
  const MIG = path.join(__dirname, '..', 'worker', 'migrations');
  fs.readdirSync(MIG).sort().forEach((f) => db.exec(fs.readFileSync(path.join(MIG, f), 'utf8')));
  const norm = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));
  const plain = (r) => (r ? Object.assign({}, r) : null);
  function stmt(sql, args) {
    return {
      sql, args,
      bind: (...a) => stmt(sql, a),
      first: async (col) => { const r = plain(db.prepare(sql).get(...norm(args))); return r && col ? r[col] : r; },
      all: async () => ({ results: db.prepare(sql).all(...norm(args)).map(plain) }),
      run: async () => { const r = db.prepare(sql).run(...norm(args)); return { meta: { changes: Number(r.changes) } }; }
    };
  }
  return {
    raw: db,
    prepare: (sql) => stmt(sql, []),
    batch: async (list) => {
      db.exec('BEGIN');
      try { const out = list.map((s) => db.prepare(s.sql).run(...norm(s.args))); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
    }
  };
}

// ---------- A made-up Google: tokens map to people ----------
const CLIENT = 'test-client.apps.googleusercontent.com';
const PEOPLE = { 'tok-owner-aaaaaaaaaaaaaaaa': 'owner@srmap.edu.in', 'tok-admin-aaaaaaaaaaaaaaaa': 'admin@srmap.edu.in', 'tok-ravi-aaaaaaaaaaaaaaaaa': 'ravi@srmap.edu.in',
  'tok-sita-aaaaaaaaaaaaaaaaa': 'sita@srmap.edu.in', 'tok-other-app-aaaaaaaaaaaa': 'x@srmap.edu.in', 'tok-new1-aaaaaaaaaaaaaaaaa': 'new1@srmap.edu.in', 'tok-new2-aaaaaaaaaaaaaaaaa': 'new2@srmap.edu.in' };
const reply = (status, body) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
function google(calls, extra) {
  return async (url, init) => {
    url = String(url);
    calls.push(url.split('?')[0]);
    if (extra) { const r = await extra(url, init); if (r) return r; }
    if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
      const t = decodeURIComponent(url.split('access_token=')[1]);
      if (!PEOPLE[t]) return reply(400, { error: 'invalid_token' });
      return reply(200, { aud: t.startsWith('tok-other-app') ? 'someone-else' : CLIENT, expires_in: '3500' });
    }
    if (url.startsWith('https://gmail.googleapis.com/gmail/v1/users/me/profile')) {
      const t = init.headers.Authorization.slice(7);
      return PEOPLE[t] ? reply(200, { emailAddress: PEOPLE[t].toUpperCase() }) : reply(401, {});
    }
    return reply(404, {});
  };
}

(async () => {
  const W = await import('../worker/src/api.ts');
  const A = await import('../worker/src/auth.ts');
  const I = await import('../worker/src/insights.ts');
  const U = await import('../worker/src/unsub.ts');
  const env = { DB: d1(), CLIENT_ID: CLIENT, SCRIPT_URL: 'https://script.example/exec', APP_ORIGINS: 'https://smart-mail-app.example' };
  const calls = [];
  let extra = null;
  const fetcher = google(calls, (u, i) => extra && extra(u, i));
  async function api(action, body, token, opt) {
    opt = opt || {};
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (opt.origin) headers.Origin = opt.origin;
    const req = new Request('https://smart-mail.test/api/' + action, { method: opt.method || 'POST', headers, body: opt.method === 'GET' ? undefined : (opt.raw !== undefined ? opt.raw : JSON.stringify(body || {})) });
    const res = await W.handleApi(req, env, fetcher);
    return Object.assign({ http: res.status }, await res.json());
  }
  const ids = (n) => ({ member: n.repeat(32).slice(0, 32), secret: n.repeat(64).slice(0, 64) });
  const OWNER = 'tok-owner-aaaaaaaaaaaaaaaa', ADMIN = 'tok-admin-aaaaaaaaaaaaaaaa', RAVI = 'tok-ravi-aaaaaaaaaaaaaaaaa', SITA = 'tok-sita-aaaaaaaaaaaaaaaaa';
  await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('owner_email', 'owner@srmap.edu.in'), ('admin_emails', 'admin@srmap.edu.in')").run();

  // ---------- The doors ----------
  const h = await W.handleApi(new Request('https://smart-mail.test/api/health'), env, fetcher);
  check('health says the database answers', [h.status, (await h.json()).ok], [200, true]);
  check('an unknown action is 404', (await api('deleteEverything', {}, RAVI)).http, 404);
  check('GET is refused (405)', (await api('whoami', null, RAVI, { method: 'GET' })).http, 405);
  check('another site cannot call it (403)', (await api('whoami', {}, RAVI, { origin: 'https://evil.example' })).http, 403);
  check('the app’s own page can', (await api('whoami', {}, RAVI, { origin: 'https://smart-mail.test' })).http, 200);
  check('so can the app on its usual address (Render passes /api/ on to this server)', (await api('whoami', {}, RAVI, { origin: 'https://smart-mail-app.example' })).http, 200);
  check('a look-alike address cannot', (await api('whoami', {}, RAVI, { origin: 'https://smart-mail-app.example.evil.example' })).http, 403);
  check('bad JSON is 400', (await api('whoami', null, RAVI, { raw: '{nope' })).http, 400);
  check('a huge body is refused (413)', (await api('report', null, RAVI, { raw: JSON.stringify({ msg: 'x'.repeat(30000) }) })).http, 413);
  check('no Google key: sign in again (401)', [(await api('whoami', {})).http, (await api('whoami', {})).error], [401, 'Sign in again']);
  check('a key Google does not know: 401', (await api('whoami', {}, 'tok-unknown-aaaaaaaaaaaaa')).http, 401);
  check('a key made for another app: 401', (await api('whoami', {}, 'tok-other-app-aaaaaaaaaaaa')).http, 401);
  const who = await api('whoami', {}, RAVI);
  check('the email comes from Google (lower case), never the request', [who.email, who.role], ['ravi@srmap.edu.in', 'member']);
  calls.length = 0;
  await api('whoami', { email: 'owner@srmap.edu.in' }, RAVI);
  check('a key already checked does not ask Google again', calls, []);
  check('an email in the request is ignored', (await api('whoami', { email: 'owner@srmap.edu.in' }, RAVI)).role, 'member');
  check('the main admin is the owner', (await api('whoami', {}, OWNER)).role, 'owner');
  check('admins from the settings are admins', (await api('whoami', {}, ADMIN)).role, 'admin');
  check('the cache keeps a hash of the key, never the key', (await env.DB.prepare('SELECT hash FROM token_cache').all()).results.every((r) => !/^tok-/.test(r.hash) && r.hash.length === 40), true);

  // ---------- Joining and devices ----------
  const j1 = await api('join', Object.assign(ids('a'), { name: 'Ravi <b>', device: 'Windows Chrome' }), RAVI);
  check('a new person joins as active', [j1.ok, j1.status], [true, 'active']);
  check('names are cleaned', (await env.DB.prepare('SELECT name FROM members').first()).name, 'Ravi b');
  check('the device secret is kept only as a hash', (await env.DB.prepare('SELECT secret_hash FROM members').first()).secret_hash === 'a'.repeat(64), false);
  check('a first sign-in is logged', (await env.DB.prepare('SELECT email, device, first FROM sign_ins').all()).results, [{ email: 'ravi@srmap.edu.in', device: 'Windows Chrome', first: 1 }]);
  check('the same device again keeps its status', (await api('join', ids('a'), RAVI)).status, 'active');
  check('the same device with a wrong secret is refused', (await api('join', { member: 'a'.repeat(32), secret: 'b'.repeat(64) }, RAVI)).error, 'Bad member');
  check('made-up ids are refused', (await api('join', { member: 'xyz', secret: 'abc' }, RAVI)).error, 'Bad member');
  await api('join', ids('b'), RAVI);
  check('a second device is the same person, not a new member', (await api('members', {}, OWNER)).members.length, 1);
  for (const d of ['c', 'd', 'e', 'f']) await api('join', ids(d), RAVI);
  check('at most 5 devices each: the longest-unused one goes', (await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE email = 'ravi@srmap.edu.in'").first()).n, 5);
  const p1 = await api('ping', ids('f'), RAVI);
  check('a check-in from your own device says your status', [p1.ok, p1.status], [true, 'active']);
  check('a device is "unknown" to anyone else', (await api('ping', ids('f'), SITA)).status, 'unknown');

  // ---------- Admin only ----------
  check('a member cannot see the members list (403)', [(await api('members', {}, RAVI)).http, (await api('members', {}, RAVI)).error], [403, 'Admin only']);
  await api('join', ids('9'), SITA);
  const list = await api('members', {}, ADMIN);
  check('admins see one row per person, newest activity first', list.members.map((m) => m.email), ['sita@srmap.edu.in', 'ravi@srmap.edu.in']);
  check('the list shows devices and roles', list.members.find((m) => m.email === 'ravi@srmap.edu.in').devices, 5);
  check('the list includes the sign-in history', list.signIns.length >= 2, true);
  const sita = list.members.find((m) => m.email === 'sita@srmap.edu.in').member;
  check('an admin can make someone an admin', (await api('setRole', { member: sita, role: 'admin' }, OWNER)).role, 'admin');
  check('and they are one', (await api('whoami', {}, SITA)).role, 'admin');
  const ravi = list.members.find((m) => m.email === 'ravi@srmap.edu.in').member;
  check('blocking works on every device of the person', (await api('setMember', { member: ravi, status: 'blocked' }, SITA)).status, 'blocked');
  check('every device is blocked', (await env.DB.prepare("SELECT DISTINCT status FROM members WHERE email = 'ravi@srmap.edu.in'").all()).results, [{ status: 'blocked' }]);
  check('a blocked person learns it on check-in', (await api('ping', ids('f'), RAVI)).status, 'blocked');
  check('a blocked person stays blocked on a new device', (await api('join', ids('7'), RAVI)).status, 'blocked');
  check('a blocked person cannot be made admin', (await api('setRole', { member: ravi, role: 'admin' }, OWNER)).error, 'Allow them again first');
  await api('join', ids('8'), OWNER);
  const ownerRow = (await env.DB.prepare("SELECT member FROM members WHERE email = 'owner@srmap.edu.in'").first()).member;
  check('nobody can change the main admin', (await api('setMember', { member: ownerRow, status: 'blocked' }, SITA)).error, 'Nobody can change the main admin');
  check('a bad status is refused', (await api('setMember', { member: ravi, status: 'pending' }, OWNER)).http, 400);
  check('blocking an admin takes admin away', await (async () => { await api('setMember', { member: sita, status: 'blocked' }, OWNER); return (await api('whoami', {}, SITA)).role; })(), 'member');
  check('a blocked former admin cannot use admin actions', (await api('members', {}, SITA)).http, 403);
  check('forget deletes the person (they may join again)', [(await api('setMember', { member: ravi, status: 'forget' }, OWNER)).status,
    (await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE email = 'ravi@srmap.edu.in'").first()).n], ['forget', 0]);
  check('every admin action is in the audit log', (await api('audit', {}, OWNER)).audit.map((a) => a.action).reverse(),
    ['made admin', 'member set to blocked', 'member set to blocked', 'member deleted from list']);

  // ---------- Announcements ----------
  check('an empty message is refused', (await api('annSave', { text: '   ' }, OWNER)).error, 'Write a message first.');
  check('an expiry in the past is refused', (await api('annSave', { text: 'x', expires: '2020-01-01' }, OWNER)).error, 'The expiry must be in the future.');
  const a1 = await api('annSave', { text: 'Mid-sems start Monday' }, OWNER);
  await api('annSave', { text: 'Pinned note', pinned: true }, OWNER);
  const seen = await api('announcements', {}, RAVI);
  check('everyone sees messages, pinned first, without who wrote them', [seen.announcements.map((a) => a.text), 'by' in seen.announcements[0]], [['Pinned note', 'Mid-sems start Monday'], false]);
  check('a join answer carries the messages too', (await api('join', ids('6'), RAVI)).announcements.length, 2);
  check('editing keeps the id', (await api('annSave', { id: a1.id, text: 'Mid-sems start Tuesday' }, OWNER)).id, a1.id);
  check('deleting removes it', (await api('annDelete', { id: a1.id }, OWNER)).announcements.map((a) => a.text), ['Pinned note']);
  check('a member cannot post (403)', (await api('annSave', { text: 'hi' }, RAVI)).http, 403);
  for (let i = 0; i < 6; i++) await api('annSave', { text: 'note ' + i }, OWNER);
  check('at most 5 messages are shown at once', (await api('announcements', {}, RAVI)).announcements.length, 5);

  // ---------- Crash reports, counts, survey, metrics ----------
  await api('report', { v: 'v81', name: 'TypeError', msg: 'failed for ravi@srmap.edu.in at https://x.example/a 123456', at: 'app.js:10:5', screen: 'today', browser: 'Chrome 140', kind: 'error' }, RAVI);
  const reps = (await api('reports', {}, OWNER)).reports;
  check('crash reports are cleaned again on the server', reps[0].msg, 'failed for [address] at [link] [n]');
  check('crash reports have no email column', (await env.DB.prepare('PRAGMA table_info(error_reports)').all()).results.some((c) => /email|user/.test(c.name)), false);
  check('counts are checked', I.cleanCounts({ found: -3, fixed: 9999, reminded: '2', day: '1999-01-01' }, '2026-12-26'), { day: '2026-12-26', found: 0, fixed: 500, reminded: 2, first: '2026-12-26' });
  await api('stats', { found: 2, fixed: 1, reminded: 0 }, RAVI);
  await api('stats', { found: 3, fixed: 0, reminded: 4 }, RAVI);
  const dc = await env.DB.prepare('SELECT user_hash, found, fixed, reminded FROM daily_counts').all();
  check('the same day adds up', [dc.results.length, dc.results[0].found, dc.results[0].reminded], [1, 5, 4]);
  check('counts sit under a scrambled id, not the email', /@/.test(dc.results[0].user_hash) || dc.results[0].user_hash.length !== 16, false);
  check('a survey answer is saved without identity', [(await api('survey', { saved: 'yes', wrong: 'call me at 9876543210' }, RAVI)).ok,
    (await env.DB.prepare('SELECT saved, wrong FROM survey').first())], [true, { saved: 'yes', wrong: 'call me at [number]' }]);
  const m = await api('metrics', {}, OWNER);
  check('"Is it helping?" counts this week', [m.weeklyActive, m.deadlinesFound, m.reminders, m.survey.answers.yes, m.crashes], [1, 5, 4, 1, 1]);
  check('metrics are admin only', (await api('metrics', {}, RAVI)).http, 403);

  // ---------- One-click unsubscribe ----------
  check('only normal https addresses', ['http://x.com/u', 'https://10.0.0.1/u', 'https://localhost/u', 'https://a.example:8443/u'].map((u) => U.unsubTarget(u).ok), [false, false, false, false]);
  let sent = null;
  extra = (u, i) => (u.startsWith('https://list.example') ? (sent = { u, i }, Promise.resolve(new Response('', { status: 200 }))) : null);
  const un = await api('oneClickUnsub', { url: 'https://list.example/unsub?id=1' }, RAVI);
  check('the one POST is sent, without following redirects', [un.ok, sent.i.method, sent.i.redirect, sent.i.body], [true, 'POST', 'manual', 'List-Unsubscribe=One-Click']);
  extra = null;

  // ---------- Launch fixes ----------
  // B7: a blocked person cannot give their blocked device to another account to get in again.
  const NEW1 = 'tok-new1-aaaaaaaaaaaaaaaaa', NEW2 = 'tok-new2-aaaaaaaaaaaaaaaaa';
  const n1 = ids('1');
  await api('join', n1, NEW1);
  await api('setMember', { member: n1.member, status: 'blocked' }, OWNER);
  check('B7 another account cannot take over a blocked device', (await api('join', n1, NEW2)).ok, false);
  check('B7 the block stays with the person', [(await api('ping', n1, NEW1)).status, (await api('join', ids('2'), NEW1)).status], ['blocked', 'blocked']);
  check('B7 and the other account can still join with its own device', (await api('join', ids('3'), NEW2)).status, 'active');
  await api('setMember', { member: n1.member, status: 'forget' }, OWNER);
  // B8: junk keys take nothing from anybody else, and write nothing.
  const rowsNow = () => env.DB.raw.prepare('SELECT (SELECT COUNT(*) FROM limits) + (SELECT COUNT(*) FROM token_cache) AS n').get().n;
  const rows0 = rowsNow();
  const junk = [];
  for (let i = 0; i < 4500; i++) junk.push((await api('whoami', {}, 'junk-key-' + i + '-aaaaaaaaaaaaaaaa')).http);
  check('B8 4,500 junk keys are all refused with 401', junk.every((x) => x === 401), true);
  check('B8 they write nothing', rowsNow(), rows0);
  PEOPLE['tok-fresh-aaaaaaaaaaaaaaaa'] = 'fresh@srmap.edu.in';
  check('B8 a new student can still sign in right after', (await api('join', ids('4'), 'tok-fresh-aaaaaaaaaaaaaaaa')).status, 'active');
  // B9: only college accounts; the setting can add another college; admins are never locked out.
  Object.assign(PEOPLE, { 'tok-gmail-aaaaaaaaaaaaaaaa': 'someone@gmail.com', 'tok-trick-aaaaaaaaaaaaaaaa': 'x@srmap.edu.in.evil.com', 'tok-trick2-aaaaaaaaaaaaaaa': 'x@notsrmap.edu.in', 'tok-kit-aaaaaaaaaaaaaaaaaa': 'p@kaverytech.ac.in', 'tok-outside-admin-aaaaaaaa': 'helper@gmail.com' });
  const out9 = await api('join', ids('5'), 'tok-gmail-aaaaaaaaaaaaaaaa');
  check('B9 a personal Gmail account is refused, with a code the app can explain', [out9.http, out9.code], [403, 'domain']);
  check('B9 so are look-alike domains', [(await api('whoami', {}, 'tok-trick-aaaaaaaaaaaaaaaa')).http, (await api('whoami', {}, 'tok-trick2-aaaaaaaaaaaaaaa')).http], [403, 403]);
  check('B9 another college is refused…', (await api('whoami', {}, 'tok-kit-aaaaaaaaaaaaaaaaaa')).http, 403);
  env.ALLOWED_DOMAINS = 'srmap.edu.in kaverytech.ac.in';
  check('B9 …until the setting allows it', (await api('whoami', {}, 'tok-kit-aaaaaaaaaaaaaaaaaa')).http, 200);
  delete env.ALLOWED_DOMAINS;
  env.DB.raw.exec("UPDATE settings SET value = 'admin@srmap.edu.in, helper@gmail.com' WHERE key = 'admin_emails'");
  check('B9 an admin named in the settings can always sign in', (await api('whoami', {}, 'tok-outside-admin-aaaaaaaa')).role, 'admin');
  // F39: switches.
  check('F39 a member cannot use the switches', (await api('setSwitch', { id: 'ai', status: 'off' }, RAVI)).http, 403);
  check('F39 sign-ups off', (await api('setSwitch', { id: 'signups', status: 'off' }, OWNER)).signupsOff, true);
  PEOPLE['tok-late-aaaaaaaaaaaaaaaaa'] = 'late@srmap.edu.in';
  check('F39 a new person is told, and not added', [(await api('join', ids('0'), 'tok-late-aaaaaaaaaaaaaaaaa')).code, env.DB.raw.prepare("SELECT COUNT(*) AS n FROM members WHERE email = 'late@srmap.edu.in'").get().n], ['signups_off', 0]);
  check('F39 people already in can still use it, also on a new device', (await api('join', ids('ab'), 'tok-fresh-aaaaaaaaaaaaaaaa')).status, 'active');
  await api('setSwitch', { id: 'signups', status: 'on' }, OWNER);
  check('F39 on again: they can join', (await api('join', ids('0'), 'tok-late-aaaaaaaaaaaaaaaaa')).status, 'active');
  await api('setSwitch', { id: 'ai', status: 'off' }, OWNER);
  check('F39 AI off: the AI server and the app are told', [(await api('whoami', {}, RAVI)).aiOff, (await api('ping', ids('0'), 'tok-late-aaaaaaaaaaaaaaaaa')).aiOff], [true, true]);
  await api('setSwitch', { id: 'ai', status: 'on' }, OWNER);
  check('F39 a made-up switch is refused', (await api('setSwitch', { id: 'owner_email', status: 'off' }, OWNER)).http, 400);
  await api('dateMiss', { kind: 'wrong', subject: 'secret' }, RAVI); await api('dateMiss', { kind: 'missing' }, RAVI); await api('dateMiss', { kind: 'missing' }, SITA);
  const mm = await api('metrics', {}, OWNER);
  check('F39 wrong and missing dates are counted, nothing else kept', [mm.datesWrong, mm.datesMissing, Object.keys(env.DB.raw.prepare('SELECT * FROM date_misses').get())], [1, 2, ['day', 'kind', 'n']]);
  check('F39 only the two kinds', (await api('dateMiss', { kind: 'x' }, RAVI)).ok, false);

  // ---------- Limits ----------
  // The big limit counts in memory and in the database, and still stops someone.
  let refused = 0;
  for (let i = 0; i < 330; i++) if ((await api('whoami', {}, 'tok-fresh-aaaaaaaaaaaaaaaa')).http === 429) refused++;
  check('one person sending 330 requests in ten minutes is stopped near 300', refused >= 25 && refused <= 60, true);
  A.LIMITS.person = 3;
  const many = [];
  for (let i = 0; i < 4; i++) many.push((await api('whoami', {}, 'tok-new1-aaaaaaaaaaaaaaaaa')).http);
  check('too many requests from one person: the 4th is 429, someone else is unaffected', [many, (await api('whoami', {}, 'tok-new2-aaaaaaaaaaaaaaaaa')).http], [[200, 200, 200, 429], 200]);
  A.LIMITS.person = 300;

  // ---------- Moving the data from the Apps Script server ----------
  const env2 = { DB: d1(), CLIENT_ID: CLIENT, SCRIPT_URL: 'https://script.example/exec' };
  const exportData = {
    ok: true, owner: 'owner@srmap.edu.in', admins: 'admin@srmap.edu.in', salt: 'old-salt',
    members: [{ member: 'c'.repeat(32), secretHash: 'd'.repeat(64), name: 'Old Friend', email: 'Friend@srmap.edu.in', joined: '2026-12-18T10:00:00.000Z', lastSeen: '2026-12-25T10:00:00.000Z', status: 'active', role: '' }],
    signIns: [{ at: '2026-12-25T10:00:00.000Z', name: 'Old Friend', email: 'friend@srmap.edu.in', device: 'Android Chrome', first: true }],
    announcements: [{ id: 'abc123', text: 'Welcome!', pinned: true, created: '2026-12-20T10:00:00.000Z', updated: '', expires: '', by: 'owner@srmap.edu.in' }],
    audit: [{ at: '2026-12-21T10:00:00.000Z', by: 'owner@srmap.edu.in', action: 'made admin', target: 'x', detail: '' }],
    reports: [], usage: [{ day: '2026-12-24', user: 'e'.repeat(16), found: 2, fixed: 0, reminded: 1, first: '2026-12-20' }], survey: []
  };
  let asked = null;
  const fx = google([], (u, i) => (u === 'https://script.example/exec' ? (asked = JSON.parse(i.body), reply(200, exportData)) : null));
  const move = async (token, body) => { const r = await W.handleApi(new Request('https://smart-mail.test/api/moveData', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(body || {}) }), env2, fx); return Object.assign({ http: r.status }, await r.json()); };
  const api2h = async (action, body, token) => { const r = await W.handleApi(new Request('https://smart-mail.test/api/' + action, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(body) }), env2, fx); return Object.assign({ http: r.status }, await r.json()); };
  const api2 = api2h;
  check('before the move, whoami says the data has not come over yet', (await api2('whoami', {}, OWNER)).moveNeeded, true);
  const early = await api2h('join', { member: 'f'.repeat(32), secret: 'a'.repeat(64), name: 'owner', device: 'Windows Chrome' }, OWNER);
  check('before the move, joining is refused for now (503), so nobody gets past a block in the old list', [early.http, early.ok], [503, false]);
  check('and so are check-ins and counts', [(await api2h('ping', { member: 'f'.repeat(32), secret: 'a'.repeat(64) }, OWNER)).http, (await api2h('stats', { found: 1 }, OWNER)).http, (await api2h('report', { v: 'v82' }, OWNER)).http, (await api2h('survey', { saved: 'yes' }, OWNER)).http], [503, 503, 503, 503]);
  check('nothing was written', (await env2.DB.prepare('SELECT COUNT(*) AS n FROM members').first()).n, 0);
  await env2.DB.prepare("INSERT INTO members (member, secret_hash, name, email, joined, last_seen, status, role) VALUES ('" + '9'.repeat(32) + "', '" + '8'.repeat(64) + "', 'x', 'x@srmap.edu.in', '2026-12-26T00:00:00Z', '2026-12-26T00:00:00Z', 'active', '')").run(); // a row made somehow before the move
  check('someone else cannot move the data (403)', (await move(RAVI)).http, 403);
  const mv = await move(OWNER);
  check('the first move works even though the main admin signed in here first (that row is replaced)', [mv.ok, mv.counts.members], [true, 1]);
  check('after the move, whoami no longer asks for it', (await api2('whoami', {}, OWNER)).moveNeeded, false);
  check('the move asks Apps Script for an export with the admin’s own key', [asked.action, asked.gtoken], ['export', OWNER]);
  check('the move copies everything and the counts match', [mv.ok, mv.same, mv.counts.members, mv.counts.usage], [true, true, 1, 1]);
  check('the main admin and admins come over', [await (await import('../worker/src/util.ts')).getSetting(env2, 'owner_email'), (await env2.DB.prepare("SELECT value FROM settings WHERE key = 'admin_emails'").first()).value], ['owner@srmap.edu.in', 'admin@srmap.edu.in']);
  check('emails are kept in lower case', (await env2.DB.prepare('SELECT email FROM members').first()).email, 'friend@srmap.edu.in');
  check('the old salt comes over, so scrambled ids still line up', await I.userHash(env2, 'x@y.z') === (await (async () => { const c = require('crypto'); return c.createHash('sha256').update('old-saltx@y.z').digest('hex').slice(0, 16); })()), true);
  check('a moved device keeps its secret hash, so its own secret still works', (await env2.DB.prepare('SELECT secret_hash FROM members').first()).secret_hash, 'd'.repeat(64));
  check('moving again without "replace" is refused (409)', (await move(OWNER)).http, 409);
  check('moving again with "replace" works', (await move(OWNER, { replace: true })).same, true);

  // ---------- No place for mail ----------
  const cols = env.DB.raw.prepare("SELECT m.name AS t, p.name AS c FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type = 'table'").all().map((r) => r.t + '.' + r.c);
  check('no table has a column for mail', cols.filter((c) => /subject|snippet|body|html|thread|attachment|sender/i.test(c)), []);

  console.log(passed === total ? `${passed}/${total} server tests passed` : `${total - passed} server tests FAILED, ${passed} passed`);
  process.exit(passed === total ? 0 : 1);
})();
