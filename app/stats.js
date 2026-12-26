// Smart Mail - is it helping? Three counts, kept on this device and sent once a day:
//   found:    deadlines found in mail that arrived since the last count
//   fixed:    corrections you made (moving an email to another category, changing a date)
//   reminded: reminders the app showed you
// Only the three numbers, the day and the day you started leave this device: never which email,
// which deadline or what it said. You can turn it off in Settings (Privacy). Test and demo mode never send.
// It also decides when to show the two-question survey (once, after a week).
(function (root) {
  'use strict';
  var KEY = 'sm-stats', SEEN_MAX = 600, SURVEY_AFTER_DAYS = 7, LATER_DAYS = 3;

  function dayOf(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fresh(now) { return { first: dayOf(now), sent: '', found: 0, fixed: 0, reminded: 0, seen: [] }; }
  function clean(s, now) {
    var x = s && typeof s === 'object' ? s : {}, f = fresh(now);
    return { first: /^\d{4}-\d\d-\d\d$/.test(x.first) ? x.first : f.first, sent: /^\d{4}-\d\d-\d\d$/.test(x.sent) ? x.sent : '',
      found: +x.found > 0 ? Math.floor(x.found) : 0, fixed: +x.fixed > 0 ? Math.floor(x.fixed) : 0, reminded: +x.reminded > 0 ? Math.floor(x.reminded) : 0,
      seen: Array.isArray(x.seen) ? x.seen.slice(-SEEN_MAX) : [] };
  }
  // Deadlines in mail not counted before. Only ids are remembered (on this device), so nothing is counted twice.
  function countNew(s, mails) {
    var have = {}, n = 0;
    s.seen.forEach(function (id) { have[id] = 1; });
    (mails || []).forEach(function (m) {
      if (!m || !m.id || !m.deadline || have[m.id]) return;
      have[m.id] = 1; s.seen.push(m.id); n++;
    });
    if (s.seen.length > SEEN_MAX) s.seen = s.seen.slice(-SEEN_MAX);
    s.found += n;
    return n;
  }
  // What to send today, or null if today's counts were already sent. Sending clears the counters.
  function due(s, now) {
    var today = dayOf(now);
    if (s.sent === today) return null;
    return { action: 'stats', day: today, first: s.first, found: s.found, fixed: s.fixed, reminded: s.reminded };
  }
  function markSent(s, now) { s.sent = dayOf(now); s.found = 0; s.fixed = 0; s.reminded = 0; }
  // Survey: shown once, 7 days after you started, unless you answered or said "Not now" in the last 3 days.
  function surveyDue(s, survey, now) {
    var sv = survey || {};
    if (sv.done) return false;
    if (sv.later && now - sv.later < LATER_DAYS * 864e5) return false;
    return now - new Date(s.first + 'T00:00:00').getTime() >= SURVEY_AFTER_DAYS * 864e5;
  }

  var API = { dayOf: dayOf, fresh: fresh, clean: clean, countNew: countNew, due: due, markSent: markSent, surveyDue: surveyDue };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------- In the browser ----------
  function load() { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null'), Date.now()); } catch (e) { return fresh(Date.now()); } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full: counts are optional */ } }
  function off() { try { return localStorage.getItem('sm-nostats') === '1'; } catch (e) { return true; } }
  API.bump = function (name, n) { if (name !== 'fixed' && name !== 'reminded') return; var s = load(); s[name] += n > 0 ? n : 1; save(s); };
  // The first time, the mail already there is only remembered, not counted: "found" means found in new mail.
  API.seeMail = function (mails) {
    var first = !localStorage.getItem(KEY), s = load();
    if (first) { countNew(s, mails); s.found = 0; save(s); return; }
    if (countNew(s, mails)) save(s);
  };
  // Sends today's counts once (after the app has settled). Test mode answers locally; demo mode sends nothing.
  API.flush = function () {
    var SM = root.SM, s = load(), body = due(s, Date.now());
    if (!body || off() || !SM || !SM.post || SM.mode() === 'demo') return Promise.resolve(false);
    return SM.post(body).then(function (r) {
      if (r && r.ok) { var s2 = load(); s2.sent = body.day; s2.found = Math.max(0, s2.found - body.found); s2.fixed = Math.max(0, s2.fixed - body.fixed); s2.reminded = Math.max(0, s2.reminded - body.reminded); save(s2); return true; }
      return false;
    }, function () { return false; });
  };
  API.state = load;
  API.surveyNow = function () { var sv = null; try { sv = JSON.parse(localStorage.getItem('sm-survey') || 'null'); } catch (e) { /* none */ } return surveyDue(load(), sv, Date.now()); };
  root.SMStats = API;
})(this);
