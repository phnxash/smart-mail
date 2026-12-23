// Smart Mail - announcements and the admin audit log.
// Admins write short messages that show at the top of Today for everyone (pinned first, optional expiry).
// Each person can dismiss a message on their own device. Every admin action is written to the audit log.
// Admin checks happen in Admin.js (adminPost_), on the server, for every request.

var ANN_COLUMNS = ['id', 'text', 'pinned', 'created', 'updated', 'expires', 'by'];
var ANN_STORED = 30;   // most messages kept
var ANN_SHOWN = 5;     // most messages shown to people at once
var ANN_MAX_DAYS = 366;

function annSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Announcements');
  if (!sh) {
    sh = ss.insertSheet('Announcements');
    sh.appendRow(ANN_COLUMNS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function asDate_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (!v) return null;
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function readAnn_() {
  var sh = annSheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, ANN_COLUMNS.length).getValues().map(function (r, i) {
    return { row: i + 2, id: String(r[0]), text: String(r[1]), pinned: r[2] === true || r[2] === 'TRUE' || r[2] === 'yes', created: asDate_(r[3]),
      updated: asDate_(r[4]), expires: asDate_(r[5]), by: String(r[6] || '') };
  }).filter(function (a) { return a.id && a.text; });
}

function cleanAnnText_(t) {
  return String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 300);
}

// '' = never expires. Otherwise a date in the future, at most a year away. Returns { ok, date } or { ok: false, error }.
function parseAnnExpiry_(v, now) {
  if (v === '' || v == null) return { ok: true, date: null };
  var d = asDate_(v);
  if (!d) return { ok: false, error: 'That expiry date is not valid.' };
  if (d.getTime() <= now) return { ok: false, error: 'The expiry must be in the future.' };
  if (d.getTime() > now + ANN_MAX_DAYS * 864e5) return { ok: false, error: 'The expiry can be at most a year away.' };
  return { ok: true, date: d };
}

function isActiveAnn_(a, now) { return !a.expires || a.expires.getTime() > now; }

// Pinned first, then newest first.
function orderAnn_(list) {
  return list.slice().sort(function (x, y) {
    if (x.pinned !== y.pinned) return x.pinned ? -1 : 1;
    return (y.created ? y.created.getTime() : 0) - (x.created ? x.created.getTime() : 0);
  });
}

function annPublic_(a) {
  return { id: a.id, text: a.text, pinned: !!a.pinned, at: a.created ? a.created.toISOString() : '', expires: a.expires ? a.expires.toISOString() : '' };
}

// What everyone sees (Today). Never includes who wrote it.
function activeAnnouncements_() {
  var now = Date.now();
  return orderAnn_(readAnn_().filter(function (a) { return isActiveAnn_(a, now); })).slice(0, ANN_SHOWN).map(annPublic_);
}

// For older apps that show one message.
function announcement_() {
  var l = activeAnnouncements_();
  return l.length ? { text: l[0].text, at: l[0].at, id: l[0].id } : null;
}

// Both forms in one sheet read: { announcement (for older apps), announcements }.
function annFields_() {
  var l = activeAnnouncements_();
  return { announcement: l.length ? { text: l[0].text, at: l[0].at, id: l[0].id } : null, announcements: l };
}

// Admin view: everything, with who wrote it and whether it has expired.
function annAdminList_() {
  var now = Date.now();
  return orderAnn_(readAnn_()).map(function (a) {
    var p = annPublic_(a);
    p.by = a.by; p.expired = !isActiveAnn_(a, now); p.updated = a.updated ? a.updated.toISOString() : '';
    return p;
  });
}

// body: { id (to edit), text, pinned, expires }. by: the admin's email.
function annSave_(body, by) {
  var text = cleanAnnText_(body.text);
  if (!text) return { ok: false, error: 'Write a message first.' };
  var now = Date.now();
  var ex = parseAnnExpiry_(body.expires, now);
  if (!ex.ok) return ex;
  var pinned = body.pinned === true || body.pinned === 'true' || body.pinned === 'yes';
  var all = readAnn_(), sh = annSheet_();
  var id = String(body.id || '');
  if (id) {
    var cur = all.filter(function (a) { return a.id === id; })[0];
    if (!cur) return { ok: false, error: 'That message no longer exists.' };
    sh.getRange(cur.row, 1, 1, ANN_COLUMNS.length).setValues([[cur.id, safeCell_(text), pinned ? 'yes' : '', cur.created || new Date(now), new Date(now), ex.date || '', cur.by]]);
    audit_(by, 'announcement edited', cur.id, text.slice(0, 80) + (pinned ? ' (pinned)' : '') + (ex.date ? ' (expires ' + ex.date.toISOString().slice(0, 10) + ')' : ''));
    return { ok: true, id: cur.id, announcements: annAdminList_() };
  }
  if (all.length >= ANN_STORED) {
    // Make room: drop the oldest expired message; otherwise ask the admin to delete one.
    var expired = all.filter(function (a) { return !isActiveAnn_(a, now); }).sort(function (x, y) { return (x.created || 0) - (y.created || 0); })[0];
    if (!expired) return { ok: false, error: 'There are ' + ANN_STORED + ' messages already. Delete one first.' };
    sh.deleteRow(expired.row);
  }
  var nid = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  sh.appendRow([nid, safeCell_(text), pinned ? 'yes' : '', new Date(now), new Date(now), ex.date || '', safeCell_(String(by || ''))]);
  audit_(by, 'announcement posted', nid, text.slice(0, 80) + (pinned ? ' (pinned)' : '') + (ex.date ? ' (expires ' + ex.date.toISOString().slice(0, 10) + ')' : ''));
  return { ok: true, id: nid, announcements: annAdminList_() };
}

function annDelete_(id, by) {
  id = String(id || '');
  var cur = readAnn_().filter(function (a) { return a.id === id; })[0];
  if (!cur) return { ok: false, error: 'That message no longer exists.' };
  annSheet_().deleteRow(cur.row);
  audit_(by, 'announcement deleted', cur.id, cur.text.slice(0, 80));
  return { ok: true, announcements: annAdminList_() };
}

// The old one-box announcement (older apps): a new message replaces the others, empty clears them.
function setAnnouncement_(text, by) {
  text = cleanAnnText_(text);
  var sh = annSheet_();
  readAnn_().map(function (a) { return a.row; }).sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  if (!text) { audit_(by, 'announcements cleared', '', ''); return { ok: true, announcement: null }; }
  var r = annSave_({ text: text }, by);
  return { ok: r.ok, error: r.error, announcement: r.ok ? announcement_() : null };
}

// ---------- Audit log (admin actions only; never any mail) ----------
var AUDIT_KEEP = 1000;

function auditSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Audit');
  if (!sh) { sh = ss.insertSheet('Audit'); sh.appendRow(['at', 'admin', 'action', 'target', 'detail']); sh.setFrozenRows(1); }
  return sh;
}

function audit_(by, action, target, detail) {
  try {
    var sh = auditSheet_();
    sh.insertRowAfter(1);
    sh.getRange(2, 1, 1, 5).setValues([[new Date(), safeCell_(String(by || 'main admin')), safeCell_(String(action)), safeCell_(String(target || '').slice(0, 120)), safeCell_(String(detail || '').slice(0, 200))]]);
    if (sh.getLastRow() > AUDIT_KEEP + 1) sh.deleteRows(AUDIT_KEEP + 2, sh.getLastRow() - AUDIT_KEEP - 1);
  } catch (e) { /* the log must never stop an admin action */ }
}

function readAudit_(limit) {
  var sh = auditSheet_();
  var n = Math.min(limit || 200, sh.getLastRow() - 1);
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 5).getValues().map(function (r) {
    return { at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), by: String(r[1]), action: String(r[2]), target: String(r[3]), detail: String(r[4]) };
  });
}

if (typeof module !== 'undefined') module.exports = { cleanAnnText_: cleanAnnText_, parseAnnExpiry_: parseAnnExpiry_, orderAnn_: orderAnn_ };
