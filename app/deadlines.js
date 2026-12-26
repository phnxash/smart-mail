// Smart Mail - one item per deadline. When a later email extends, postpones, prepones, reschedules, cancels or
// repeats a deadline, Today and the calendar show ONE item with the newest date ("Changed from 20 Dec"), not two.
// No browser needed, so tests/changes.test.js and eval/run.js run it in Node.
//
// merge(mails, opts) -> { hidden: { mailId: leadId }, changed: { leadId: { from, kind } }, cancelled: { mailId: byMailId } }
//   mails: the app's mail objects ({ id, date, from, subject, snippet, section, deadline, change }).
//   change comes from findChange (backend/Extract.js) when the mail was sorted. Older mail without it is read
//   from its subject and preview with opts.findChange.
//
// Two emails are about the same deadline when they come from the same place (the same address, or the same
// college or company domain; never two different Gmail users), their subjects share their rare words, and the
// later one announces a change, or repeats the very same day.
(function (root) {
  'use strict';
  var DAY = 864e5;
  var ACADEMIC = /(^|\.)(edu|ac)(\.[a-z]{2,3})?$/i;
  var PUBLIC = /(^|\.)(gmail|googlemail|yahoo|outlook|hotmail|live|icloud|proton|protonmail|rediffmail|aol)\.[a-z.]+$/i;
  // Words that say nothing about WHICH deadline it is.
  var NOISE = ('a an and are at be by for from has have in is it its of on or the this to with your you our all new now ' +
    're fwd fw dear hi hello students student please kindly note notice circular reg regarding sub update updated important urgent ' +
    'reminder remind last date deadline due day days left only final call chance today tomorrow tonight week next soon closes close ' +
    'closing open opens extended extension postponed postponement preponed rescheduled rescheduling cancelled cancellation change changed ' +
    'moved shifted till until upto up before after on registration registrations register apply applications application ' +
    'jan feb mar apr may jun jul aug sep sept oct nov dec january february march april june july august september october november december ' +
    'mon tue wed thu fri sat sun monday tuesday wednesday thursday friday saturday sunday am pm ist hrs noon midnight').split(' ');
  var NOISE_SET = {};
  NOISE.forEach(function (w) { NOISE_SET[w] = 1; });

  function words(s) {
    return String(s || '').toLowerCase().replace(/\b\d{1,4}[./-]\d{1,2}(?:[./-]\d{2,4})?\b/g, ' ') // dates like 20.12.2026
      .replace(/\b\d{1,2}(?:st|nd|rd|th)\b/g, ' ').split(/[^a-z0-9]+/)
      .filter(function (w) { return w && !NOISE_SET[w] && !(/^\d+$/.test(w) && (w.length > 2 || Number(w) > 12)); })
      .map(function (w) { return w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; }); // "books" = "book"
  }
  function address(m) { var a = String(m.from || '').toLowerCase(); var x = /[a-z0-9._%+-]+@[a-z0-9.-]+/.exec(a); return x ? x[0] : a; }
  function sameSource(a, b) {
    var x = address(a), y = address(b);
    if (x === y) return true;
    // At a college everyone shares one domain (the exam cell, the hostel, every teacher), so there only the same
    // address counts. A company's noreply@ and team@ are the same sender.
    var dx = x.split('@')[1] || '', dy = y.split('@')[1] || '';
    return !!dx && dx === dy && !PUBLIC.test(dx) && !ACADEMIC.test(dx);
  }
  function day(iso) { var t = new Date(iso).getTime(); return isNaN(t) ? '' : new Date(t + 330 * 60000).toISOString().slice(0, 10); } // India day

  function merge(mails, opts) {
    opts = opts || {};
    var list = (mails || []).filter(function (m) { return m && m.section !== 'junk' && m.section !== 'scam' && m.section !== 'otp'; })
      .slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    // Rare words count more: a word in many subjects ("exam", "fee") tells less than "codesprint".
    var df = {}, bag = {};
    list.forEach(function (m) {
      var ws = {}; words(m.subject).forEach(function (w) { ws[w] = 1; });
      bag[m.id] = ws;
      Object.keys(ws).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    });
    var n = list.length || 1;
    function weight(w) { return Math.log(1 + n / (df[w] || 1)); }
    function similar(a, b) {
      var A = bag[a.id], B = bag[b.id], shared = 0, wa = 0, wb = 0;
      Object.keys(A).forEach(function (w) { wa += weight(w); if (B[w]) shared += weight(w); });
      Object.keys(B).forEach(function (w) { wb += weight(w); });
      return wa && wb ? shared / Math.min(wa, wb) : 0;
    }
    function changeOf(m) {
      if (m.change !== undefined) return m.change;
      return opts.findChange ? opts.findChange({ subject: m.subject, body: m.snippet || '', date: m.date }) : null;
    }

    var groups = [], out = { hidden: {}, changed: {}, cancelled: {} };
    list.forEach(function (m) {
      var ch = changeOf(m), has = !!m.deadline && !isNaN(new Date(m.deadline));
      var best = null, bestSim = 0;
      groups.forEach(function (g) {
        if (g.cancelled || !sameSource(g.last, m)) return;
        if (new Date(m.date) - new Date(g.first.date) > 90 * DAY) return;
        var s = Math.max.apply(null, g.members.map(function (x) { return similar(x, m); }));
        // Without change words, only an exact repeat of the same day joins.
        var ok = ch ? s >= 0.34 : has && day(m.deadline) === day(g.current) && s >= 0.6;
        // A change that names its old date belongs only to the item on that date.
        if (ok && ch && ch.from && day(ch.from) !== day(g.current)) ok = false;
        // A reminder never moves a date: with another date it is about another step (the event, not the sign-up).
        if (ok && ch && ch.kind === 'repeat' && has && day(m.deadline) !== day(g.current)) ok = false;
        if (ok && s > bestSim) { best = g; bestSim = s; }
      });
      if (!best) {
        if (has && !(ch && ch.kind === 'cancelled')) groups.push({ first: m, last: m, members: [m], lead: m, current: m.deadline, history: [] });
        return;
      }
      best.members.push(m); best.last = m;
      if (ch && ch.kind === 'cancelled') { best.cancelled = m; return; }
      if (!has) return;
      if (day(m.deadline) !== day(best.current)) best.history.push({ at: best.current, kind: ch ? ch.kind : 'changed' });
      best.lead = m; best.current = m.deadline;
    });
    groups.forEach(function (g) {
      g.members.forEach(function (m) {
        if (g.cancelled) { if (m !== g.cancelled) { out.cancelled[m.id] = g.cancelled.id; out.hidden[m.id] = g.cancelled.id; } }
        else if (m !== g.lead && m.deadline) out.hidden[m.id] = g.lead.id;
      });
      if (!g.cancelled && g.history.length) {
        var h = g.history[g.history.length - 1];
        out.changed[g.lead.id] = { from: h.at, kind: h.kind };
      }
    });
    return out;
  }

  var API = { merge: merge, words: words };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMDeadlines = API;
})(this);
