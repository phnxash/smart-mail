// The "Add to calendar" file (app/ics.js). Run with:  node tests/ics.test.js
const assert = require('assert');
const I = require('../app/ics.js');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const base = { uid: 'abc123', title: 'Submit by: DM Assignment 3, graphs; part 2', start: '2026-12-14T18:29:00.000Z', kind: 'deadline', details: 'From: Dr. Meera\nhttps://example.com/#/mail/abc123', now: '2026-12-10T03:30:00.000Z' };

t('a valid calendar file with one event', () => {
  const s = I.make(base);
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(s.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
  assert.strictEqual((s.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.ok(s.includes('\r\nDTSTART:20261214T182900Z\r\n'));
  assert.ok(s.includes('\r\nDTEND:20261214T185900Z\r\n'), 'a deadline lasts 30 minutes');
  assert.ok(s.includes('\r\nUID:abc123@smart-mail\r\n'));
});
t('commas, semicolons and line breaks are escaped', () => {
  const s = I.make(base).replace(/\r\n /g, '');
  assert.ok(s.includes('SUMMARY:Submit by: DM Assignment 3\\, graphs\\; part 2'));
  assert.ok(s.includes('DESCRIPTION:From: Dr. Meera\\nhttps://example.com/#/mail/abc123'));
});
t('reminders: a deadline a day and an hour before, an event an hour before', () => {
  assert.deepStrictEqual(I.make(base).match(/TRIGGER:[^\r]+/g), ['TRIGGER:-P1D', 'TRIGGER:-PT1H']);
  assert.deepStrictEqual(I.make(Object.assign({}, base, { kind: 'event' })).match(/TRIGGER:[^\r]+/g), ['TRIGGER:-PT1H']);
});
t('no line is longer than 75 characters', () => {
  const s = I.make(Object.assign({}, base, { title: 'x'.repeat(300) }));
  assert.ok(s.split('\r\n').every((l) => l.length <= 75));
});
t('a safe file name', () => {
  assert.strictEqual(I.fileName('DM Assignment 3 (Graphs) - due 30 Nov!'), 'smart-mail-dm-assignment-3-graphs-due-30-nov.ics');
  assert.strictEqual(I.fileName('../../etc'), 'smart-mail-etc.ics');
});
console.log(passed + '/' + total + ' calendar file checks passed');
if (passed !== total) process.exit(1);
