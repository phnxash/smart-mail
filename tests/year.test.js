// Tests for app/year.js (year of study from the sign-in address and mail). Run with: node tests/year.test.js
const assert = require('assert');
const Y = require('../app/year.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n  ') : e)); } }

const DEC26 = new Date(2026, 11, 23);   // December 2026: academic year 2026-27
const MAIL_DATE = '2026-11-20T10:00:00Z';
let k = 0;
const mails = (subject, count, extra) => Array.from({ length: count }, () => Object.assign({ id: 'm' + (++k), threadId: 't' + k, date: MAIL_DATE, subject, snippet: '' }, extra || {}));

t('the academic year starts in July: the year moves up on 1 July', () => {
  assert.strictEqual(Y.academicStart(new Date(2027, 5, 30)), 2026);
  assert.strictEqual(Y.academicStart(new Date(2027, 6, 1)), 2027);
  assert.strictEqual(Y.yearFromStart(2025, new Date(2027, 5, 30)), 2);
  assert.strictEqual(Y.yearFromStart(2025, new Date(2027, 6, 1)), 3);
  assert.strictEqual(Y.labelFor(3), 'Third year');
});

t('years outside 1 to 5 are not claimed (not started, or finished)', () => {
  assert.strictEqual(Y.yearFromStart(2027, DEC26), 0);
  assert.strictEqual(Y.yearFromStart(2020, DEC26), 0);
  assert.strictEqual(Y.yearFromStart(2022, DEC26), 5);
});

t('a roll number in the address gives the year, with high confidence', () => {
  const a = Y.detect({ email: '21bce1234@college.example.edu', mail: [], now: new Date(2022, 11, 1) });
  assert.strictEqual(a.year, 2); assert.strictEqual(a.confidence, 'high'); assert.strictEqual(a.start, 2021);
  const c = Y.detect({ email: 'ap26110099999@college.example.edu', mail: [], now: DEC26 });
  assert.strictEqual(c.label, 'First year'); assert.strictEqual(c.confidence, 'high');
  assert.match(c.why, /26/);
});

t('a name-style address, or a personal address, says nothing', () => {
  assert.strictEqual(Y.detect({ email: 'ashish_vegesna@srmap.edu.in', mail: [], now: DEC26 }), null);
  assert.strictEqual(Y.detect({ email: '21bce1234@gmail.com', mail: [], now: DEC26 }), null);
  assert.strictEqual(Y.detect({ email: 'ravi25123@outlook.com', mail: [], now: DEC26 }), null);
  assert.strictEqual(Y.detect({ email: '', mail: [], now: DEC26 }), null);
});

t('an implausible year in the address is ignored', () => {
  assert.strictEqual(Y.detect({ email: '99abc123@college.example.edu', mail: [], now: DEC26 }), null);
  assert.strictEqual(Y.detect({ email: '40abc123@college.example.edu', mail: [], now: DEC26 }), null);
  assert.strictEqual(Y.detect({ email: 'ab12345678901@college.example.edu', mail: [], now: DEC26 }), null);
});

t('looser address shapes are only a medium-confidence suggestion', () => {
  const d = Y.detect({ email: 'ashish.vegesna2024@college.example.edu', mail: [], now: DEC26 });
  assert.strictEqual(d.year, 3); assert.strictEqual(d.confidence, 'medium');
  const b = Y.detect({ email: 'cs24b001@college.example.edu', mail: [], now: DEC26 });
  assert.strictEqual(b.year, 3); assert.strictEqual(b.confidence, 'medium');
});

t('a batch range in several mails is a medium suggestion with a reason', () => {
  const mail = mails('Fee reminder for the 2024-28 batch', 4);
  const d = Y.detect({ email: 'someone@college.example.edu', mail, now: DEC26 });
  assert.strictEqual(d.year, 3); assert.strictEqual(d.confidence, 'medium'); assert.strictEqual(d.start, 2024);
  assert.match(d.why, /4 of your mails mention the 2024.28 batch/);
});

t('an academic-year range is not a batch', () => {
  assert.strictEqual(Y.detect({ mail: mails('Academic year 2026-27 calendar', 5), now: DEC26 }), null);
  assert.strictEqual(Y.detect({ mail: mails('Fees for the 2026-27 batch', 5), now: DEC26 }), null);
  assert.deepStrictEqual(Y.yearsIn('batch 2024-2028', DEC26).map((x) => x.year), [3]);
  assert.deepStrictEqual(Y.yearsIn('2024-28 batch', DEC26).map((x) => x.year), [3]);
});

t('a notice about several years is no vote', () => {
  const mail = mails('Placement drive for the 2022-26 batch and the 2023-27 batch and the 2024-28 batch', 6);
  assert.strictEqual(Y.detect({ mail, now: DEC26 }), null);
});

t('year wording needs a student-cohort word next to it', () => {
  assert.deepStrictEqual(Y.yearsIn('Orientation for II year B.Tech students', DEC26).map((x) => x.year), [2]);
  assert.deepStrictEqual(Y.yearsIn('Exam timetable: 3rd year', DEC26).map((x) => x.year), [3]);
  assert.deepStrictEqual(Y.yearsIn('Year 4 students: project forms', DEC26).map((x) => x.year), [4]);
  assert.deepStrictEqual(Y.yearsIn('Our second year in a row of record sales', DEC26), []);
  assert.deepStrictEqual(Y.yearsIn('I year-end summary attached', DEC26), []);
  assert.deepStrictEqual(Y.yearsIn('year 2027 planning', DEC26), []);
});

t('semesters map to years (two semesters a year)', () => {
  assert.deepStrictEqual(Y.yearsIn('Semester 3 exam timetable', DEC26).map((x) => x.year), [2]);
  assert.deepStrictEqual(Y.yearsIn('Results of IV Sem', DEC26).map((x) => x.year), [2]);
  assert.deepStrictEqual(Y.yearsIn('5th semester registration', DEC26).map((x) => x.year), [3]);
  assert.deepStrictEqual(Y.yearsIn('Seminar on AI', DEC26), []);
});

t('three or more threads that clearly agree give a suggestion; fewer do not', () => {
  const d = Y.detect({ mail: mails('II year B.Tech students: timetable', 3), now: DEC26 });
  assert.strictEqual(d.year, 2); assert.strictEqual(d.confidence, 'medium'); assert.match(d.why, /second year students/);
  assert.strictEqual(Y.detect({ mail: mails('II year B.Tech students: timetable', 2), now: DEC26 }), null);
});

t('mixed years in the mail give nothing when there is no clear majority', () => {
  const mail = mails('I year students: orientation', 3).concat(mails('III year students: placement', 3));
  assert.strictEqual(Y.detect({ mail, now: DEC26 }), null);
  const mostly = mails('I year students: orientation', 7).concat(mails('III year students: placement', 2));
  assert.strictEqual(Y.detect({ mail: mostly, now: DEC26 }).year, 1);
});

t('one thread counts once, and old mail from last academic year is ignored', () => {
  const same = Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, threadId: 'same', date: MAIL_DATE, subject: 'II year students: timetable', snippet: '' }));
  assert.strictEqual(Y.detect({ mail: same, now: DEC26 }), null);
  assert.strictEqual(Y.detect({ mail: mails('II year students: timetable', 5, { date: '2026-05-01T00:00:00Z' }), now: DEC26 }), null);
  assert.strictEqual(Y.detect({ mail: mails('II year students: timetable', 5, { date: '2027-03-01T00:00:00Z' }), now: DEC26 }), null);
});

t('a thread that disagrees with itself counts for nothing', () => {
  const mail = [
    { id: 'a', threadId: 'T', date: MAIL_DATE, subject: 'I year students', snippet: '' },
    { id: 'b', threadId: 'T', date: MAIL_DATE, subject: 'III year students', snippet: '' }
  ].concat(mails('I year students: orientation', 2));
  assert.strictEqual(Y.detect({ mail, now: DEC26 }), null);
});

t('sources must agree: disagreement says nothing; agreement makes it confident', () => {
  const yr1 = 'ap26110099999@college.example.edu';
  assert.strictEqual(Y.detect({ email: yr1, mail: mails('III year students: placement', 4), now: DEC26 }), null);
  const both = Y.detect({ email: yr1, mail: mails('I year students: orientation', 4), now: DEC26 });
  assert.strictEqual(both.year, 1); assert.strictEqual(both.confidence, 'high');
  const mediumTwice = Y.detect({ email: 'cs24b001@college.example.edu', mail: mails('III year students: timetable', 3), now: DEC26 });
  assert.strictEqual(mediumTwice.confidence, 'high');
});

t('what is shown: your own text wins, then an accepted year, then a confident detection', () => {
  const hi = Y.detect({ email: 'ap26110099999@college.example.edu', mail: [], now: DEC26 });
  const med = Y.detect({ mail: mails('II year students: timetable', 3), now: DEC26 });
  assert.deepStrictEqual(Y.shown({ year: 'Final year' }, hi, DEC26), { label: 'Final year', source: 'you' });
  assert.strictEqual(Y.shown({}, hi, DEC26).label, 'First year');
  assert.strictEqual(Y.shown({}, med, DEC26), null, 'a suggestion from mail is never shown by itself');
  assert.strictEqual(Y.shown({}, null, DEC26), null);
  assert.strictEqual(Y.shown({ yearNo: hi.start }, hi, DEC26), null, 'rejected');
  assert.strictEqual(Y.shown({ yearNo: 2020 }, hi, DEC26).label, 'First year', 'a different detection is not blocked');
});

t('an accepted year moves up by itself after 1 July, and ends after graduation', () => {
  const p = { yearStart: 2025 };
  assert.strictEqual(Y.shown(p, null, new Date(2026, 11, 1)).label, 'Second year');
  assert.strictEqual(Y.shown(p, null, new Date(2027, 5, 30)).label, 'Second year');
  assert.strictEqual(Y.shown(p, null, new Date(2027, 6, 1)).label, 'Third year');
  assert.strictEqual(Y.shown(p, null, new Date(2030, 5, 30)).label, 'Fifth year');
  assert.strictEqual(Y.shown(p, null, new Date(2030, 6, 1)), null);
});

t('the suggestion in Settings hides when you typed, accepted or rejected', () => {
  const med = Y.detect({ mail: mails('II year students: timetable', 3), now: DEC26 });
  assert.ok(Y.suggestion({}, med));
  assert.strictEqual(Y.suggestion({ year: 'Second' }, med), null);
  assert.strictEqual(Y.suggestion({ yearStart: 2025 }, med), null);
  assert.strictEqual(Y.suggestion({ yearNo: med.start }, med), null);
  assert.strictEqual(Y.suggestion({}, null), null);
});

t('bad input never throws', () => {
  assert.strictEqual(Y.detect(), null);
  assert.strictEqual(Y.detect({ mail: [{}, { date: 'x' }, null].filter(Boolean), email: 5 }), null);
  assert.strictEqual(Y.shown(), null);
  assert.strictEqual(Y.suggestion(), null);
});

console.log(passed + '/' + total + ' year tests passed');
process.exit(passed === total ? 0 : 1);
