// Google Calendar sync, the Google sign-in part (app/google.js): asking for the Calendar permission, noticing
// whether the key has it, and the Calendar calls. Runs the real google.js in a sandbox: nothing reaches Google.
// Run with:  node tests/gcal-google.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got === undefined ? got : JSON.parse(JSON.stringify(got)), expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}
const read = (f) => fs.readFileSync(__dirname + '/../app/' + f, 'utf8');
const CAL = 'https://www.googleapis.com/auth/calendar.app.created', MAIL = 'https://www.googleapis.com/auth/gmail.modify';
function storage(o) {
  return { getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), setItem: (k, v) => { o[k] = String(v); },
    removeItem: (k) => { delete o[k]; }, key: (i) => Object.keys(o)[i] || null, get length() { return Object.keys(o).length; } };
}
const json = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
function tab(opt) {
  opt = opt || {};
  const local = {}, session = {}, gone = [], calls = [];
  local['sm-google'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in' });
  if (opt.token !== false) local['sm-gtoken'] = JSON.stringify(Object.assign({ token: 'fake', exp: Date.now() + 3600e3 }, opt.scope ? { scope: opt.scope } : {}));
  Object.assign(session, opt.session || {});
  const ctx = {
    localStorage: storage(local), sessionStorage: storage(session), console, setTimeout, clearTimeout, TextDecoder, TextEncoder,
    crypto: require('crypto').webcrypto, history: { replaceState() {} },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    location: { hash: opt.hash || '#/settings', origin: 'https://smart-mail.example', pathname: '/', assign: (u) => gone.push(u) },
    addEventListener() {},
    fetch: (url, o) => { calls.push({ url: String(url), method: (o && o.method) || 'GET', auth: o && o.headers && o.headers.Authorization, body: o && o.body }); return opt.answer ? opt.answer(String(url), o) : json(200, { id: 'x' }); }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ['rules.js', 'mime.js', 'gcal.js', 'google.js'].forEach((f) => vm.runInContext(read(f), ctx));
  return { GM: ctx.GM, local, gone, calls };
}
const q = (u) => { const o = {}; String(u).split('?')[1].split('&').forEach((kv) => { const i = kv.indexOf('='); o[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); }); return o; };

(async () => {
  // Turning sync on asks Google for the Calendar permission on top of the mail one, for the same account.
  const t1 = tab();
  t1.GM.askCalendar();
  const a = q(t1.gone[0]);
  check('asks for mail and calendars-this-app-makes, nothing more', a.scope.split(' ').sort(), [CAL, MAIL].sort());
  check('keeps the permissions you already gave', a.include_granted_scopes, 'true');
  check('for the account you are signed in with', a.login_hint, 'ravi.teja@srmap.edu.in');
  check('you see Google’s page (not a quiet sign-in)', a.prompt === 'none', false);
  check('the normal sign-in still asks for mail only', (() => { const t = tab({ token: false }); t.GM.signIn(); return q(t.gone[0]).scope; })(), MAIL);

  // Coming back from Google: the key and what it allows are saved.
  const back = tab({ token: false, hash: '#access_token=new&expires_in=3599&scope=' + encodeURIComponent(MAIL + ' ' + CAL) + '&state=s1', session: { 'sm-oauth-state': 's1' } });
  check('a key with the Calendar permission is noticed', back.GM.hasCalendar(), true);
  const noCal = tab({ token: false, hash: '#access_token=new&expires_in=3599&scope=' + encodeURIComponent(MAIL) + '&state=s1', session: { 'sm-oauth-state': 's1' } });
  check('a key without it (you unticked Calendar) is noticed', noCal.GM.hasCalendar(), false);
  check('an older key with no list of permissions counts as no Calendar', tab().GM.hasCalendar(), false);

  // The calls go to Google Calendar with your key.
  const t2 = tab({ scope: MAIL + ' ' + CAL, answer: () => json(200, { id: 'cal1' }) });
  const r = await t2.GM.calendar('POST', 'calendars', { summary: 'Smart Mail' });
  const c = t2.calls[0];
  check('a Calendar call goes to Google Calendar', [c.url, c.method], ['https://www.googleapis.com/calendar/v3/calendars', 'POST']);
  check('with your key', c.auth, 'Bearer fake');
  check('and the event as JSON', JSON.parse(c.body), { summary: 'Smart Mail' });
  check('the answer comes back with its status', r, { status: 200, data: { id: 'cal1' } });
  const t3 = tab({ scope: MAIL + ' ' + CAL, answer: () => Promise.resolve({ status: 204, ok: true, json: () => Promise.reject(new Error('no body')) }) });
  check('an empty answer (a delete) is fine', await t3.GM.calendar('DELETE', 'calendars/x'), { status: 204, data: {} });
  const t4 = tab({ scope: MAIL + ' ' + CAL, answer: () => json(401, {}) });
  let e4; try { await t4.GM.calendar('GET', 'calendars/x'); } catch (e) { e4 = e; }
  check('a refused key (401) is dropped and reported as expired', [!!(e4 && (e4.expired || e4.redirecting)), t4.local['sm-gtoken'] === undefined], [true, true]);
  const t5 = tab({ scope: MAIL + ' ' + CAL, answer: () => json(403, { error: { message: 'disabled' } }) });
  check('other refusals come back for the sync to explain', await t5.GM.calendar('POST', 'calendars', {}), { status: 403, data: { error: { message: 'disabled' } } });

  console.log(passed === total ? `${passed}/${total} calendar sign-in tests passed` : `${total - passed} calendar sign-in tests FAILED, ${passed} passed`);
  process.exit(passed === total ? 0 : 1);
})();
