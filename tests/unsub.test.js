// Tests for one-click unsubscribe (backend/Unsub.js). Run with:  node tests/unsub.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

function server(answer) {
  const calls = [], store = {}, logs = [];
  const ctx = {
    console,
    CacheService: { getScriptCache: () => ({ get: (k) => store[k] || null, put: (k, v) => { store[k] = v; } }) },
    Utilities: { formatDate: () => '2026-12-23' },
    UrlFetchApp: { fetch: (u, o) => { calls.push({ u, o }); return { getResponseCode: () => answer }; } },
    log_: (x) => logs.push(x)
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Unsub.js', 'utf8'), ctx);
  return { ctx, calls, logs };
}

t('normal https address is allowed', () => {
  const s = server(200);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.ctx.unsubTarget_('https://news.example.com/u?id=1&t=abc'))), { ok: true, host: 'news.example.com' });
  assert.strictEqual(s.ctx.unsubTarget_('https://list.example.co.in:443/x').ok, true);
});

t('unsafe addresses are refused', () => {
  const s = server(200);
  [ 'http://a.com/u', 'ftp://a.com', 'javascript:alert(1)', 'https://127.0.0.1/u', 'https://10.0.0.5/u', 'https://[::1]/u', 'https://localhost/u',
    'https://intranet.local/u', 'https://a.com:8080/u', 'https://user:pw@a.com/u', 'https://2130706433/u', 'https://0x7f000001/u', 'https://nodot/u',
    'https://a.com/u"onload', 'https://a.com/' + 'x'.repeat(2100), '' ].forEach((u) => assert.strictEqual(s.ctx.unsubTarget_(u).ok, false, u.slice(0, 40)));
});

t('sends exactly the one-click POST and reports success', () => {
  const s = server(200);
  const r = s.ctx.oneClickUnsub_('https://news.example.com/u?id=1', 'ravi@srmap.edu.in');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.calls.length, 1);
  assert.strictEqual(s.calls[0].u, 'https://news.example.com/u?id=1');
  assert.strictEqual(s.calls[0].o.method, 'post');
  assert.strictEqual(s.calls[0].o.payload, 'List-Unsubscribe=One-Click');
  assert.strictEqual(s.calls[0].o.followRedirects, false);
  assert.ok(!JSON.stringify(s.calls[0].o).includes('ravi'), 'nothing about the person is sent');
  assert.strictEqual(s.logs.length, 0, 'a member\'s unsubscribe is not written to the server log');
});

t('the owner\'s own activity log keeps the host, never the private link', () => {
  const s = server(200);
  assert.strictEqual(s.ctx.oneClickUnsub_('https://news.example.com/u?id=1&t=secret', 'owner').ok, true);
  assert.strictEqual(s.logs.length, 1);
  assert.ok(s.logs[0].includes('news.example.com') && !s.logs[0].includes('id=1') && !s.logs[0].includes('secret'));
});

t('a redirect or an error is reported, not hidden', () => {
  const r3 = server(302).ctx.oneClickUnsub_('https://a.example.com/u', 'x@y.in');
  assert.strictEqual(r3.ok, false); assert.strictEqual(r3.redirected, true);
  const r5 = server(500).ctx.oneClickUnsub_('https://a.example.com/u', 'x@y.in');
  assert.strictEqual(r5.ok, false); assert.match(r5.error, /did not accept/);
});

t('refused addresses never reach the network', () => {
  const s = server(200);
  assert.strictEqual(s.ctx.oneClickUnsub_('https://127.0.0.1/u', 'x@y.in').ok, false);
  assert.strictEqual(s.calls.length, 0);
});

t('at most 40 requests a day per person', () => {
  const s = server(200);
  for (let i = 0; i < 40; i++) assert.strictEqual(s.ctx.oneClickUnsub_('https://a.example.com/u' + i, 'x@y.in').ok, true);
  assert.strictEqual(s.ctx.oneClickUnsub_('https://a.example.com/u41', 'x@y.in').ok, false);
  assert.strictEqual(s.ctx.oneClickUnsub_('https://a.example.com/u1', 'other@y.in').ok, true);
});

console.log(passed + '/' + total + ' unsubscribe tests passed');
process.exit(passed === total ? 0 : 1);
