// Smart Mail - what the app tells the admin about itself: crash reports, daily counts and a short survey.
// Never any mail: no subjects, senders, text or addresses. Reports are not tied to a person either:
// the sheet has no email column, even though the server knows who is signed in.

var REPORT_KEEP = 1000;   // newest crash reports kept
var REPORT_LIMIT = 300;   // reports in 10 minutes, for everyone together (a broken release must not fill the sheet)

function errorsSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Errors');
  if (!sh) { sh = ss.insertSheet('Errors'); sh.appendRow(['at', 'version', 'kind', 'name', 'message', 'where', 'screen', 'browser']); sh.setFrozenRows(1); }
  return sh;
}

// Only the fields the app's report.js sends, each checked again here (never trust the browser).
function cleanReport_(p) {
  function pick(v, re, max) { v = String(v == null ? '' : v).slice(0, max); return re.test(v) ? v : ''; }
  var msg = String(p.msg || '').slice(0, 160)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[address]')
    .replace(/\bhttps?:[^\s'")\]]*/gi, '[link]')
    .replace(/\d{4,}/g, '[n]');
  return {
    v: pick(p.v, /^v\d{1,4}$/, 6),
    kind: p.kind === 'promise' ? 'promise' : 'error',
    name: pick(p.name, /^[A-Za-z]{1,30}$/, 30) || 'Error',
    msg: msg,
    at: pick(p.at, /^[a-z0-9_-]+\.js:\d+:\d+$/i, 60),
    screen: pick(p.screen, /^[a-z0-9]{1,12}$/, 12),
    browser: pick(p.browser, /^[A-Za-z]+( \d+)?( mobile)?$/, 30)
  };
}

function saveReport_(p) {
  if (limitHit_('REPORT', REPORT_LIMIT)) return { ok: false, error: 'Busy, try again later' };
  var r = cleanReport_(p || {});
  try {
    var sh = errorsSheet_();
    sh.insertRowAfter(1);
    sh.getRange(2, 1, 1, 8).setValues([[new Date(), r.v, r.kind, r.name, safeCell_(r.msg), r.at, r.screen, r.browser]]);
    if (sh.getLastRow() > REPORT_KEEP + 1) sh.deleteRows(REPORT_KEEP + 2, sh.getLastRow() - REPORT_KEEP - 1);
  } catch (e) { return { ok: false, error: 'Not saved' }; }
  return { ok: true };
}

// For the Admin page: the newest reports, and how often each problem happened.
function readReports_(limit) {
  var sh = errorsSheet_();
  var n = Math.min(limit || 200, sh.getLastRow() - 1);
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 8).getValues().map(function (r) {
    return { at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), v: String(r[1]), kind: String(r[2]), name: String(r[3]), msg: String(r[4]), where: String(r[5]), screen: String(r[6]), browser: String(r[7]) };
  });
}

// ---------- Daily counts (Phase 6: is Smart Mail helping?) ----------
// Once a day the app sends three numbers: deadlines it found in new mail, corrections you made (moving
// an email, fixing a date) and reminders it showed. Never which ones. The person is kept only as a
// scrambled ID (a SHA-256 of their email and a secret salt), so the sheet cannot be read back to a name.
var USAGE_KEEP_DAYS = 120;

function usageSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Usage');
  if (!sh) { sh = ss.insertSheet('Usage'); sh.appendRow(['day', 'user', 'deadlines found', 'corrections', 'reminders', 'first day']); sh.setFrozenRows(1); }
  return sh;
}
function userHash_(email) {
  var props = PropertiesService.getScriptProperties(), salt = props.getProperty('STATS_SALT');
  if (!salt) { salt = Utilities.getUuid(); props.setProperty('STATS_SALT', salt); }
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + String(email || '').toLowerCase());
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 16);
}
function dayText_(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
// A Sheet turns "2026-12-26" into a date by itself, so read days back the same way either way.
function dayOf_(v) { return v instanceof Date ? dayText_(v) : String(v || ''); }
function addDays_(day, n) { var d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// The three counts, checked: whole numbers from 0 to 500. A day from the app is used only if it is near today.
function cleanCounts_(p, today) {
  function n(v) { v = Math.floor(Number(v)); return isFinite(v) && v >= 0 ? Math.min(v, 500) : 0; }
  var day = /^\d{4}-\d\d-\d\d$/.test(String(p.day || '')) && Math.abs(new Date(p.day) - new Date(today)) <= 2 * 864e5 ? String(p.day) : today;
  var first = /^\d{4}-\d\d-\d\d$/.test(String(p.first || '')) && String(p.first) <= day ? String(p.first) : day;
  return { day: day, found: n(p.found), fixed: n(p.fixed), reminded: n(p.reminded), first: first };
}
function saveStats_(p, email) {
  if (!email) return { ok: false, error: 'Not signed in' };
  var user = userHash_(email);
  if (limitHit_('STATS_' + user, 20)) return { ok: false, error: 'Busy, try again later' };
  var today = dayText_(new Date()), c = cleanCounts_(p || {}, today);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = usageSheet_(), last = sh.getLastRow();
    var rows = last > 1 ? sh.getRange(2, 1, last - 1, 6).getValues() : [];
    for (var i = 0; i < rows.length; i++) {
      if (dayOf_(rows[i][0]) === c.day && String(rows[i][1]) === user) {
        sh.getRange(i + 2, 3, 1, 3).setValues([[Number(rows[i][2]) + c.found, Number(rows[i][3]) + c.fixed, Number(rows[i][4]) + c.reminded]]);
        return { ok: true };
      }
    }
    sh.appendRow([c.day, user, c.found, c.fixed, c.reminded, c.first]);
    var old = addDays_(today, -USAGE_KEEP_DAYS), drop = 0;
    while (drop < rows.length && dayOf_(rows[drop][0]) < old) drop++;
    if (drop) sh.deleteRows(2, drop);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// ---------- The one-week survey ----------
function surveySheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Survey');
  if (!sh) { sh = ss.insertSheet('Survey'); sh.appendRow(['at', 'saved you from missing something?', 'what went wrong']); sh.setFrozenRows(1); }
  return sh;
}
function cleanSurvey_(p) {
  var saved = { yes: 'yes', no: 'no', notyet: 'not sure yet' }[p.saved] || '';
  var wrong = String(p.wrong || '').slice(0, 500)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[address]')
    .replace(/\b\d{6,}\b/g, '[number]')
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim();
  return { saved: saved, wrong: wrong };
}
function saveSurvey_(p, email) {
  if (!email) return { ok: false, error: 'Not signed in' };
  if (limitHit_('SURVEY_' + userHash_(email), 3)) return { ok: false, error: 'Busy, try again later' };
  var s = cleanSurvey_(p || {});
  if (!s.saved && !s.wrong) return { ok: false, error: 'Nothing to send' };
  var sh = surveySheet_();
  sh.insertRowAfter(1);
  sh.getRange(2, 1, 1, 3).setValues([[new Date(), s.saved, safeCell_(s.wrong)]]);
  if (sh.getLastRow() > 1001) sh.deleteRows(1002, sh.getLastRow() - 1001);
  return { ok: true };
}

// ---------- What the Admin page shows ----------
// rows: [day, user, found, fixed, reminded, first]. survey: [{ saved, wrong }]. Pure, so the tests can run it.
function metricsFrom_(rows, survey, today, reports) {
  var weekStart = addDays_(today, -6), active = {}, firstOf = {}, lastOf = {}, sum = { found: 0, fixed: 0, reminded: 0 };
  rows.forEach(function (r) {
    var day = String(r[0]), u = String(r[1]), first = String(r[5] || day);
    if (!firstOf[u] || first < firstOf[u]) firstOf[u] = first;
    if (!lastOf[u] || day > lastOf[u]) lastOf[u] = day;
    if (day >= weekStart && day <= today) { active[u] = 1; sum.found += Number(r[2]) || 0; sum.fixed += Number(r[3]) || 0; sum.reminded += Number(r[4]) || 0; }
  });
  // Came back: of the people who started at least 7 days ago, how many used it again 7 or more days after starting.
  var old = Object.keys(firstOf).filter(function (u) { return firstOf[u] <= addDays_(today, -7); });
  var back = old.filter(function (u) { return lastOf[u] >= addDays_(firstOf[u], 7); });
  var weeks = [0, 1, 2, 3].map(function (w) {
    var to = addDays_(today, -7 * w), from = addDays_(to, -6), seen = {};
    rows.forEach(function (r) { var d = String(r[0]); if (d >= from && d <= to) seen[String(r[1])] = 1; });
    return { from: from, to: to, users: Object.keys(seen).length };
  }).reverse();
  var answers = { yes: 0, no: 0, notyet: 0 };
  survey.forEach(function (s) { if (s.saved === 'yes') answers.yes++; else if (s.saved === 'no') answers.no++; else if (s.saved === 'not sure yet') answers.notyet++; });
  var recent = (reports || []).filter(function (r) { return String(r.at).slice(0, 10) >= weekStart; });
  return {
    weeklyActive: Object.keys(active).length, weeks: weeks,
    returned: back.length, startedWeekAgo: old.length,
    deadlinesFound: sum.found, corrections: sum.fixed, reminders: sum.reminded,
    survey: { answers: answers, wrong: survey.filter(function (s) { return s.wrong; }).slice(0, 20).map(function (s) { return { at: s.at, text: s.wrong }; }) },
    crashes: recent.length
  };
}
function metrics_() {
  var sh = usageSheet_(), last = sh.getLastRow();
  var rows = last > 1 ? sh.getRange(2, 1, last - 1, 6).getValues().map(function (r) { return [dayOf_(r[0]), r[1], r[2], r[3], r[4], dayOf_(r[5])]; }) : [];
  var sv = surveySheet_(), n = Math.min(200, sv.getLastRow() - 1);
  var survey = n > 0 ? sv.getRange(2, 1, n, 3).getValues().map(function (r) { return { at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), saved: String(r[1]), wrong: String(r[2]) }; }) : [];
  return Object.assign({ ok: true, today: dayText_(new Date()) }, metricsFrom_(rows, survey, dayText_(new Date()), readReports_(500)));
}

if (typeof module !== 'undefined') module.exports = { cleanReport_: cleanReport_, cleanCounts_: cleanCounts_, cleanSurvey_: cleanSurvey_, metricsFrom_: metricsFrom_, addDays_: addDays_ };
