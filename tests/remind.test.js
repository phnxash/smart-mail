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
const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
check('B3 index.html loads remind.js before app.js', html.indexOf('src="remind.js"') > 0 && html.indexOf('src="remind.js"') < html.indexOf('src="app.js"'), true);
check('B3 the service worker caches remind.js', /'remind\.js'/.test(sw), true);

console.log(`${passed}/${total} reminder tests passed`);
process.exit(passed === total ? 0 : 1);
