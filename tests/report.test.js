// Crash reports (app/report.js, backend/Insights.js): what breaks, never what you were reading.
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = require('../app/report.js');
const { cleanReport_ } = require('../backend/Insights.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + e.message); } }

t('addresses, links, quoted text, keys, ids, long numbers and other scripts are removed', () => {
  const s = R.scrub('Cannot read "Fee due on 12 Jan" from rahul.k@srmap.edu.in at https://mail.google.com/x?id=1 key ya29.a0AfH6SMB token gsk_abc123 id 18c2f0a9b7d6e5f4a3b2c1d0 roll 2410030012 తెలుగు పాఠం हिंदी');
  for (const bad of ['Fee due', 'rahul', 'srmap', 'mail.google', 'ya29', 'gsk_', '18c2f0a9', '2410030012', 'తెలుగు', 'हिंदी']) assert.ok(s.indexOf(bad) < 0, bad + ' left in: ' + s);
  assert.ok(/\[address\]/.test(s) && /\[link\]/.test(s) && /\[text\]/.test(s) && /\[key\]/.test(s) && /\[n\]/.test(s), s);
});
t('ordinary error messages stay readable', () => {
  assert.strictEqual(R.scrub("Cannot read properties of undefined (reading 'map')"), 'Cannot read properties of undefined (reading [text])');
  assert.strictEqual(R.scrub('x.forEach is not a function'), 'x.forEach is not a function');
});
t('a message is never longer than 160 characters', () => { assert.ok(R.scrub('a '.repeat(500)).length <= 160); });
t('only a place in our own code is kept', () => {
  assert.strictEqual(R.where('TypeError: x\n    at viewMail (https://smart-mail-app-n3nd.onrender.com/app.js:1234:56)\n    at chrome-extension://abc/inject.js:1:1'), 'app.js:1234:56');
  assert.strictEqual(R.where(''), '');
});
t('the browser name is short and has no version details beyond the main number', () => {
  assert.strictEqual(R.browser('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.6778.39 Mobile Safari/537.36'), 'Chrome 131 mobile');
  assert.strictEqual(R.browser('Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0'), 'Edge 131');
});
t('a report has only the allowed fields, and an email id in the screen name is dropped', () => {
  const r = R.build(new TypeError('bad "secret subject"'), { screen: 'mail/18c2f0a9b7', ua: 'Chrome/131' });
  assert.deepStrictEqual(Object.keys(r).sort(), ['action', 'at', 'browser', 'kind', 'msg', 'name', 'screen', 'v']);
  assert.strictEqual(r.screen, ''); assert.strictEqual(r.name, 'TypeError'); assert.ok(r.msg.indexOf('secret') < 0);
});
t('the server checks every field again and drops anything unexpected', () => {
  const c = cleanReport_({ v: 'v79', name: 'Type<script>', msg: 'from a@b.co see https://x.y 123456', at: '../../etc:1:1', screen: 'mail/abc', browser: 'Chrome 131', email: 'x@y.z', subject: 'S' });
  assert.deepStrictEqual(Object.keys(c).sort(), ['at', 'browser', 'kind', 'msg', 'name', 'screen', 'v']);
  assert.strictEqual(c.name, 'Error'); assert.strictEqual(c.at, ''); assert.strictEqual(c.screen, '');
  assert.ok(!/a@b|https|123456/.test(c.msg), c.msg);
});
t('the version in report.js matches the offline cache name in sw.js', () => {
  assert.ok(read('app/sw.js').indexOf("'smart-mail-" + R.VERSION + "'") > 0);
});
t('report.js is loaded first (after test mode) and kept for offline use', () => {
  const html = read('app/index.html');
  assert.ok(html.indexOf('src="report.js"') > html.indexOf('src="tester.js"') && html.indexOf('src="report.js"') < html.indexOf('src="stats.js"') && html.indexOf('src="report.js"') < html.indexOf('src="app.js"'));
  assert.ok(/'report\.js'/.test(read('app/sw.js')));
});
t('report.js never reads mail fields', () => {
  const src = read('app/report.js').replace(/\/\/.*$/gm, '');
  assert.ok(!/\.(subject|snippet|body|fromName|from|html)\b/.test(src));
});
t('the Privacy Policy explains crash reports and how to turn them off', () => {
  const p = read('app/privacy.html');
  assert.ok(/Crash reports:/.test(p) && /crash reports( and usage counts)? in Settings/.test(p));
});
t('the switch survives sign-out like the other settings', () => { assert.ok(/'sm-noreport': 1/.test(read('app/device.js'))); });
t('the server saves no email with a report', () => {
  const src = read('backend/Insights.js');
  assert.ok(/appendRow\(\['at', 'version', 'kind', 'name', 'message', 'where', 'screen', 'browser'\]\)/.test(src));
  assert.ok(/if \(body\.action === 'report'\) return saveReport_\(body\);/.test(read('backend/Admin.js')));
});

console.log(passed + '/' + total + ' report tests passed');
if (passed !== total) process.exit(1);
