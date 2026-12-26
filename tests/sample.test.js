// The sample mail: a weekday or month named in it is the real one, on any day the demo or test mode is opened.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'data', 'sample.js'), 'utf8');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
let n = 0;
for (let i = 0; i < 60; i++) {
  const now = new Date(2026, 11, 20 + i * 5 + (i % 7), (i * 5) % 24, 30).getTime();
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const box = { window: {}, Date: D }; vm.runInNewContext(src, box);
  box.window.SAMPLE_MAIL.forEach((m) => {
    if (!m.deadline) return;
    const d = new Date(m.deadline), text = [m.subject, m.snippet].join(' ');
    assert.ok(d.getTime() > now, m.id + ' is still ahead');
    DAYS.forEach((day) => { if (new RegExp('\\b' + day + '\\b').test(text)) { n++; assert.strictEqual(day, DAYS[d.getDay()], m.id + ' "' + m.subject + '" opened on ' + new Date(now).toDateString()); } });
    const mon = new RegExp('\\b(' + MONTHS.join('|') + ') (20\\d\\d)\\b').exec(m.subject);
    if (mon) assert.strictEqual(mon[1] + ' ' + mon[2], MONTHS[d.getMonth()] + ' ' + d.getFullYear(), m.id);
  });
}
assert.ok(n >= 180, 'weekdays are really named: ' + n);
console.log('1/1 sample mail tests passed (' + n + ' weekdays checked on 60 days)');
