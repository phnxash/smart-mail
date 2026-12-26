// Google Calendar sync (app/gcal.js): which events the "Smart Mail" calendar should have, what to add,
// change or remove, and the calls it makes. Uses a made-up Calendar in memory: nothing reaches Google.
// Run with:  node tests/gcal.test.js
const assert = require('assert');
const G = require('../app/gcal.js');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}
async function checkAsync(name, fn, expected) { let got; try { got = await fn(); } catch (e) { got = 'threw: ' + e.message; } check(name, got, expected); }

const NOW = new Date(2026, 11, 26, 10, 0).getTime();
const at = (d, h, m) => new Date(2026, 11, d, h, m || 0).toISOString();

// ---------- Event ids: only the letters a-v and digits Google accepts, the same every time ----------
{
  const id = G.eventId('m:18c3f0a1b2');
  check('id uses only a-v and 0-9', /^[a-v0-9]{5,1024}$/.test(id), true);
  check('id is the same for the same item', G.eventId('m:18c3f0a1b2'), id);
  check('id differs for another item', G.eventId('m:18c3f0a1b3') !== id, true);
  check('id works for non-English titles too', /^[a-v0-9]+$/.test(G.eventId('c:పరీక్ష')), true);
}

// ---------- What the calendar should have ----------
const mail = [
  { id: 'a1', title: 'DM assignment 3', start: at(29, 23, 59), kind: 'deadline', sure: true, from: 'Dr Rao' },
  { id: 'a2', title: 'Hackathon kickoff', start: at(30, 17), kind: 'event', sure: false, from: 'Coding Club' }
];
const items = [
  { id: 'c1', title: 'Pay hostel fee', type: 'task', allDay: true, start: at(28, 0), remind: 1440 },
  { id: 'c2', title: 'Gym', type: 'reminder', start: at(27, 7), repeat: 'weekly', remind: 15 },
  { id: 'c3', title: 'Old done thing', type: 'task', start: at(27, 9), done: true },
  { id: 'c4', title: 'Rent', type: 'reminder', start: new Date(2026, 0, 31, 9).toISOString(), repeat: 'monthly', remind: '' }
];
const want = G.want({ mail, items, origin: 'https://smart-mail.example', tz: 'Asia/Kolkata' });
const byKey = {}; want.forEach((w) => { byKey[w.key] = w; });
{
  check('done one-time items are left out', Object.keys(byKey).sort(), ['c:c1', 'c:c2', 'c:c4', 'm:a1', 'm:a2']);
  const d = byKey['m:a1'].body;
  check('a deadline keeps its title', d.summary, 'DM assignment 3');
  check('a deadline is 30 minutes, at its time', [d.start.dateTime, d.end.dateTime], [at(29, 23, 59), new Date(new Date(at(29, 23, 59)).getTime() + 30 * 60000).toISOString()]);
  check('a deadline reminds a day and an hour before', d.reminders, { useDefault: false, overrides: [{ method: 'popup', minutes: 1440 }, { method: 'popup', minutes: 60 }] });
  check('a deadline does not mark you busy', d.transparency, 'transparent');
  check('the description says who sent it and links back', /From: Dr Rao/.test(d.description) && /https:\/\/smart-mail\.example\/#\/mail\/a1/.test(d.description), true);
  check('the description carries no mail text', /assignment/i.test(d.description), false);
  const e = byKey['m:a2'].body;
  check('an unsure date says so in the title', e.summary, 'Check date: Hackathon kickoff');
  check('an unsure date says so in the description', /not sure/i.test(e.description), true);
  check('an event is an hour and reminds an hour before', [new Date(e.end.dateTime) - new Date(e.start.dateTime), e.reminders.overrides], [3600e3, [{ method: 'popup', minutes: 60 }]]);
  const t = byKey['c:c1'].body;
  check('an all-day item uses dates', [t.start, t.end], [{ date: '2026-12-28' }, { date: '2026-12-29' }]);
  check('an item reminds when you asked', t.reminders.overrides, [{ method: 'popup', minutes: 1440 }]);
  const g = byKey['c:c2'].body;
  check('a weekly item repeats weekly', g.recurrence, ['RRULE:FREQ=WEEKLY']);
  check('a timed item says its time zone', g.start.timeZone, 'Asia/Kolkata');
  const r = byKey['c:c4'].body;
  check('monthly on the 31st falls on the last day of shorter months, like the app', r.recurrence, ['RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1']);
  check('no reminder chosen: no reminder', r.reminders, { useDefault: false, overrides: [] });
  check('each event has its fixed id', byKey['m:a1'].body.id, G.eventId('m:a1'));
  check('a mail date already added as your own item is not added twice',
    G.want({ mail, items: [{ id: 'c9', title: 'DM', start: at(29, 23), mailId: 'a1' }], origin: 'x', tz: 'UTC' }).map((w) => w.key), ['m:a2', 'c:c9']);
  const before = byKey['m:a1'].h;
  check('the fingerprint is the same for the same event', G.want({ mail, items, origin: 'https://smart-mail.example', tz: 'Asia/Kolkata' })[0].h, before);
  check('the fingerprint changes when the date changes', G.want({ mail: [Object.assign({}, mail[0], { start: at(30, 9) })], items: [], origin: 'https://smart-mail.example', tz: 'Asia/Kolkata' })[0].h !== before, true);
}

// ---------- The plan: add, change, remove ----------
{
  const w = [{ key: 'k1', h: 'A', end: NOW + 864e5 }, { key: 'k2', h: 'B', end: NOW + 864e5 }, { key: 'k5', h: 'E', end: NOW - 60 * 864e5 }];
  const synced = { k2: { id: 'i2', h: 'old', end: NOW + 864e5 }, k3: { id: 'i3', h: 'C', end: NOW + 864e5 }, k4: { id: 'i4', h: 'D', end: NOW - 864e5 } };
  const p = G.plan(w, synced, NOW);
  check('new items are added', p.add.map((x) => x.key), ['k1']);
  check('changed items are updated', p.change.map((x) => x.key), ['k2']);
  check('gone items still to come are removed', p.remove, ['k3']);
  check('gone items in the past stay in your calendar, just forgotten', p.forget, ['k4']);
  check('an item that ended over 30 days ago is not added', p.add.some((x) => x.key === 'k5'), false);
  check('nothing to do when all is the same', G.plan([{ key: 'k', h: 'A', end: NOW + 1 }], { k: { id: 'x', h: 'A', end: NOW + 1 } }, NOW), { add: [], change: [], remove: [], forget: [] });
}

// ---------- The calls, against a made-up Google Calendar ----------
function fakeCalendar() {
  const cals = {}, calls = [];
  let n = 0;
  async function request(method, path, body) {
    calls.push(method + ' ' + path);
    let m;
    if (method === 'POST' && path === 'calendars') { const id = 'cal' + (++n) + '@group.calendar.google.com'; cals[id] = { summary: body.summary, events: {} }; return { status: 200, data: { id } }; }
    if ((m = /^calendars\/([^/]+)$/.exec(path)) && method === 'DELETE') { const c = decodeURIComponent(m[1]); if (!cals[c]) return { status: 404, data: {} }; delete cals[c]; return { status: 204, data: {} }; }
    if ((m = /^calendars\/([^/]+)\/events(?:\/([^/?]+))?$/.exec(path))) {
      const c = cals[decodeURIComponent(m[1])], id = m[2];
      if (!c) return { status: 404, data: { error: { message: 'Not Found' } } };
      if (method === 'POST') { if (c.events[body.id]) return { status: 409, data: {} }; c.events[body.id] = body; return { status: 200, data: body }; }
      if (method === 'PUT') { if (!c.events[id]) return { status: 404, data: {} }; c.events[id] = body; return { status: 200, data: body }; }
      if (method === 'DELETE') { if (!c.events[id] || c.events[id].status === 'cancelled') return { status: 410, data: {} }; c.events[id].status = 'cancelled'; return { status: 204, data: {} }; }
    }
    return { status: 400, data: {} };
  }
  return { request, cals, calls };
}
const live = (c) => { const id = Object.keys(c.cals)[0]; return id ? Object.keys(c.cals[id].events).filter((e) => c.cals[id].events[e].status !== 'cancelled').length : 0; };

(async () => {
  const cal = fakeCalendar();
  let state = G.fresh();
  let r = await G.sync(state, want, cal.request, NOW);
  state = r.state;
  check('the first sync makes one "Smart Mail" calendar', Object.keys(cal.cals).map((k) => cal.cals[k].summary), ['Smart Mail']);
  check('the first sync adds every event', [r.added, live(cal)], [5, 5]);
  check('it remembers what it added', Object.keys(state.synced).sort(), ['c:c1', 'c:c2', 'c:c4', 'm:a1', 'm:a2']);
  cal.calls.length = 0;
  r = await G.sync(state, want, cal.request, NOW);
  check('a second sync with no change makes no calls', [cal.calls.length, r.added + r.changed + r.removed], [0, 0]);

  const moved = G.want({ mail: [Object.assign({}, mail[0], { start: at(31, 12) }), mail[1]], items: items.slice(0, 2).concat(items[3]), origin: 'https://smart-mail.example', tz: 'Asia/Kolkata' });
  r = await G.sync(r.state, moved, cal.request, NOW);
  check('a changed date updates the event', r.changed, 1);
  const calId = r.state.calId;
  check('the event has the new date', cal.cals[calId].events[G.eventId('m:a1')].start.dateTime, at(31, 12));

  const less = moved.filter((w) => w.key !== 'm:a2');
  r = await G.sync(r.state, less, cal.request, NOW);
  check('marking a coming date done removes its event', [r.removed, live(cal)], [1, 4]);

  // Another device already added the same event: Google says it exists, so it is updated instead.
  const other = fakeCalendar();
  const s2 = await G.sync(G.fresh(), want.slice(0, 1), other.request, NOW);
  const twin = { calId: s2.state.calId, synced: {} };
  r = await G.sync(twin, want.slice(0, 1), other.request, NOW);
  check('an event that is already there (409) is updated, not doubled', [r.added + r.changed, other.calls.slice(-2)], [1, ['POST calendars/' + encodeURIComponent(twin.calId) + '/events', 'PUT calendars/' + encodeURIComponent(twin.calId) + '/events/' + G.eventId('m:a1')]]);

  // You deleted the "Smart Mail" calendar in Google Calendar: a new one is made and everything added again.
  const gone = fakeCalendar();
  let s3 = (await G.sync(G.fresh(), want, gone.request, NOW)).state;
  delete gone.cals[s3.calId];
  const r3 = await G.sync(s3, want.concat([{ key: 'm:new', h: 'n', end: NOW + 864e5, body: { id: G.eventId('m:new'), summary: 'New' } }]), gone.request, NOW);
  check('a deleted calendar is made again', [Object.keys(gone.cals).length, r3.state.calId !== s3.calId, r3.added], [1, true, 6]);

  // Errors stop the sync and say why; the key ran out is passed up so the app can ask you to sign in.
  await checkAsync('no permission (403) gives a clear message', async () => {
    const r4 = await G.sync(G.fresh(), want, async () => ({ status: 403, data: { error: { message: 'Google Calendar API has not been used in project 1 before or it is disabled.' } } }), NOW);
    return [r4.error, r4.added];
  }, ['Google Calendar refused: Google Calendar API has not been used in project 1 before or it is disabled.', 0]);
  await checkAsync('the key ran out: the error is thrown on', async () => {
    const e = new Error('expired'); e.expired = true;
    await G.sync(G.fresh(), want, async () => { throw e; }, NOW);
    return 'did not throw';
  }, 'threw: expired');
  await checkAsync('at most 40 changes in one go; the rest next time', async () => {
    const many = []; for (let i = 0; i < 55; i++) many.push({ key: 'k' + i, h: 'h', end: NOW + 864e5, body: { id: G.eventId('k' + i), summary: 'x' } });
    const c = fakeCalendar();
    const a = await G.sync(G.fresh(), many, c.request, NOW);
    const b = await G.sync(a.state, many, c.request, NOW);
    return [a.added, a.more, b.added, b.more];
  }, [40, true, 15, false]);

  // Turning it off and removing the calendar deletes only the app's own calendar.
  const rm = await G.removeCalendar(state, cal.request);
  check('remove deletes the Smart Mail calendar and forgets it', [rm.calId, Object.keys(rm.synced).length, Object.keys(cal.cals).length], ['', 0, 0]);
  check('remove asks for the app’s own calendar only', cal.calls.slice(-1)[0], 'DELETE calendars/' + encodeURIComponent(state.calId));

  // The permission: only "see and change calendars this app makes", never your other calendars.
  check('the permission is only for calendars this app makes', G.SCOPE, 'https://www.googleapis.com/auth/calendar.app.created');
  check('a key with the permission is spotted', G.hasScope('https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/calendar.app.created'), true);
  check('a key without it is spotted', G.hasScope('https://www.googleapis.com/auth/gmail.modify'), false);

  console.log(passed === total ? `${passed}/${total} calendar sync tests passed` : `${total - passed} calendar sync tests FAILED, ${passed} passed`);
  process.exit(passed === total ? 0 : 1);
})();
