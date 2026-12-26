// Phase 6: the daily counts (app/stats.js) and what the Admin page shows (backend/Insights.js).
const assert = require('assert'), fs = require('fs'), path = require('path');
const S = require('../app/stats.js');
const I = require('../backend/Insights.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + e.message); } }
const NOW = new Date(2027, 0, 12, 10, 0).getTime(), D = 864e5;

t('a deadline is counted once, however often the mail list loads', () => {
  const s = S.fresh(NOW), mails = [{ id: 'a', deadline: '2027-01-20' }, { id: 'b', deadline: '' }, { id: 'c', deadline: '2027-01-22' }];
  assert.strictEqual(S.countNew(s, mails), 2); assert.strictEqual(S.countNew(s, mails), 0);
  assert.strictEqual(S.countNew(s, mails.concat([{ id: 'd', deadline: 'x' }])), 1); assert.strictEqual(s.found, 3);
});
t('what is sent is only the day, the first day and three numbers', () => {
  const s = S.fresh(NOW - 3 * D); s.found = 4; s.fixed = 1; s.reminded = 2; s.seen = ['secret-id'];
  const b = S.due(s, NOW);
  assert.deepStrictEqual(Object.keys(b).sort(), ['action', 'day', 'first', 'fixed', 'found', 'reminded']);
  assert.strictEqual(JSON.stringify(b).indexOf('secret-id'), -1);
});
t('once a day: after sending, nothing more is due until tomorrow', () => {
  const s = S.fresh(NOW); S.markSent(s, NOW);
  assert.strictEqual(S.due(s, NOW + 3600e3), null); assert.ok(S.due(s, NOW + D));
  assert.strictEqual(s.found + s.fixed + s.reminded, 0);
});
t('the survey shows after 7 days, never after an answer, and waits 3 days after "Not now"', () => {
  const s = S.fresh(NOW - 8 * D);
  assert.strictEqual(S.surveyDue(S.fresh(NOW - 3 * D), null, NOW), false);
  assert.strictEqual(S.surveyDue(s, null, NOW), true);
  assert.strictEqual(S.surveyDue(s, { done: true }, NOW), false);
  assert.strictEqual(S.surveyDue(s, { later: NOW - D }, NOW), false);
  assert.strictEqual(S.surveyDue(s, { later: NOW - 4 * D }, NOW), true);
});
t('bad saved data is cleaned, not trusted', () => {
  const c = S.clean({ first: 'x', found: -5, fixed: 'lots', reminded: 2.7, seen: 'no' }, NOW);
  assert.strictEqual(c.found, 0); assert.strictEqual(c.fixed, 0); assert.strictEqual(c.reminded, 2); assert.deepStrictEqual(c.seen, []); assert.ok(/^\d{4}-/.test(c.first));
});
t('the server keeps counts between 0 and 500 and only takes a day near today', () => {
  const c = I.cleanCounts_({ day: '2020-01-01', found: 9999, fixed: -3, reminded: 'x', first: '2030-01-01', subject: 'S' }, '2027-01-12');
  assert.deepStrictEqual(c, { day: '2027-01-12', found: 500, fixed: 0, reminded: 0, first: '2027-01-12' });
  assert.strictEqual(I.cleanCounts_({ day: '2027-01-11', first: '2027-01-02' }, '2027-01-12').day, '2027-01-11');
});
t('survey answers: only yes / no / not sure yet, and addresses and long numbers are hidden', () => {
  assert.deepStrictEqual(I.cleanSurvey_({ saved: 'maybe', wrong: ' mail from a.b@srmap.edu.in roll 2410030012 ' }), { saved: '', wrong: 'mail from [address] roll [number]' });
  assert.strictEqual(I.cleanSurvey_({ saved: 'notyet' }).saved, 'not sure yet');
});
t('weekly active, came back after 7 days, and 7-day totals', () => {
  const rows = [
    ['2027-01-12', 'u1', 3, 1, 2, '2026-12-20'], ['2026-12-20', 'u1', 5, 0, 0, '2026-12-20'],
    ['2027-01-10', 'u2', 1, 0, 1, '2027-01-08'],
    ['2026-12-28', 'u3', 2, 0, 0, '2026-12-27'],
    ['2027-01-06', 'u4', 9, 9, 9, '2027-01-06']
  ];
  const survey = [{ at: '2027-01-11', saved: 'yes', wrong: '' }, { at: '2027-01-10', saved: 'no', wrong: 'A date was a day off' }];
  const m = I.metricsFrom_(rows, survey, '2027-01-12', [{ at: '2027-01-11T10:00:00Z' }, { at: '2026-12-01T10:00:00Z' }]);
  // The week is today and the 6 days before it (6 to 12 January): u1, u2 and u4 used it.
  assert.strictEqual(m.weeklyActive, 3);
  assert.strictEqual(m.deadlinesFound, 13); assert.strictEqual(m.corrections, 10); assert.strictEqual(m.reminders, 12);
  assert.strictEqual(m.startedWeekAgo, 2);    // u1 and u3 started on or before 5 January
  assert.strictEqual(m.returned, 1);          // u1 came back 7+ days after starting; u3 did not
  assert.deepStrictEqual(m.survey.answers, { yes: 1, no: 1, notyet: 0 });
  assert.strictEqual(m.survey.wrong.length, 1); assert.strictEqual(m.crashes, 1);
  assert.strictEqual(m.weeks.length, 4); assert.strictEqual(m.weeks[3].users, 3);
});
t('the Usage sheet has a scrambled ID, never an email', () => {
  const src = read('backend/Insights.js');
  assert.ok(/appendRow\(\['day', 'user', 'deadlines found', 'corrections', 'reminders', 'first day'\]\)/.test(src));
  assert.ok(/sh\.appendRow\(\[c\.day, user, c\.found, c\.fixed, c\.reminded, c\.first\]\)/.test(src) && /var user = userHash_\(email\)/.test(src));
});
t('stats.js sends nothing from the mail itself', () => {
  const src = read('app/stats.js').replace(/\/\/.*$/gm, '');
  assert.ok(!/\.(subject|snippet|body|from|fromName|html)\b/.test(src));
});
t('the Privacy Policy explains usage counts and the survey, and both can be turned off or skipped', () => {
  const p = read('app/privacy.html');
  assert.ok(/Usage counts:/.test(p) && /one-week survey/.test(p) && /usage counts in Settings/.test(p) && /Not now/.test(p));
});
t('the switch survives sign-out, and stats.js is loaded and cached', () => {
  assert.ok(/'sm-nostats': 1/.test(read('app/device.js')));
  assert.ok(read('app/index.html').indexOf('src="stats.js"') > 0 && /'stats\.js'/.test(read('app/sw.js')));
});

console.log(passed + '/' + total + ' stats tests passed');
if (passed !== total) process.exit(1);
