// Smart Mail - an "Add to calendar" file (.ics) for one date. Works with Google Calendar, Apple Calendar and
// Outlook, needs no Google permission and sends nothing anywhere: the file is made on this device.
// No browser needed, so tests/ics.test.js runs it in Node.
//
// make({ uid, title, start, end, allDay, kind, details, now }) -> the file's text
//   start/end: ISO times. kind 'deadline' gets reminders a day and an hour before; anything else an hour before.
(function (root) {
  'use strict';
  function stamp(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function day(iso) { var d = new Date(iso); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  // Text values: backslash, semicolon, comma and line breaks are written as \\, \;, \, and \n.
  function text(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // Lines longer than 75 characters continue on the next line after a space.
  function fold(line) {
    var out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); }
    out.push(line);
    return out.join('\r\n');
  }
  function alarm(before) { return ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:-' + before, 'END:VALARM']; }

  function make(o) {
    var start = o.start, end = o.end || new Date(new Date(start).getTime() + (o.kind === 'deadline' ? 30 : 60) * 60000).toISOString();
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smart Mail//Student mail sorter//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + String(o.uid || stamp(start)).replace(/[^A-Za-z0-9@._-]/g, '') + '@smart-mail', 'DTSTAMP:' + stamp(o.now || new Date().toISOString())];
    if (o.allDay) lines.push('DTSTART;VALUE=DATE:' + day(start), 'DTEND;VALUE=DATE:' + day(new Date(new Date(start).getTime() + 864e5).toISOString()));
    else lines.push('DTSTART:' + stamp(start), 'DTEND:' + stamp(end));
    lines.push('SUMMARY:' + text(o.title));
    if (o.details) lines.push('DESCRIPTION:' + text(o.details));
    lines = lines.concat(o.kind === 'deadline' ? alarm('P1D').concat(alarm('PT1H')) : alarm('PT1H'));
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  // A safe file name: "smart-mail-dm-assignment-3.ics".
  function fileName(title) { return 'smart-mail-' + (String(title || 'date').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'date') + '.ics'; }

  var API = { make: make, fileName: fileName };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMIcs = API;
})(this);
