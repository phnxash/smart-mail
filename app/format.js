// Smart Mail - small formatting helpers: safe HTML text, times and sizes.
// A real module: it uses nothing from the rest of the app, so the tests can call every function.
// Functions that depend on the clock take "now" (milliseconds) as an optional last argument.
(function (root) {
  'use strict';
  function nowOf(now) { return now == null ? Date.now() : +now; }

  // Text made safe to put inside HTML.
  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // The year is shown only when it is not this year: "15 Dec", but "15 Dec 2027" (a date without it can mislead).
  function withYear(iso, opts, now) {
    if (new Date(iso).getFullYear() !== new Date(nowOf(now)).getFullYear()) opts.year = 'numeric';
    return opts;
  }
  // "just now", "5m", "3h", "2d", or the date for older mail.
  function timeAgo(iso, now) {
    var diff = (nowOf(now) - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h';
    if (diff < 7 * 86400) return Math.floor(diff / 86400) + 'd';
    return new Date(iso).toLocaleDateString(undefined, withYear(iso, { day: 'numeric', month: 'short' }, now));
  }
  // The same as a phrase: "just now", "5m ago", or the date.
  function ago(iso, now) { var t = timeAgo(iso, now); return /^\d+[mhd]$/.test(t) ? t + ' ago' : t; }
  // How long until a deadline, and how urgent it looks.
  function timeLeft(iso, now) {
    var ms = new Date(iso).getTime() - nowOf(now);
    if (ms <= 0) return { text: 'Passed', cls: '' };
    var h = ms / 3600e3;
    if (h < 24) return { text: Math.max(1, Math.round(h)) + 'h left', cls: 'urgent' };
    var d = Math.round(h / 24);
    return { text: d + (d === 1 ? ' day left' : ' days left'), cls: d <= 3 ? 'soon' : '' };
  }
  function fullDate(iso, now) {
    return new Date(iso).toLocaleString(undefined, withYear(iso, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }, now));
  }
  // Midnight (local time) of the day the time is in.
  function dayStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function cleanDay(iso, now) { return new Date(iso).toLocaleDateString(undefined, withYear(iso, { weekday: 'short', day: 'numeric', month: 'short' }, now)); }
  function clockTime(iso) { return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true }); }
  function whenText(iso, now) { return cleanDay(iso, now) + ', ' + clockTime(iso); }
  // "today", "tomorrow", "in 3 days", "passed", "in under an hour".
  function inDays(iso, now) {
    var t = nowOf(now), d = Math.round((dayStart(iso) - dayStart(t)) / 864e5);
    if (d < 0) return 'passed';
    if (d === 0) { var h = (new Date(iso) - t) / 3600e3; return h <= 0 ? 'now' : h < 1 ? 'in under an hour' : 'today'; }
    return d === 1 ? 'tomorrow' : 'in ' + d + ' days';
  }
  function fileSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : (n || 0) + ' B'; }

  var API = { esc: esc, timeAgo: timeAgo, ago: ago, timeLeft: timeLeft, fullDate: fullDate, dayStart: dayStart, cleanDay: cleanDay, clockTime: clockTime, whenText: whenText, inDays: inDays, fileSize: fileSize };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMFormat = API;
})(this);
