// The new free server (Cloudflare Worker): opened from its address, the app sends member, admin and insight
// requests to its own /api/ (the Google key in a header, never in the body), and the AI requests still go to
// Apps Script. Opened from anywhere else, nothing changes. Runs the real google.js in a sandbox.
// Run with:  node tests/server-switch.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got === undefined ? got : JSON.parse(JSON.stringify(got)), expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}
const read = (f) => fs.readFileSync(__dirname + '/../app/' + f, 'utf8');
const SCRIPT = /^https:\/\/script\.google\.com\/macros\/s\//;
function storage(o) {
  return { getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), setItem: (k, v) => { o[k] = String(v); },
    removeItem: (k) => { delete o[k]; }, key: (i) => Object.keys(o)[i] || null, get length() { return Object.keys(o).length; } };
}
function tab(host) {
  const local = {}, calls = [];
  local['sm-google'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in' });
  local['sm-gtoken'] = JSON.stringify({ token: 'fake-key', exp: Date.now() + 3600e3 });
  const ctx = {
    localStorage: storage(local), sessionStorage: storage({}), console, setTimeout, clearTimeout, TextDecoder, TextEncoder,
    crypto: require('crypto').webcrypto, history: { replaceState() {} },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    location: { hash: '#/settings', hostname: host, origin: 'https://' + host, pathname: '/', assign() {} },
    addEventListener() {},
    fetch: (url, o) => {
      calls.push({ url: String(url), headers: (o && o.headers) || {}, body: o && o.body ? JSON.parse(o.body) : null });
      return Promise.resolve({ status: 200, ok: true, json: () => Promise.resolve({ ok: true, role: 'member' }) });
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ['rules.js', 'mime.js', 'gcal.js', 'google.js'].forEach((f) => vm.runInContext(read(f), ctx));
  return { GM: ctx.GM, local, calls };
}

(async () => {
  const NEW = 'smart-mail.ashish.workers.dev';
  const n = tab(NEW);
  await n.GM.post({ action: 'whoami' });
  const w = n.calls[0];
  check('on the new server, whoami goes to its own /api/whoami', w.url, '/api/whoami');
  check('the Google key is in the Authorization header', w.headers.Authorization, 'Bearer fake-key');
  check('the body has no key and no action', w.body, {});
  check('it is sent as JSON', w.headers['Content-Type'], 'application/json');
  await n.GM.post({ action: 'stats', found: 2, fixed: 1, reminded: 0 });
  check('counts go to the new server too, with their fields', [n.calls[1].url, n.calls[1].body], ['/api/stats', { found: 2, fixed: 1, reminded: 0 }]);
  await n.GM.post({ action: 'chat', turns: [] });
  check('the Mail Assistant still goes to Apps Script, with the key in the body', [SCRIPT.test(n.calls[2].url), n.calls[2].body.gtoken, n.calls[2].body.action], [true, 'fake-key', 'chat']);
  await n.GM.call({ action: 'moveData' });
  check('the data move goes to /api/moveData', n.calls[3].url, '/api/moveData');
  await n.GM.call({ action: 'moveData', replace: true });
  check('"replace" is passed on', n.calls[4].body, { replace: true });

  ['join', 'ping', 'whoami', 'report', 'stats', 'survey', 'oneClickUnsub', 'members', 'annList', 'audit', 'reports', 'metrics',
    'setMember', 'setRole', 'announce', 'annSave', 'annDelete', 'moveData'].forEach((a) => {
    const t = tab(NEW); t.GM.post({ action: a });
    check(a + ' goes to the new server', t.calls[0].url, '/api/' + a);
  });
  ['chat', 'chatSend', 'compose', 'chatSetKey'].forEach((a) => {
    const t = tab(NEW); t.GM.post({ action: a });
    check(a + ' stays on Apps Script', SCRIPT.test(t.calls[0].url), true);
  });

  const old = tab('smart-mail-app-n3nd.onrender.com');
  await old.GM.post({ action: 'whoami' });
  check('on the old address everything still goes to Apps Script, key in the body', [SCRIPT.test(old.calls[0].url), old.calls[0].body.gtoken, old.calls[0].headers.Authorization], [true, 'fake-key', null]);
  const local = tab('localhost');
  await local.GM.post({ action: 'whoami' });
  check('on localhost (the tests and serve.js) it goes to Apps Script', SCRIPT.test(local.calls[0].url), true);

  // Before the data is moved, the new server says so (whoami); the app passes it on with the list.
  const src = read('google.js');
  check('the role check keeps "moveNeeded" and the list passes it on', [/moveNeeded: !!x\.moveNeeded/.test(src), /moveNeeded: !!\(rl && rl\.moveNeeded\)/.test(src)], [true, true]);
  const app = read('app.js');
  check('the app keeps moveNeeded in its server state', /moveNeeded: !!data\.moveNeeded/.test(app), true);
  check('Settings shows the move card only while the data still needs moving', /serverState\.moveNeeded \? moveCard\(\) : ''/.test(app), true);

  console.log(passed + '/' + total + ' server switch tests passed');
  process.exit(passed === total ? 0 : 1);
})();
