// The morning summary (app/digest.js). Run with:  node tests/digest.test.js
const assert = require('assert');
const D = require('../app/digest.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const at = (d, h, m) => new Date(2026, 11, d, h, m || 0).getTime(); // December 2026, this computer's time zone

t('shown once a day, from 7 AM', () => {
  assert.strictEqual(D.due(null, at(14, 6, 59)), false, 'not before 7 AM');
  assert.strictEqual(D.due(null, at(14, 7, 0)), true);
  assert.strictEqual(D.due(D.dayKey(at(14, 7, 5)), at(14, 21, 0)), false, 'already shown today');
  assert.strictEqual(D.due(D.dayKey(at(14, 7, 5)), at(15, 8, 0)), true, 'the next morning');
});
t('today, tomorrow and later this week', () => {
  const now = at(14, 8);
  const r = D.build([
    { title: 'Lab record', at: new Date(at(14, 17)).toISOString() },
    { title: 'Fee', at: new Date(at(15, 23, 59)).toISOString() },
    { title: 'Hackathon', at: new Date(at(18, 9)).toISOString() },
    { title: 'Far away', at: new Date(at(30, 9)).toISOString() },
    { title: 'Yesterday', at: new Date(at(13, 9)).toISOString() }
  ], now);
  assert.deepStrictEqual([r.today.length, r.tomorrow.length, r.week.length], [1, 1, 1]);
  assert.strictEqual(r.text, 'Today: Lab record. Tomorrow: Fee. This week: Hackathon.');
});
t('nothing due: no summary', () => {
  assert.strictEqual(D.build([{ title: 'Far', at: new Date(at(30, 9)).toISOString() }], at(14, 8)), null);
});
t('a long day is cut to three names', () => {
  const now = at(14, 8), items = [1, 2, 3, 4, 5].map((i) => ({ title: 'T' + i, at: new Date(at(14, 10 + i)).toISOString() }));
  assert.strictEqual(D.build(items, now).text, 'Today: T1, T2, T3 and 2 more.');
});
console.log(passed + '/' + total + ' morning summary checks passed');
if (passed !== total) process.exit(1);
