// Smart Mail - small look helpers (Part E): a steady avatar colour and initials for each sender, and how urgent a date
// is (Overdue, Today, Tomorrow, This week, Later). No browser needed, so tests/look.test.js runs it in Node.
(function (root) {
  'use strict';
  // Eight muted colours. White text on each meets WCAG AA (at least 4.5:1), checked in tests/look.test.js.
  var COLORS = ['#8A4B2E', '#2F5D8A', '#6B4E8F', '#2E6E5A', '#805500', '#7A3B5C', '#3F5F6E', '#56622A'];

  function hash(s) {
    var h = 0;
    s = String(s || '').toLowerCase();
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  // The same sender always gets the same colour (by email address, so a changed display name keeps it).
  function avatarColor(key) { return COLORS[hash(key) % COLORS.length]; }

  // "Rahul Kumar" -> "RK", "GitHub" -> "G", no name -> the first letter of the email.
  function initials(name, email) {
    var words = String(name || '').replace(/["'<>()[\]{}]/g, ' ').trim().split(/\s+/).filter(function (w) { return /[0-9A-Za-zÀ-￿]/.test(w); });
    if (!words.length) return (String(email || '').charAt(0) || '?').toUpperCase();
    var first = Array.from(words[0])[0], last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
    return (first + last).toUpperCase();
  }

  // By the local calendar day, so 11 PM today is still "Today" and 1 AM is "Tomorrow" when it is tomorrow.
  function urgency(at, now) {
    var t = new Date(at), n = new Date(now == null ? Date.now() : now);
    if (isNaN(t.getTime())) return 'later';
    var day = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
    var diff = Math.round((day(t) - day(n)) / 864e5); // round: a day with a clock change is 23 or 25 hours
    return diff < 0 ? 'past' : diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : diff <= 6 ? 'week' : 'later';
  }
  var LABEL = { past: 'Overdue', today: 'Today', tomorrow: 'Tomorrow', week: 'This week', later: 'Later' };

  // Mail Galaxy (E7). A planet grows with its mail: the radius follows the square root of the count, so the area
  // follows the count, and an empty section stays big enough to see and tap.
  var PLANET_MIN = 2.2, PLANET_MAX = 6.5;
  function planetRadius(n, most) {
    n = Math.max(0, Number(n) || 0);
    most = Math.max(n, Number(most) || 0);
    return most ? PLANET_MIN + (PLANET_MAX - PLANET_MIN) * Math.sqrt(n / most) : PLANET_MIN;
  }
  // Where a label centred on x goes so all of it stays on a screen `width` wide, `gap` from each edge.
  function labelX(x, labelWidth, width, gap) {
    var half = labelWidth / 2, lo = half + gap, hi = width - half - gap;
    return lo > hi ? width / 2 : Math.min(hi, Math.max(lo, x));
  }
  // How far to move a label up (negative) or down so it clears another box ({l,t,r,b}) by gap px; 0 when they do not touch.
  // The galaxy uses it so a planet label never sits on the "You" label (review 9).
  function clearOf(l, t, w, h, box, gap) {
    if (l >= box.r || l + w <= box.l || t >= box.b + gap || t + h <= box.t - gap) return 0;
    var up = box.t - gap - (t + h), down = box.b + gap - t;
    return -up <= down ? up : down;
  }

  // The first of some places ({l,t}) where a w x h label covers no circle ({x,y,r}) and no box ({l,t,r,b}): its number, or -1.
  function freeSpot(places, w, h, circles, boxes, gap) {
    for (var i = 0; i < places.length; i++) {
      var l = places[i].l, t = places[i].t, r = l + w, b = t + h;
      if (circles.every(function (c) { return Math.hypot(Math.max(l - c.x, 0, c.x - r), Math.max(t - c.y, 0, c.y - b)) >= c.r + gap; }) &&
        boxes.every(function (x) { return l >= x.r + gap || r <= x.l - gap || t >= x.b + gap || b <= x.t - gap; })) return i;
    }
    return -1;
  }

  var API = { COLORS: COLORS, avatarColor: avatarColor, initials: initials, urgency: urgency, LABEL: LABEL,
    planetRadius: planetRadius, PLANET_MIN: PLANET_MIN, PLANET_MAX: PLANET_MAX, labelX: labelX, clearOf: clearOf, freeSpot: freeSpot };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMLook = API;
})(this);
