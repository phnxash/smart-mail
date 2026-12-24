// C4: the private-link app sends its key in the request body, never in the web address. Run with:  node tests/keys.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

const read = (f) => fs.readFileSync(__dirname + '/../' + f, 'utf8');
function server() {
  const calls = [];
  const ctx = { console, JSON, String, Object, Array, Error, RegExp, Number, Date };
  vm.createContext(ctx);
  vm.runInContext(read('backend/Api.js'), ctx);
  Object.assign(ctx, {
    apiToken_: () => 'k'.repeat(64), sameText_: (a, b) => a === b, json_: (o) => o, memberStatus_: () => 'active', isAdmin_: () => false,
    limitHit_: () => false, quick_: (hid) => { calls.push(['quick', hid]); return { ok: true, hid }; },
    adminPost_: () => ({ ok: false, error: 'Not the admin server' }), chat_: (b) => { calls.push(['chat', b.token]); return { ok: true, chat: 1 }; }
  });
  const post = (body) => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  return { ctx, calls, post };
}
const KEY = 'k'.repeat(64);

t('a request with the key in the body is answered like the old web-address request', () => {
  const s = server();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.post({ token: KEY, action: 'quick', hid: '5' }))), { ok: true, hid: '5' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.ctx.doGet({ parameter: { token: KEY, action: 'quick', hid: '5' } }))), { ok: true, hid: '5' }, 'older apps still work');
});

t('a wrong key in the body is refused, and nothing runs', () => {
  const s = server();
  assert.strictEqual(s.post({ token: 'x'.repeat(64), action: 'quick', hid: '5' }).error, 'Wrong or missing key');
  assert.strictEqual(s.calls.length, 0);
});

t('values in the body are read as text, exactly like the web address', () => {
  const s = server();
  s.post({ token: KEY, action: 'quick', hid: 7 });
  assert.deepStrictEqual(s.calls[0], ['quick', '7']);
});

t('the AI actions and Google sign-in requests still go where they went', () => {
  const s = server();
  assert.strictEqual(s.post({ token: KEY, action: 'chat' }).chat, 1);
  assert.strictEqual(s.post({ gtoken: 'g', action: 'members' }).error, 'Not the admin server');
});

t('the app sends the key in the body; the web address only for a copy made before this change', () => {
  const app = read('app/app.js');
  const fn = app.slice(app.indexOf('function callApi('), app.indexOf('function loadMail('));
  assert.ok(/method: 'POST', body: JSON\.stringify\(body\)/.test(fn), 'POST with a body');
  assert.ok(/var body = \{ token: api\.token \}/.test(fn), 'the key is in the body');
  assert.strictEqual(fn.split("'?token='").length - 1, 1, 'one web-address form, for old copies only');
  assert.ok(/OLD_COPY\.test\(data\.error/.test(fn) && /sm-api-get/.test(fn), 'falls back only when the copy is old, and remembers that for a day');
  const sw = read('app/sw.js');
  assert.ok(/method: 'POST', body: JSON\.stringify\(\{ token: api\.token, action: 'pushInfo'/.test(sw), 'the service worker sends the key in the body');
  assert.strictEqual(sw.split("'?token='").length - 1, 1, 'the service worker uses the web address only for old copies');
});

console.log(passed + '/' + total + ' key checks passed');
process.exit(passed === total ? 0 : 1);
