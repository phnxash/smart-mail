// Changed and repeated deadlines: findChange (backend/Extract.js) reads what kind of change an email announces,
// and SMDeadlines.merge (app/deadlines.js) keeps one item per deadline with its newest date.
// Run with:  node tests/changes.test.js
const assert = require('assert');
const { findChange } = require('../backend/Extract.js');
const D = require('../app/deadlines.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const sent = '2026-12-15T09:00:00+05:30';
const ist = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);

t('findChange: the kind of change', () => {
  const k = (subject, body) => (findChange({ subject, body, date: sent }) || {}).kind || null;
  assert.strictEqual(k('Fee payment: last date extended to 31.12.2026', 'The last date is extended.'), 'extended');
  assert.strictEqual(k('Extension of last date for payment of Examination Fee', 'extended up to 10-12-2026'), 'extended');
  assert.strictEqual(k('POSTPONED: Git workshop moved to Wednesday', 'The workshop is postponed.'), 'postponed');
  assert.strictEqual(k('CHANGE: DM Assignment 3 now due Saturday', 'the deadline for Assignment 3 is advanced'), 'preponed');
  assert.strictEqual(k('RESCHEDULED: Physics lab external', 'is rescheduled from 10.12.2026 to 11.12.2026'), 'rescheduled');
  assert.strictEqual(k('CANCELLED: Saturday extra class', 'The extra class stands cancelled.'), 'cancelled');
  assert.strictEqual(k('Reminder: hostel fee due on 20.12.2026', 'This is a reminder.'), 'repeat');
  assert.strictEqual(k('Last call: registrations close tomorrow night', 'Only 1 day left!'), 'repeat');
  assert.strictEqual(k('Hackathon registrations open', 'Register by 20 Dec.'), null);
});
t('findChange: the old date, when the email names it', () => {
  const c = findChange({ subject: 'Postponement of exam', body: 'The examination scheduled on 16.12.2026 (Wednesday) is POSTPONED to 24.12.2026 (Thursday), 10:00 AM.', date: sent });
  assert.strictEqual(c.kind, 'postponed');
  assert.strictEqual(ist(c.from), '2026-12-16');
  const e = findChange({ subject: 'Merit scholarship: last date extended', body: 'The last date is extended from 15.12.2026 to 31.12.2026, 5:00 PM.', date: sent });
  assert.strictEqual(ist(e.from), '2026-12-15');
  assert.strictEqual(findChange({ subject: 'Reminder', body: 'Pay by 20.12.2026.', date: sent }).from, undefined, 'a reminder has no old date');
});
t('findChange: quoted replies do not count', () => {
  assert.strictEqual(findChange({ subject: 'Re: notes', body: 'thanks!\n\nOn Fri, 20 Nov 2026 at 21:10, Rohan wrote:\n> the quiz is postponed\n', date: sent }), null);
});

const mail = (id, date, from, subject, deadline, change) => ({ id, date, from, subject, snippet: '', section: 'academics', deadline: deadline || '', change: change === undefined ? null : change });
const at = (d) => d + 'T12:00:00.000Z';
t('merge: an extension replaces the first date and says what changed', () => {
  const r = D.merge([
    mail('a', '2026-12-02T09:00:00+05:30', 'hostel@uni.edu.in', 'Payment of Hostel & Mess Fee - Last date 20.12.2026', at('2026-12-20')),
    mail('b', '2026-12-18T09:00:00+05:30', 'hostel@uni.edu.in', 'Hostel & Mess fee: last date extended to 31.12.2026', at('2026-12-31'), { kind: 'extended' })
  ]);
  assert.strictEqual(r.hidden.a, 'b', 'the old item is hidden behind the new one');
  assert.ok(!r.hidden.b);
  assert.strictEqual(ist(r.changed.b.from), '2026-12-20');
  assert.strictEqual(r.changed.b.kind, 'extended');
});
t('merge: a reminder with the same date folds into one item', () => {
  const r = D.merge([
    mail('a', '2026-12-09T10:00:00+05:30', 'coe@uni.edu.in', 'Hall Tickets released - download by 12.12.2026', at('2026-12-12')),
    mail('b', '2026-12-11T09:00:00+05:30', 'coe@uni.edu.in', 'Reminder: Download your hall ticket by tomorrow (12.12.2026)', at('2026-12-12'), { kind: 'repeat' })
  ]);
  assert.strictEqual(Object.keys(r.hidden).length, 1);
  assert.ok(!r.changed.b, 'same date: nothing changed');
});
t('merge: a cancellation hides the item', () => {
  const r = D.merge([
    mail('a', '2026-12-03T11:30:00+05:30', 'lavanya.c@uni.edu.in', 'Extra class - Semiconductor Physics - Saturday 5 Dec', at('2026-12-05')),
    mail('b', '2026-12-04T09:15:00+05:30', 'lavanya.c@uni.edu.in', 'CANCELLED: Saturday extra class (5 Dec)', '', { kind: 'cancelled' })
  ]);
  assert.strictEqual(r.cancelled.a, 'b');
  assert.ok(r.hidden.a);
});
t('merge: a change to one paper of a timetable keeps the timetable', () => {
  const r = D.merge([
    mail('a', '2026-11-28T09:10:00+05:30', 'coe@uni.edu.in', 'End Semester Examinations - Time Table', at('2026-12-14')),
    mail('b', '2026-12-15T09:00:00+05:30', 'coe@uni.edu.in', 'Postponement of End Semester Examination scheduled on 16.12.2026', at('2026-12-24'), { kind: 'postponed', from: at('2026-12-16') })
  ]);
  assert.deepStrictEqual(r.hidden, {}, 'the 14 Dec exam still stands');
});
t('merge: different deadlines from the same sender stay apart', () => {
  const r = D.merge([
    mail('a', '2026-11-20T09:00:00+05:30', 'codingclub@uni.edu.in', 'CodeSprint 2026 | 24-hour Internal Hackathon | Registrations Open', at('2026-11-30')),
    mail('b', '2026-11-23T15:20:00+05:30', 'codingclub@uni.edu.in', 'Git & GitHub Hands-on Workshop | Saturday, 28 Nov', at('2026-11-26')),
    mail('c', '2026-11-29T10:30:00+05:30', 'codingclub@uni.edu.in', 'CodeSprint 2026: Registrations extended till 2nd Dec!', at('2026-12-02'), { kind: 'extended' })
  ]);
  assert.strictEqual(r.hidden.a, 'c');
  assert.ok(!r.hidden.b, 'the workshop is a different deadline');
});
t('merge: the same topic from another sender is not merged', () => {
  const r = D.merge([
    mail('a', '2026-12-01T09:00:00+05:30', 'accounts@uni.edu.in', 'Semester fee last date 20 Dec', at('2026-12-20')),
    mail('b', '2026-12-10T09:00:00+05:30', 'accounts@fee-portal.in', 'FINAL NOTICE: semester fee last date extended', at('2026-12-28'), { kind: 'extended' })
  ]);
  assert.deepStrictEqual(r.hidden, {});
});
t('merge: works from the subject when an older mail has no change field', () => {
  const r = D.merge([
    mail('a', '2026-12-02T09:00:00+05:30', 'hostel@uni.edu.in', 'Payment of Hostel & Mess Fee - Last date 20.12.2026', at('2026-12-20')),
    Object.assign(mail('b', '2026-12-18T09:00:00+05:30', 'hostel@uni.edu.in', 'Hostel & Mess fee: last date extended to 31.12.2026', at('2026-12-31')), { change: undefined })
  ], { findChange });
  assert.strictEqual(r.hidden.a, 'b');
});

console.log(passed + '/' + total + ' change checks passed');
process.exit(passed === total ? 0 : 1);
