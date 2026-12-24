// B7: an expired Google sign-in must not throw away what you are doing. Runs the real app/google.js
// in a sandbox (fake storage, address bar and Gmail). Run with:  node tests/session.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}
const read = (f) => fs.readFileSync(__dirname + '/../app/' + f, 'utf8');
const SRC = { rules: read('rules.js'), mime: read('mime.js'), google: read('google.js') };

function storage(o) {
  return { getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), setItem: (k, v) => { o[k] = String(v); },
    removeItem: (k) => { delete o[k]; }, key: (i) => Object.keys(o)[i] || null, get length() { return Object.keys(o).length; } };
}
const json = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
const HOUR = 3600e3;
// A browser tab with the app's Google code loaded. gmail(path, method) answers each Gmail call.
function tab(opt) {
  const local = {}, session = {}, listeners = {}, gone = [], calls = [];
  local['sm-google'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in' });
  local['sm-gtoken'] = JSON.stringify({ token: 'fake', exp: Date.now() + (opt.expired ? -HOUR : HOUR) });
  local['sm-g-member'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in', member: 'm', secret: 's', status: 'active', checked: Date.now() });
  if (opt.data) local['sm-g-data'] = JSON.stringify(opt.data);
  const ctx = {
    localStorage: storage(local), sessionStorage: storage(session), console, setTimeout, clearTimeout, TextDecoder, TextEncoder,
    crypto: require('crypto').webcrypto, history: { replaceState() {} },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    location: { hash: '#/mail/abc', origin: 'https://smart-mail.example', pathname: '/', assign: (u) => gone.push(u) },
    addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
    fetch: (url, o) => {
      const path = decodeURIComponent(String(url).replace(/^https:\/\/gmail\.googleapis\.com\/(upload\/)?gmail\/v1\/users\/me\//, ''));
      calls.push(path);
      return opt.gmail ? opt.gmail(path, (o && o.method) || 'GET') : json(200, {});
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC.rules, ctx); vm.runInContext(SRC.mime, ctx); vm.runInContext(SRC.google, ctx);
  return { GM: ctx.GM, local, gone, calls, touch: () => (listeners.pointerdown || []).concat(listeners.keydown || []).forEach((fn) => fn({})) };
}
const outcome = (p) => p.then((v) => ({ ok: v }), (e) => ({ expired: !!(e && e.expired), redirecting: !!(e && e.redirecting), message: e && e.message }));

(async () => {
  // Just opened, nothing touched yet: a new key is fetched straight away, as before (Google sends you back in a second).
  const t1 = tab({ expired: true });
  const r1 = await outcome(t1.GM.call({ action: 'quick', hid: '1' }));
  check('B7 at start-up the key is renewed quietly, as before', [t1.gone.length, /prompt=none/.test(t1.gone[0] || ''), r1.redirecting], [1, true, true]);

  // In use (you tapped or typed): the page stays, the app is told once, and nothing leaves until you tap.
  const t2 = tab({ expired: true });
  let told = 0; t2.GM.onExpired = () => { told++; };
  t2.touch();
  const r2 = await outcome(t2.GM.call({ action: 'quick', hid: '1' }));
  await outcome(t2.GM.call({ action: 'quick', hid: '1' }));
  check('B7 in use, the page never leaves by itself', t2.gone.length, 0);
  check('B7 the call fails as "expired", not as a redirect', [r2.expired, r2.redirecting], [true, false]);
  check('B7 the app is told once (it shows "Session expired, tap to continue")', told, 1);
  check('B7 the error says what to do', /expired/i.test(r2.message), true);

  // A compose (or dialog) is open, even before any tap: no redirect either.
  const t3 = tab({ expired: true });
  t3.GM.busy = () => true;
  const r3 = await outcome(t3.GM.call({ action: 'quick', hid: '1' }));
  check('B7 never redirects while compose is open', [t3.gone.length, r3.expired], [0, true]);

  // Google says the key is no longer good (401) while you use the app.
  const t4 = tab({ gmail: () => json(401, { error: { message: 'Invalid Credentials' } }) });
  t4.touch();
  const r4 = await outcome(t4.GM.call({ action: 'quick', hid: '1' }));
  check('B7 a refused key (401) is treated the same way', [t4.gone.length, r4.expired, t4.local['sm-gtoken']], [0, true, undefined]);

  // Sending when the key ran out: not sent, no redirect, and no second try that cannot work.
  const t5 = tab({ gmail: () => json(401, {}) });
  t5.touch();
  const r5 = await outcome(t5.GM.send({ to: 'a@srmap.edu.in', subject: 'Hi', body: 'Hello' }));
  check('B7 a send with an expired key fails as "expired" without leaving the page', [r5.expired, t5.gone.length], [true, 0]);
  check('B7 it is not tried again the older way', t5.calls.filter((c) => /messages\/send/.test(c)).length, 1);

  // The key runs out in the middle of a check: nothing is skipped (the next check starts from the same place).
  const labels = { 'Exams & Academics': 'L1', 'Opportunities': 'L2', 'Personal': 'L3', 'OTPs & Codes': 'L4', 'Junk': 'L5', 'Other': 'L6' };
  const before = Date.now() - HOUR;
  const t6 = tab({
    data: { email: 'ravi.teja@srmap.edu.in', mail: [], log: [], corrections: {}, labels, lastSync: before, histId: 'H1', personalDone: true },
    gmail: (path) => {
      if (/^history/.test(path)) return json(200, { historyId: 'H2', history: [{ messagesAdded: [{ message: { id: 'n1', labelIds: ['INBOX'] } }] }] });
      if (/^messages\?/.test(path)) return json(200, /maxResults=500/.test(path) ? { messages: [] } : { messages: [{ id: 'n1' }, { id: 'n2' }] });
      if (/^messages\/n\d\?format=full/.test(path)) return json(401, {});
      return json(200, {});
    }
  });
  t6.touch();
  const r6 = await outcome(t6.GM.call({ action: 'sortNow' }));
  const saved = JSON.parse(t6.local['sm-g-data']);
  check('B7 a check cut short by the expired key says so', r6.expired, true);
  check('B7 it does not move on past the mail it could not read', [saved.lastSync, saved.histId], [before, 'H1']);
  check('B7 and it stops asking Gmail once the key is gone', t6.calls.filter((c) => /format=full/.test(c)).length <= 2, true);

  // Review item 2: the Google account picker shows every account (no srmap.edu.in-only hint).
  const t7 = tab({}); t7.GM.signIn(false);
  const u7 = new URL(t7.gone[0] || 'https://x/');
  check('Review 2 the sign-in picker lets you choose any Google account', [u7.searchParams.get('prompt'), u7.searchParams.has('hd')], ['select_account', false]);

  // How the app shows it (app.js, chat.js).
  const app = read('app.js'), chat = read('chat.js');
  check('B7 the app shows "Session expired" and signs in again only on a tap', /GM\.onExpired\s*=/.test(app) && /Session expired/.test(app) && /saveDraft\(\);[^]{0,300}GM\.signIn\(true\)/.test(app), true);
  check('B7 the app tells google.js when compose or a dialog is open', /GM\.busy\s*=/.test(app), true);
  check('B7 the open draft opens again after signing in', /sm-reopen/.test(app.slice(app.indexOf('function reopenDraft'))) && /reopenDraft\(\)/.test(app), true);
  check('B7 a send that fails this way says so (the draft is kept)', /err\.expired/.test(app.slice(app.indexOf('function failSend('), app.indexOf('function failSend(') + 900)), true);
  check('B7 the Mail Assistant says so too', /err\.expired/.test(chat), true);

  console.log(`${passed}/${total} session tests passed`);
  process.exit(passed === total ? 0 : 1);
})();
