// Smart Mail - reminders: which ones are due now, and the dates a calendar item happens on.
// No browser needed, so tests/remind.test.js runs it in Node. app.js checks on start, every 30 seconds
// and when you come back to the app. Reminders pop up only while Smart Mail is open on this device:
// no server wakes the phone for them.
(function (root) {
  'use strict';
  var HOUR = 3600e3, DAY = 864e5;

  // The times (ms) a calendar item happens on from `from` up to (not including) `to`: its start and its repeats.
  function times(c, from, to) {
    var out = [], t = new Date(c && c.start).getTime(), step = { daily: DAY, weekly: 7 * DAY }[c && c.repeat];
    if (isNaN(t)) return out;
    for (var i = 0; i < 400; i++) {
      var at = c.repeat === 'monthly' ? addMonths(c.start, i) : t + (step || 0) * i;
      if (at >= to) break;
      if (at >= from) out.push(at);
      if (!c.repeat || c.repeat === 'none') break;
    }
    return out;
  }
  function addMonths(iso, n) { var d = new Date(iso); d.setMonth(d.getMonth() + n); return d.getTime(); }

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
      // "Done" and the old one-time "notified" mark belong to its first date only, as on the calendar.
      if (occ === new Date(c.start).getTime() && (c.done || c.notified === true)) return;
      if (c.notifiedFor === key) return;
      c.notifiedFor = key;
      out.push({ kind: 'cal', id: c.id, title: c.title || '', at: key, late: false, type: c.type });
    });
    return out;
  }

  var API = { times: times, due: due };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMRemind = API;
})(this);
