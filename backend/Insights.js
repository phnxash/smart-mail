// Smart Mail - what the app tells the admin about itself: crash reports (and, in Phase 6, counts).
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

if (typeof module !== 'undefined') module.exports = { cleanReport_: cleanReport_ };
