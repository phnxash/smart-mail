// app/format.js: the small helpers every screen uses (safe HTML, times, sizes).
const assert = require('assert'), fs = require('fs'), path = require('path');
const F = require('../app/format.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + e.message); } }
const NOW = new Date(2027, 0, 12, 10, 0).getTime(), H = 3600e3, D = 24 * H;
const iso = (ms) => new Date(ms).toISOString();

t('esc makes text safe inside HTML', () => {
  assert.strictEqual(F.esc('<img src=x onerror="a()">&\'s'), '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;s');
  assert.strictEqual(F.esc(null), ''); assert.strictEqual(F.esc(0), '0');
});
t('ago: a whole phrase, never "now ago" or "12 Dec ago"', () => {
  assert.strictEqual(F.ago(iso(NOW - 30e3), NOW), 'just now');
  assert.strictEqual(F.ago(iso(NOW - 5 * 60e3), NOW), '5m ago');
  assert.ok(!/ago/.test(F.ago(iso(NOW - 10 * D), NOW)));
});
t('timeAgo: just now, minutes, hours, days, then the date', () => {
  assert.strictEqual(F.timeAgo(iso(NOW - 30e3), NOW), 'just now');
  assert.strictEqual(F.timeAgo(iso(NOW - 5 * 60e3), NOW), '5m');
  assert.strictEqual(F.timeAgo(iso(NOW - 3 * H), NOW), '3h');
  assert.strictEqual(F.timeAgo(iso(NOW - 2 * D), NOW), '2d');
  assert.ok(/\d/.test(F.timeAgo(iso(NOW - 10 * D), NOW)));
});
t('14 the year shows when it is not this year, and only then', () => {
  const mid = new Date(2026, 5, 15, 10, 0).getTime();
  assert.ok(/2025/.test(F.whenText(new Date(2025, 0, 10, 9).toISOString(), mid)));
  assert.ok(/2027/.test(F.cleanDay(new Date(2027, 11, 15, 9).toISOString(), mid)));
  assert.ok(/2025/.test(F.fullDate(new Date(2025, 0, 10, 9).toISOString(), mid)) && /2025/.test(F.timeAgo(new Date(2025, 0, 10, 9).toISOString(), mid)));
  assert.ok(!/2026/.test(F.whenText(new Date(2026, 6, 10, 9).toISOString(), mid) + F.timeAgo(new Date(2026, 0, 10, 9).toISOString(), mid)));
});
t('timeLeft: passed, hours (urgent), days (soon within 3)', () => {
  assert.deepStrictEqual(F.timeLeft(iso(NOW - 1), NOW), { text: 'Passed', cls: '' });
  assert.deepStrictEqual(F.timeLeft(iso(NOW + 5 * H), NOW), { text: '5h left', cls: 'urgent' });
  assert.deepStrictEqual(F.timeLeft(iso(NOW + 20 * 60e3), NOW), { text: '1h left', cls: 'urgent' });
  assert.deepStrictEqual(F.timeLeft(iso(NOW + D + 2 * H), NOW), { text: '1 day left', cls: 'soon' });
  assert.deepStrictEqual(F.timeLeft(iso(NOW + 6 * D), NOW), { text: '6 days left', cls: '' });
});
t('inDays: passed, now, under an hour, today, tomorrow, in N days', () => {
  assert.strictEqual(F.inDays(iso(NOW - D), NOW), 'passed');
  assert.strictEqual(F.inDays(iso(NOW - 60e3), NOW), 'now');
  assert.strictEqual(F.inDays(iso(NOW + 30 * 60e3), NOW), 'in under an hour');
  assert.strictEqual(F.inDays(iso(NOW + 5 * H), NOW), 'today');
  assert.strictEqual(F.inDays(iso(NOW + D), NOW), 'tomorrow');
  assert.strictEqual(F.inDays(iso(NOW + 4 * D), NOW), 'in 4 days');
});
t('dayStart is local midnight', () => { const d = new Date(F.dayStart(NOW)); assert.strictEqual(d.getHours() + d.getMinutes(), 0); assert.strictEqual(d.getDate(), 12); });
t('fileSize: B, KB, MB', () => { assert.strictEqual(F.fileSize(0), '0 B'); assert.strictEqual(F.fileSize(2048), '2 KB'); assert.strictEqual(F.fileSize(3 * 1048576), '3.0 MB'); });
t('the app loads format.js before app.js and keeps it offline', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, '..', 'app', 'sw.js'), 'utf8');
  assert.ok(html.indexOf('src="format.js"') > 0 && html.indexOf('src="format.js"') < html.indexOf('src="app.js"'));
  assert.ok(/'format\.js'/.test(sw));
});

console.log(passed + '/' + total + ' format tests passed');
if (passed !== total) process.exit(1);
