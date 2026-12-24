// Smart Mail - reminders: which ones are due now, and the dates a calendar item happens on.
// No browser needed, so tests/remind.test.js runs it in Node. app.js checks on start, every 30 seconds
// and when you come back to the app. Reminders pop up only while Smart Mail is open on this device:
// no server wakes the phone for them.
(function (root) {
  'use strict';
  var HOUR = 3600e3, DAY = 864e5;

  var REPEATS = { daily: 1, weekly: 1, monthly: 1 };
  function repeats(c) { return !!(c && REPEATS[c.repeat] === 1 && Object.prototype.hasOwnProperty.call(REPEATS, c.repeat)); }

  // The times (ms) a calendar item happens on from `from` up to (not including) `to`: its start and its repeats.
  // It starts counting near `from`, so an item from long ago still shows today.
  function times(c, from, to) {
    var out = [], t = new Date(c && c.start).getTime();
    if (isNaN(t)) return out;
    if (!repeats(c)) { if (t >= from && t < to) out.push(t); return out; }
    var k = 0;
    if (from > t) {
      var s = new Date(t), f = new Date(from);
      k = c.repeat === 'monthly' ? (f.getFullYear() - s.getFullYear()) * 12 + f.getMonth() - s.getMonth() - 1
        : Math.floor((from - t) / ((c.repeat === 'weekly' ? 7 : 1) * DAY)) - 1; // a step early: summer time can shift an hour
      k = Math.max(0, k);
    }
    for (var n = 0; n < 5000; n++, k++) {
      var at = nth(t, c.repeat, k);
      if (at >= to) break;
      if (at >= from) out.push(at);
    }
    return out;
  }
  // The k-th date of a repeating item, at the same time of day. A monthly one on the 29th-31st falls on the
  // last day of a shorter month (31 Jan, 28 Feb, 31 Mar, 30 Apr), instead of running into the next month.
  function nth(t, repeat, k) {
    var d = new Date(t);
    if (repeat === 'monthly') {
      var dayOfMonth = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + k);
      d.setDate(Math.min(dayOfMonth, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    } else d.setDate(d.getDate() + k * (repeat === 'weekly' ? 7 : 1));
    return d.getTime();
  }

  // Done, per date. A one-time item has one mark (done). A repeating one has a mark for each date that is
  // done (doneOn: { ISO date: when }); the older single mark still counts for its first date.
  function doneAt(c, at) {
    if (!c) return false;
    if (!repeats(c)) return !!c.done;
    return !!(c.doneOn && c.doneOn[new Date(at).toISOString()]) || (!!c.done && at === new Date(c.start).getTime());
  }
  function setDoneAt(c, at, on, now) {
    if (!repeats(c)) { c.done = !!on; if (on) c.doneAt = now; return; }
    var key = new Date(at).toISOString(), map = c.doneOn = c.doneOn || {};
    if (on) map[key] = now;
    else { delete map[key]; if (at === new Date(c.start).getTime()) c.done = false; }
    // Marks for dates more than 400 days back are let go, so a daily item stays small.
    var old = (now || Date.now()) - 400 * DAY;
    Object.keys(map).forEach(function (k) { if (new Date(k).getTime() < old) delete map[k]; });
  }

  // What to remind you of at `now` (ms).
  //   remindMap: { id: { at, title, fired } } from "Remind me" on a mail or calendar item.
  //   cal: your calendar items ({ id, title, type, start, repeat, remind: minutes before, done }).
  // Each fires once; an item that repeats fires for every date. A "Remind me" fires late rather than never
  // (late: true); a calendar reminder more than 6 hours old is skipped (the app was closed then).
  // Marks what fired (fired / notifiedFor), so the caller saves both, and returns
  // [{ kind: 'remind' | 'cal', id, title, at (ISO: the reminder time, or the date the item happens), late, type }].
  function due(remindMap, cal, now) {
    var out = [];
    Object.keys(remindMap || {}).forEach(function (id) {
      var r = remindMap[id], at = new Date(r && r.at).getTime();
      if (!r || r.fired || isNaN(at) || at > now) return;
      r.fired = true;
      out.push({ kind: 'remind', id: id, title: r.title || '', at: new Date(at).toISOString(), late: now - at > 10 * 60e3 });
    });
    (cal || []).forEach(function (c) {
      if (!c || c.remind == null || c.remind === '' || isNaN(Number(c.remind))) return;
      var lead = Number(c.remind) * 60e3;
      var hits = times(c, now + lead - 6 * HOUR, now + lead + 1);
      if (!hits.length) return;
      var occ = hits[hits.length - 1], key = new Date(occ).toISOString();
      // Done counts for that date (as on the calendar); the old one-time "notified" mark for the first date only.
      if (doneAt(c, occ) || (occ === new Date(c.start).getTime() && c.notified === true)) return;
      if (c.notifiedFor === key) return;
      c.notifiedFor = key;
      out.push({ kind: 'cal', id: c.id, title: c.title || '', at: key, late: false, type: c.type });
    });
    return out;
  }

  // "Reminder: " + text, unless the text already starts with that word and a ':' or '-' (review 4: no "Reminder: Reminder:").
  function label(word, text) {
    text = String(text || '');
    var w = String(word || '').replace(/[^\w ]/g, ''); // labels are plain words (Reminder, Task, To do)
    return new RegExp('^\\s*' + w + '\\s*[:\\-\u2013]', 'i').test(text) ? text : word + ': ' + text;
  }

  var API = { times: times, due: due, repeats: repeats, doneAt: doneAt, setDoneAt: setDoneAt, label: label };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMRemind = API;
})(this);
