// Smart Mail - the morning summary: what is due today, tomorrow and later this week, once a day after 7 AM.
// Opt-in (Settings > Notifications). It is made on this device from the dates Smart Mail already shows, and it
// shows only while Smart Mail is open (no server wakes the phone). No browser needed: tests/digest.test.js.
(function (root) {
  'use strict';
  var DAY = 864e5;
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  // Show it now? Once a day, from `hour` (7) until the end of the day. last: the day key it was last shown.
  function due(last, now, hour) {
    var h = hour == null ? 7 : hour;
    return new Date(now).getHours() >= h && last !== dayKey(now);
  }
  // items: [{ title, at }] (dated items still ahead). Returns { today, tomorrow, week, text } or null when nothing is due.
  function build(items, now) {
    var t0 = dayStart(now), out = { today: [], tomorrow: [], week: [] };
    items.forEach(function (it) {
      var at = new Date(it.at).getTime();
      if (isNaN(at) || at < now - 3600e3) return;
      var d = Math.round((dayStart(at) - t0) / DAY);
      if (d === 0) out.today.push(it); else if (d === 1) out.tomorrow.push(it); else if (d < 7) out.week.push(it);
    });
    ['today', 'tomorrow', 'week'].forEach(function (k) { out[k].sort(function (a, b) { return new Date(a.at) - new Date(b.at); }); });
    if (!out.today.length && !out.tomorrow.length && !out.week.length) return null;
    var part = function (label, list) {
      if (!list.length) return '';
      return label + ': ' + list.slice(0, 3).map(function (x) { return x.title; }).join(', ') + (list.length > 3 ? ' and ' + (list.length - 3) + ' more' : '');
    };
    out.text = [part('Today', out.today), part('Tomorrow', out.tomorrow), part('This week', out.week)].filter(Boolean).join('. ') + '.';
    return out;
  }

  var API = { due: due, build: build, dayKey: dayKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMDigest = API;
})(this);
