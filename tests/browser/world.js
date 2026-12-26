// A whole made-up Smart Mail world for real.spec.js: the real app at its real address with the real security
// headers, the real server code (worker/) on a real SQLite database, and a made-up Google and Apps Script.
// Every request is answered here: nothing leaves this computer.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { readRender } = require('../../tools/make-headers.js');
const ROOT = path.join(__dirname, '..', '..');
const HOME = 'https://smart-mail-app-n3nd.onrender.com';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const HEADERS = {};
readRender(fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8')).forEach((h) => { if (h.path === '/*') HEADERS[h.name] = h.value; });

function d1() {
  const db = new DatabaseSync(':memory:'), MIG = path.join(ROOT, 'worker', 'migrations');
  fs.readdirSync(MIG).sort().forEach((f) => db.exec(fs.readFileSync(path.join(MIG, f), 'utf8')));
  const norm = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));
  const stmt = (sql, args) => ({ sql, args, bind: (...a) => stmt(sql, a),
    first: async () => { const r = db.prepare(sql).get(...norm(args)); return r ? Object.assign({}, r) : null; },
    all: async () => ({ results: db.prepare(sql).all(...norm(args)).map((r) => Object.assign({}, r)) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...norm(args)).changes) } }) });
  return { raw: db, prepare: (sql) => stmt(sql, []), batch: async (l) => { for (const s of l) db.prepare(s.sql).run(...norm(s.args)); return []; } };
}
const b64 = (s) => Buffer.from(s).toString('base64url');

// One Gmail mailbox: n emails, newest first. It counts units like Google does (6,000 a minute, 60 for a full email).
function mailbox(email, n, now) {
  const all = [], labels = [];
  const kinds = [['Prof. Rao <rao@srmap.edu.in>', 'Assignment 3 submission', 'Please submit Assignment 3 by 30 December 2026, 11:59 PM.'],
    ['Placement Cell <placements@srmap.edu.in>', 'Hackathon registration open', 'Register for the campus hackathon. Last date to register: 2 January 2027.'],
    ['Meera <meera@gmail.com>', 'Lunch tomorrow?', 'Are you free for lunch tomorrow?'], ['Shop <offers@shop.example>', 'Big sale 50% off', 'Sale ends soon. Unsubscribe here.']];
  for (let i = 0; i < n; i++) { const k = kinds[i % 4]; all.push({ id: 'g' + String(i).padStart(4, '0'), at: now() - 3600e3 - i * 3 * 3600e3, from: k[0], subject: k[1] + ' #' + i, body: k[2], labels: ['INBOX', 'UNREAD'], list: i % 4 === 3 }); }
  let spent = [];
  const box = { email, all, sent: [], refused: 0, deleted: 0 };
  box.answer = (method, p, body) => {
    const t = now(); spent = spent.filter((x) => t - x[0] < 60e3);
    const cost = /format=full/.test(p) ? 60 : /^messages\/send|upload/.test(p) ? 100 : /^profile/.test(p) ? 1 : 5;
    if (spent.reduce((a, x) => a + x[1], 0) + cost > 6000) { box.refused++; return [403, { error: { code: 403, message: 'User rate limit exceeded', errors: [{ reason: 'userRateLimitExceeded' }] } }]; }
    spent.push([t, cost]);
    if (method === 'DELETE' || /trash|batchDelete/.test(p.split('?')[0])) { box.deleted++; return [200, {}]; }
    if (/^profile/.test(p)) return [200, { emailAddress: email, historyId: '900' }];
    if (/^labels/.test(p)) { if (method === 'POST') { const l = { id: 'L' + (labels.length + 1), name: body.name }; labels.push(l); return [200, l]; } return [200, { labels }]; }
    if (/^history/.test(p)) return [200, { historyId: '900' }];
    if (/^messages\?/.test(p)) {
      const u = new URLSearchParams(p.split('?')[1]), q = u.get('q') || '', size = Number(u.get('maxResults')) || 100, start = Number(u.get('pageToken')) || 0;
      const after = Number((/after:(\d+)/.exec(q) || [])[1] || 0) * 1000;
      const hit = all.filter((m) => m.at > after && (!/is:starred/.test(q) || m.labels.includes('STARRED')) && (!/is:unread/.test(q) || m.labels.includes('UNREAD')));
      return [200, Object.assign({ messages: hit.slice(start, start + size).map((m) => ({ id: m.id, threadId: 't' + m.id })) }, start + size < hit.length ? { nextPageToken: String(start + size) } : {})];
    }
    const m = all.find((x) => p.startsWith('messages/' + x.id));
    if (m && /\/modify/.test(p)) { m.labels = m.labels.filter((l) => !(body.removeLabelIds || []).includes(l)).concat(body.addLabelIds || []); return [200, { id: m.id, labelIds: m.labels }]; }
    if (m) return [200, { id: m.id, threadId: 't' + m.id, labelIds: m.labels, snippet: m.body, internalDate: String(m.at), payload: { mimeType: 'text/plain', body: { data: b64(m.body), size: m.body.length },
      headers: [{ name: 'From', value: m.from }, { name: 'To', value: email }, { name: 'Subject', value: m.subject }, { name: 'Date', value: new Date(m.at).toUTCString() }, { name: 'Message-ID', value: '<' + m.id + '@x>' }].concat(m.list ? [{ name: 'List-Unsubscribe', value: '<https://shop.example/u>' }] : []) } }];
    if (/send/.test(p)) { box.sent.push(p); return [200, { id: 'sent1', threadId: 'ts' }]; }
    return [404, { error: { code: 404, message: 'Not found' } }];
  };
  return box;
}

async function world() {
  const W = await import('../../worker/src/api.ts');
  const clock = { ahead: 0 }, now = () => Date.now() + clock.ahead;
  const env = { DB: d1(), CLIENT_ID: '150624307082-0bmtpuilljr0308o0t4cas13sltsn3ph.apps.googleusercontent.com', SCRIPT_URL: 'https://script.google.com/old', APP_ORIGINS: HOME };
  const w = { env, clock, boxes: {}, keys: {}, api: [], stray: [], ai: null, signIns: 0,
    // What the old Apps Script server holds.
    old: { ok: true, owner: 'owner@srmap.edu.in', admins: '', salt: 'old-salt', signIns: [], audit: [], reports: [], usage: [], survey: [],
      announcements: [{ id: 'a1', text: 'Mid-sems start Monday', pinned: true, created: '2026-12-20T10:00:00.000Z', updated: '', expires: '', by: 'owner@srmap.edu.in' }],
      members: [{ member: 'c'.repeat(32), secretHash: crypto.createHash('sha256').update('d'.repeat(64)).digest('hex'), name: 'ravi', email: 'ravi@srmap.edu.in', joined: '2026-12-19T10:00:00.000Z', lastSeen: '2026-12-25T10:00:00.000Z', status: 'active', role: '' },
        { member: 'e'.repeat(32), secretHash: 'f'.repeat(64), name: 'banned', email: 'banned@srmap.edu.in', joined: '2026-12-19T10:00:00.000Z', lastSeen: '2026-12-24T10:00:00.000Z', status: 'blocked', role: '' }] } };
  w.person = (name, mails) => { const email = name + '@srmap.edu.in'; w.boxes[email] = w.boxes[email] || mailbox(email, mails === undefined ? 12 : mails, now); return email; };
  w.key = (email) => { const k = 'ya29.fake-' + crypto.randomBytes(12).toString('hex'); w.keys[k] = email; return k; };
  const who = (auth) => w.keys[String(auth || '').replace('Bearer ', '')];
  // What the server sees when it asks Google or the old server.
  const outside = async (url, o) => {
    url = String(url);
    const R = (s, b) => new Response(JSON.stringify(b), { status: s });
    if (url.includes('/tokeninfo')) { const e = w.keys[decodeURIComponent(url.split('access_token=')[1])]; return e ? R(200, { aud: env.CLIENT_ID, expires_in: 3500 }) : R(400, {}); }
    if (url.includes('/users/me/profile')) { const e = who(o.headers.Authorization); return e ? R(200, { emailAddress: e }) : R(401, {}); }
    if (url === env.SCRIPT_URL) { const b = JSON.parse(o.body); return R(200, w.keys[b.gtoken] === w.old.owner ? w.old : { ok: false, error: 'Only the main admin can move the data' }); }
    w.stray.push('server: ' + url); return R(404, {});
  };
  // A browser for one person.
  w.browser = async (browser, email, saved) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, serviceWorkers: 'block' });
    await ctx.route('**/*', async (route) => {
      const req = route.request(), u = new URL(req.url()), J = (s, b) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
      if (u.origin === HOME && u.pathname.startsWith('/api/')) {
        const h = await req.allHeaders();
        const r = await W.handleApi(new Request(req.url(), { method: req.method(), headers: { Authorization: h.authorization || '', Origin: HOME }, body: req.method() === 'POST' ? req.postData() || '' : undefined }), env, outside);
        const text = await r.text();
        w.api.push(email.split('@')[0] + ' ' + u.pathname.slice(5) + ' ' + r.status);
        return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: text });
      }
      if (u.origin === HOME) {
        const f = path.join(ROOT, 'app', u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
        if (!fs.existsSync(f)) { w.stray.push('missing: ' + u.pathname); return route.fulfill({ status: 404, body: '' }); }
        return route.fulfill({ status: 200, headers: Object.assign({ 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }, HEADERS), body: fs.readFileSync(f) });
      }
      if (u.host === 'accounts.google.com') { // "Allow" is pressed at once
        w.signIns++;
        const back = u.searchParams.get('redirect_uri') + '#access_token=' + w.key(email) + '&expires_in=3599&scope=' + encodeURIComponent(u.searchParams.get('scope')) + '&state=' + u.searchParams.get('state');
        return route.fulfill({ status: 200, contentType: 'text/html', body: '<script>location.replace(' + JSON.stringify(back) + ')</script>' });
      }
      if (u.host === 'gmail.googleapis.com') {
        const e = who((await req.allHeaders()).authorization);
        if (!e) return J(401, { error: { code: 401, message: 'Invalid Credentials' } });
        let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (x) { /* an upload */ }
        const [s, b] = w.boxes[e].answer(req.method(), (u.pathname.split('/users/me/')[1] || '') + u.search, body);
        return J(s, b);
      }
      if (u.host === 'script.google.com') { const b = JSON.parse(req.postData() || '{}'); w.api.push(email.split('@')[0] + ' script:' + b.action); return J(200, w.ai ? w.ai(b) : { ok: false, error: 'not_configured' }); }
      w.stray.push(u.href.slice(0, 120)); return route.abort();
    });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
    if (saved) { await ctx.addInitScript((s) => { if (!localStorage.getItem('sm-google')) Object.keys(s).forEach((k) => localStorage.setItem(k, JSON.stringify(s[k]))); }, saved); }
    await page.clock.install();
    page.later = async (ms) => { clock.ahead += ms; await page.clock.fastForward(ms); };
    // Opening the app again. If the app is already on its way to Google for a new key, that is the new page.
    page.again = async () => { try { await page.reload(); } catch (e) { if (!/ERR_ABORTED|interrupted/.test(String(e))) throw e; } await page.waitForURL(HOME + '/**'); };
    return page;
  };
  // What the app keeps for someone who already used it before the new server.
  w.saved = (email, role, member) => ({ 'sm-google': { email }, 'sm-gtoken': { token: w.key(email), exp: Date.now() + 3500e3, scope: '' }, 'sm-g-role': { email, role, at: Date.now() - 3600e3 },
    'sm-g-member': member || { email, member: '1'.repeat(32), secret: '2'.repeat(64), status: 'active', checked: Date.now() - 864e5 } });
  w.sql = (q) => env.DB.raw.prepare(q).all().map((r) => Object.assign({}, r));
  return w;
}
module.exports = { world, HOME };
