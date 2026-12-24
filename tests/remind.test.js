// Tests for reminders (app/remind.js) and how the app runs them. Run with:  node tests/remind.test.js
const assert = require('assert');
const fs = require('fs');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}

let R = null;
try { R = require('../app/remind.js'); } catch (e) { total++; console.log('FAIL app/remind.js does not load: ' + e.message); }
const at = (s) => new Date(s).getTime();
if (R) {
  // "Remind me" on an item: fires once, when its time comes.
  const map = { m1: { at: '2026-12-24T09:00:00.000Z', title: 'Lab record' }, m2: { at: '2026-12-25T09:00:00.000Z', title: 'Later' } };
  check('B3 a "Remind me" that is due fires', R.due(map, [], at('2026-12-24T09:00:30.000Z')).map((x) => x.id + ':' + x.title), ['m1:Lab record']);
  check('B3 ... and not again on the next check', R.due(map, [], at('2026-12-24T09:01:00.000Z')).length, 0);
  check('B3 a future one waits', map.m2.fired, undefined);
  check('B3 an overdue one fires when the app opens, and says it is late', R.due(map, [], at('2026-12-26T12:00:00.000Z')).map((x) => x.id + ':' + x.late), ['m2:true']);

  // A calendar item with "remind 30 minutes before".
  const exam = { id: 'c1', title: 'DBMS exam', type: 'event', start: '2026-12-28T04:30:00.000Z', repeat: 'none', remind: 30 };
  check('B3 not before its time', R.due({}, [exam], at('2026-12-28T03:59:00.000Z')).length, 0);
  check('B3 30 minutes before', R.due({}, [exam], at('2026-12-28T04:00:10.000Z')).map((x) => x.id + ' ' + x.at), ['c1 2026-12-28T04:30:00.000Z']);
  check('B3 once only', R.due({}, [exam], at('2026-12-28T04:05:00.000Z')).length, 0);
  const old = { id: 'c2', title: 'Old', type: 'event', start: '2026-12-20T04:30:00.000Z', repeat: 'none', remind: 0 };
  check('B3 a calendar reminder more than 6 hours late is skipped', R.due({}, [old], at('2026-12-20T11:00:00.000Z')).length, 0);

  // Repeats: every date reminds, not only the first.
  const weekly = { id: 'c3', title: 'Weekly report', type: 'task', start: '2026-12-21T12:30:00.000Z', repeat: 'weekly', remind: 60 };
  check('B3 weekly: the first date', R.due({}, [weekly], at('2026-12-21T11:31:00.000Z')).map((x) => x.at), ['2026-12-21T12:30:00.000Z']);
  check('B3 weekly: the next week too', R.due({}, [weekly], at('2026-12-28T11:31:00.000Z')).map((x) => x.at), ['2026-12-28T12:30:00.000Z']);
  check('B3 weekly: once per date', R.due({}, [weekly], at('2026-12-28T11:45:00.000Z')).length, 0);
  const daily = { id: 'c4', title: 'Practice', type: 'reminder', start: '2026-12-20T03:30:00.000Z', repeat: 'daily', remind: 0, notified: true };
  check('B3 an item the old code marked still reminds on its next dates', R.due({}, [daily], at('2026-12-24T03:30:20.000Z')).map((x) => x.at), ['2026-12-24T03:30:00.000Z']);
  const doneRepeat = { id: 'c5', title: 'Gym', type: 'task', start: '2026-12-24T01:30:00.000Z', repeat: 'daily', remind: 0, done: true };
  check('B3 done applies to its first date only (as on the calendar)', R.due({}, [doneRepeat], at('2026-12-24T01:30:20.000Z')).length + ' ' + R.due({}, [doneRepeat], at('2026-12-25T01:30:20.000Z')).length, '0 1');
  const doneOnce = { id: 'c6', title: 'Pay fee', type: 'deadline', start: '2026-12-24T01:30:00.000Z', repeat: 'none', remind: 0, done: true };
  check('B3 a done item does not remind', R.due({}, [doneOnce], at('2026-12-24T01:30:20.000Z')).length, 0);
  check('B3 no reminder chosen: nothing fires', R.due({}, [{ id: 'c7', title: 'x', start: '2026-12-24T01:30:00.000Z', remind: '' }], at('2026-12-24T01:30:20.000Z')).length, 0);
  check('B3 broken saved data is skipped, not a crash', R.due({ x: null, y: { at: 'not a date' } }, [{ id: 'c8', start: 'nope', remind: 5 }], at('2026-12-24T01:30:20.000Z')).length, 0);

  // times(): the dates a calendar item happens on (the calendar uses the same list).
  check('B3 times: weekly dates in a window', R.times(weekly, at('2026-12-21T00:00:00Z'), at('2027-01-05T00:00:00Z')).map((t) => new Date(t).toISOString().slice(0, 10)), ['2026-12-21', '2026-12-28', '2027-01-04']);
  check('B3 times: one date when it does not repeat', R.times(exam, at('2026-12-01T00:00:00Z'), at('2027-01-01T00:00:00Z')).length, 1);

  // B11: monthly on the 31st falls on the last day of shorter months (31 Jan used to become 3 Mar, and March got two dates).
  const local = (y, mo, d, h, mi) => new Date(y, mo, d, h || 0, mi || 0).getTime();
  const day = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.getHours() + ':' + d.getMinutes(); };
  const fee = { id: 'm1', title: 'Hostel fee', type: 'deadline', start: new Date(local(2027, 0, 31, 9, 30)).toISOString(), repeat: 'monthly' };
  check('B11 monthly from 31 Jan: the last day of each shorter month, same time', R.times(fee, local(2027, 0, 1), local(2027, 5, 1)).map(day),
    ['2027-1-31 9:30', '2027-2-28 9:30', '2027-3-31 9:30', '2027-4-30 9:30', '2027-5-31 9:30']);
  check('B11 monthly: a leap year has 29 Feb', R.times(Object.assign({}, fee, { start: new Date(local(2028, 0, 30, 8)).toISOString() }), local(2028, 1, 1), local(2028, 2, 1)).map(day), ['2028-2-29 8:0']);
  check('B11 monthly: the same day each month when the month has it', R.times(Object.assign({}, fee, { start: new Date(local(2026, 10, 15, 18)).toISOString() }), local(2027, 0, 1), local(2027, 2, 1)).map(day), ['2027-1-15 18:0', '2027-2-15 18:0']);
  check('B11 monthly: no month gets two dates', R.times(fee, local(2027, 0, 1), local(2028, 0, 1)).map((t) => new Date(t).getMonth()).join(','), '0,1,2,3,4,5,6,7,8,9,10,11');
  // B11: an item from long ago still shows (the loop used to stop after 400 steps).
  const longDaily = { id: 'd1', title: 'Practice', type: 'reminder', start: new Date(local(2024, 0, 1, 7)).toISOString(), repeat: 'daily' };
  check('B11 a daily item from 2024 still happens today', R.times(longDaily, local(2026, 11, 24), local(2026, 11, 25)).map(day), ['2026-12-24 7:0']);
  const longWeekly = { id: 'w1', title: 'Club', type: 'event', start: new Date(local(2010, 0, 4, 17)).toISOString(), repeat: 'weekly' };
  check('B11 a weekly item from 2010 still happens on its weekday', R.times(longWeekly, local(2026, 11, 21), local(2026, 11, 28)).map(day), ['2026-12-21 17:0']);
  check('B11 a monthly item from 2000 still happens', R.times(Object.assign({}, fee, { start: new Date(local(2000, 0, 31, 9, 30)).toISOString() }), local(2027, 1, 1), local(2027, 2, 1)).map(day), ['2027-2-28 9:30']);
  check('B11 a whole year of a daily item, every day once', R.times(longDaily, local(2027, 0, 1), local(2028, 0, 1)).length, 365);
  check('B11 the window before the start has nothing', R.times(longDaily, local(2023, 0, 1), local(2023, 1, 1)).length, 0);
  check('B11 an unknown repeat counts as once (not the same date 400 times)', R.times({ start: new Date(local(2027, 0, 5)).toISOString(), repeat: 'yearly' }, local(2027, 0, 1), local(2028, 0, 1)).length, 1);

  // X1: Done on a later date of a repeating item marks that date (it used to mark only the first date).
  const gym = { id: 'g1', title: 'Gym', type: 'task', start: new Date(local(2026, 11, 21, 6)).toISOString(), repeat: 'daily', remind: 0 };
  const d23 = local(2026, 11, 23, 6), d21 = local(2026, 11, 21, 6), d24 = local(2026, 11, 24, 6);
  R.setDoneAt(gym, d23, true, local(2026, 11, 23, 7));
  check('X1 done on the 23rd marks the 23rd', R.doneAt(gym, d23), true);
  check('X1 … not the first date, not the next', R.doneAt(gym, d21) + ' ' + R.doneAt(gym, d24), 'false false');
  check('X1 … and no reminder for that date, the others still remind', R.due({}, [gym], d23 + 20e3).length + ' ' + R.due({}, [gym], d24 + 20e3).length, '0 1');
  R.setDoneAt(gym, d23, false);
  check('X1 Undo done clears that date only', R.doneAt(gym, d23), false);
  const oldMark = { id: 'g2', title: 'Gym', start: new Date(d21).toISOString(), repeat: 'daily', done: true };
  check('X1 the old single mark still counts for the first date only', R.doneAt(oldMark, d21) + ' ' + R.doneAt(oldMark, d23), 'true false');
  R.setDoneAt(oldMark, d21, false);
  check('X1 … and can be undone', R.doneAt(oldMark, d21), false);
  const once = { id: 'o1', title: 'Pay', start: new Date(d21).toISOString(), repeat: 'none' };
  R.setDoneAt(once, d21, true, 5);
  check('X1 a one-time item: done is the item\'s own mark', once.done === true && once.doneAt === 5 && R.doneAt(once, d21), true);
  const many = { id: 'g3', start: new Date(local(2024, 0, 1, 6)).toISOString(), repeat: 'daily' };
  for (let i = 0; i < 900; i++) R.setDoneAt(many, local(2024, 0, 1 + i, 6), true, local(2024, 0, 1 + i, 7));
  check('X1 marks older than 400 days are let go (the saved item stays small)', Object.keys(many.doneOn).length <= 401, true);
  check('X1 … the recent ones are kept', R.doneAt(many, local(2024, 0, 900, 6)), true);
}

// The app runs the check on start, every 30 seconds and when you come back, and says reminders need the app open.
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const calls = (app.match(/checkReminders\b/g) || []).length - (app.match(/function checkReminders\b/g) || []).length;
check('B3 the app runs checkReminders (start, timer, coming back)', calls >= 3, true);
check('B3 every 30 seconds', /setInterval\(checkReminders, 30e3\)/.test(app), true);
check('B3 when the app is shown again', /visibilitychange[^\n]*checkReminders\(\)/.test(app), true);
check('B3 the calendar uses the same dates as the reminders', /SMRemind\.times\(/.test(app), true);
check('B3 the dialogs say reminders need the app open', (app.match(/while Smart Mail is open/g) || []).length >= 2, true);
check('B3 phones get the notification through the service worker', /showNotification\(/.test(app), true);
check('B3 an edited item reminds again', /item\.notified = false; delete item\.notifiedFor;/.test(app), true);
// B11 / X1 in the app: the calendar and Today use the same per-date marks, and every Done and Skip button says which date.
check('X1 the calendar shows done per date', /done: SMRemind\.doneAt\(c, at\)/.test(app), true);
check('B11 Today shows a repeating item on its next date (not only its first)', /SMRemind\.times\(c, now - 12 \* 3600e3, dayStart\(now\) \+ 7 \* 864e5\)\.filter\(function \(t\) \{ return !SMRemind\.doneAt\(c, t\) && !calSkipped\(c, t\); \}\)/.test(app), true);
check('X1 Today\'s Mark done and Skip carry the date', /data-need-done="' \+ esc\(it\.id\) \+ '"' \+ onDate/.test(app) && /data-need-skip="' \+ esc\(it\.id\) \+ '"' \+ onDate/.test(app), true);
check('X1 the calendar\'s Done buttons carry the date', (app.match(/data-cal-done="' \+ esc\(o\.id\) \+ '" data-cal-at="' \+ esc\(o\.at\) \+ '"/g) || []).length, 2);
check('X1 the handlers pass the date on', /markDone\(x\.dataset\.needDone, x\.closest\('\.need'\), x\.dataset\.needAt\)/.test(app) && /skip\(x\.dataset\.needSkip, x\.closest\('\.need'\), x\.dataset\.needAt\)/.test(app) &&
  /toggleDone\(x\.dataset\.calDone, x\.dataset\.calAt\)/.test(app) && /setDone\(id, x\.dataset\.calAt\)/.test(app), true);
check('X1 nothing in the app sets the old single mark on a calendar item any more', /\.c\.done = /.test(app), false);
check('X1 "done today" counts dates done today', /c\.doneOn\[k\] >= t0/.test(app), true);
const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
check('B3 index.html loads remind.js before app.js', html.indexOf('src="remind.js"') > 0 && html.indexOf('src="remind.js"') < html.indexOf('src="app.js"'), true);
check('B3 the service worker caches remind.js', /'remind\.js'/.test(sw), true);

// Review 4: the pop-up never says "Reminder: Reminder: ...".
check('Review 4 a label is added only when the text does not already start with it',
  R && R.label ? [R.label('Reminder', 'Reminder: Even semester fee payment'), R.label('Reminder', 'reminder - fee due'), R.label('Reminder', 'Fee due'), R.label('Task', 'Reminder: pay fee'), R.label('Reminder', 'Reminders for the week')]
    : 'no label()', ['Reminder: Even semester fee payment', 'reminder - fee due', 'Reminder: Fee due', 'Task: Reminder: pay fee', 'Reminder: Reminders for the week']);
check('Review 4 the app builds both reminder lines with it', /SMRemind\.label\(TYPE_LABEL\[f\.type\] \|\| 'Reminder', title\)/.test(app) && /SMRemind\.label\('Reminder', lines\[0\]\)/.test(app), true);

console.log(`${passed}/${total} reminder tests passed`);
process.exit(passed === total ? 0 : 1);
