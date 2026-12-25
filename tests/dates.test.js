// Reading the right date and time (backend/Extract.js): findDeadline for Courses and People mail, extractCardFree
// for Opportunities. All emails here are made up. Run with:  node tests/dates.test.js
const assert = require('assert');
const { findDeadline, extractCardFree, aiDate, AI_DATE_QUESTION } = require('../backend/Extract.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const sent = '2026-12-10T09:00:00+05:30'; // a Thursday
// India time, "2026-12-14T17:00"
const ist = (iso) => (iso ? new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16) : '');
const due = (subject, body, section) => ist((findDeadline({ subject, body, date: sent }, section || 'academics') || {}).iso);
const card = (subject, body) => extractCardFree({ subject, body, fromName: 'Club', from: 'club@example.edu', links: [], date: sent });

t('a date without a time takes the time written with the same day elsewhere', () => {
  assert.strictEqual(due('DM Assignment 3 - due 14 Dec', 'Upload your solutions on the LMS by 14th December 2026, 11:59 PM.'), '2026-12-14T23:59');
});
t('today, tomorrow and weekdays count from the day the email was sent', () => {
  assert.strictEqual(due('Physics assignment submission today', 'It must be submitted today by 5 PM in the staff room.'), '2026-12-10T17:00');
  assert.strictEqual(due('Reminder: lab records', 'Lab records must be submitted tomorrow (Friday) by 4 PM.'), '2026-12-11T16:00');
  assert.strictEqual(due('Fee', 'Pay the fee on Monday before 2 PM at the accounts office.'), '2026-12-14T14:00');
});
t('a written date beats a day in words', () => {
  assert.strictEqual(due('Hostel fee', 'As of today only 20 have paid. Last date: 24 December 2026, 11:59 PM.'), '2026-12-24T23:59');
});
t('the new date of a change wins over the old one', () => {
  assert.strictEqual(due('Postponement of Physics exam scheduled on 16.12.2026', 'The examination scheduled on 16.12.2026 (Wednesday) is POSTPONED to 24.12.2026 (Thursday), 10:00 AM to 1:00 PM.'), '2026-12-24T10:00');
  assert.strictEqual(due('Scholarship: last date extended', 'The last date for applications is extended from 15.12.2026 to 31.12.2026, 5:00 PM.'), '2026-12-31T17:00');
});
t('a circular\'s own date, a payment date and a results date are not deadlines', () => {
  assert.strictEqual(due('Time Table', 'Circular No: COE/041 Date: 10.12.2026 Sub: End Semester Examinations. The examinations will be held as per the following schedule. Session: FN, 10:00 AM to 1:00 PM. 21.12.2026 (Monday) - Calculus'), '2026-12-21T10:00');
  assert.strictEqual(due('Payment received', 'We acknowledge receipt of Rs 25,000 towards the tuition fee. Date of payment: 10-12-2026.'), '');
  assert.strictEqual(due('Results', 'The results of the examinations will be declared on or after 08.01.2027 on the ERP.'), '');
});
t('a date before the email was sent is never the deadline', () => {
  assert.strictEqual(due('Fee', 'The fee due on 1 Dec was not paid. Pay it by 20 Dec 2026.'), '2026-12-20T09:00');
});
t('a meeting in Courses mail has its date', () => {
  assert.strictEqual(due('Mentor-mentee meeting', 'Our mentor-mentee meeting will be on Thursday, 7 January 2027 at 4:00 PM in Room 412.'), '2027-01-07T16:00');
});
t('EOD and midnight are the end of the day', () => {
  assert.strictEqual(due('Assignment', 'Submit the assignment by 15 Dec EOD.'), '2026-12-15T23:59');
});
t('opportunities: registration closes, said in many ways', () => {
  const dl = (s, b) => ist(card(s, b).deadline_iso);
  assert.strictEqual(dl('Bootcamp registrations', 'Registrations for the Winter Bootcamp (28 Dec - 2 Jan, online) close tomorrow, 11 December 2026.'), '2026-12-11T09:00');
  assert.strictEqual(dl('Git workshop | Saturday, 19 Dec', 'Date: Saturday, 19th December 2026 Time: 10:00 AM. Register by Monday, 6 PM using the form.'), '2026-12-14T18:00');
  assert.strictEqual(dl('Tech talk | 18 Dec', 'Date: Friday, 18 December 2026. Register via the form by 16 Dec EOD.'), '2026-12-16T23:59');
  assert.strictEqual(dl('Byte Battle POSTPONED', 'New contest date: Wednesday, 13 January 2027, 2:00 PM. Registrations now close on Monday, 11 January 2027, 11:59 PM.'), '2027-01-11T23:59');
});
t('opportunities: the new event date of a change', () => {
  const c = card('RESCHEDULED: online test now on Friday', 'The online test earlier scheduled on 09.01.2027 (Saturday) is rescheduled to 08.01.2027 (Friday), 10:00 AM.');
  assert.strictEqual(ist(c.event_start_iso), '2027-01-08T10:00');
});
t('sure dates and the sentence they came from', () => {
  const d = findDeadline({ subject: 'Lab record', body: 'Dear students,\nPlease submit the lab record by 20 Dec 2026, 4 PM in Lab 2. Late records get zero.', date: sent }, 'academics');
  assert.strictEqual(d.sure, true);
  assert.strictEqual(d.quote, 'Please submit the lab record by 20 Dec 2026, 4 PM in Lab 2');
  assert.strictEqual(findDeadline({ subject: 'Assignment', body: 'It must be submitted today by 5 PM.', date: sent }, 'academics').sure, false, 'a day in words: check it');
  const c = card('Robotics meetup', 'Join us for robots and pizza. 18 Dec 2026, Hall 2.');
  assert.strictEqual(c.start_sure, false, 'only the first date in the mail: check it');
  assert.strictEqual(card('Hackathon', 'Registrations close on 15 Dec 2026, 11:59 PM.').deadline_sure, true);
});
t('AI second reader: its date counts only when that day is written in the email', () => {
  const email = { subject: 'Workshop', body: 'Workshop on 18 Dec 2026, 10 AM. Register by 15 December 2026.', date: sent };
  assert.strictEqual(ist((aiDate('DATE: 2026-12-15 23:59', email) || {}).iso), '2026-12-15T23:59', 'a day in the email, with the AI time');
  assert.strictEqual(ist((aiDate('DATE: 2026-12-18', email) || {}).iso), '2026-12-18T10:00', 'no time from the AI: the time written in the email');
  assert.strictEqual(aiDate('DATE: 2026-12-20 10:00', email), null, 'a day that is not in the email is never used');
  assert.strictEqual(aiDate('DATE: none', email), null);
  assert.strictEqual(aiDate('I think it is the 15th', email), null, 'no DATE line: nothing');
  assert.ok(/DATE: none/.test(AI_DATE_QUESTION));
});
console.log(passed + '/' + total + ' date checks passed');
if (passed !== total) process.exit(1);
