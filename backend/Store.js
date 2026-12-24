// Smart Mail - storage in a Google Sheet called "Smart Mail - Data" (in your Drive).
// Tabs: Mail (sorted emails), Log (every action and why), Corrections (your fixes).
// You can open the sheet to see or change anything by hand.

var MAIL_COLUMNS = ['id', 'threadId', 'date', 'fromName', 'from', 'subject', 'snippet',
  'section', 'reason', 'read', 'starred', 'pinned', 'deadline', 'deadlineLabel', 'card'];
var KEEP_MAIL = 600; // only the newest 600 emails are kept in the app

function dataSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('DATA_SHEET_ID');
  var ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Smart Mail - Data');
    props.setProperty('DATA_SHEET_ID', ss.getId());
    var mail = ss.getSheets()[0].setName('Mail');
    mail.appendRow(MAIL_COLUMNS);
    mail.setFrozenRows(1);
    ss.insertSheet('Log').appendRow(['time', 'what happened']);
    ss.insertSheet('Corrections').appendRow(['sender (email or @domain)', 'always put in section', 'added on']);
  }
  return ss;
}

function tab_(name) { return dataSheet_().getSheetByName(name); }

var headerChecked_ = false;
function readMail_() {
  var sheet = tab_('Mail');
  if (!headerChecked_) {
    // Older sheets have fewer columns: add any new column names.
    sheet.getRange(1, 1, 1, MAIL_COLUMNS.length).setValues([MAIL_COLUMNS]);
    headerChecked_ = true;
  }
  var values = sheet.getRange(1, 1, Math.max(1, sheet.getLastRow()), MAIL_COLUMNS.length).getValues();
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    MAIL_COLUMNS.forEach(function (c, j) { obj[c] = values[i][j]; });
    obj.date = obj.date instanceof Date ? obj.date.toISOString() : String(obj.date);
    obj.deadline = obj.deadline instanceof Date ? obj.deadline.toISOString() : (obj.deadline || '');
    obj.read = obj.read === true || obj.read === 'TRUE';
    obj.starred = obj.starred === true || obj.starred === 'TRUE';
    obj.pinned = obj.pinned === true || obj.pinned === 'TRUE';
    obj._row = i + 1;
    rows.push(obj);
  }
  return rows;
}

function toRow_(m) {
  return MAIL_COLUMNS.map(function (c) {
    var v = m[c] === undefined ? '' : m[c];
    // Dates are always saved as real dates (never text), so the newest-first order stays right.
    if ((c === 'date' || c === 'deadline') && v && !(v instanceof Date)) { var d = new Date(v); if (!isNaN(d)) v = d; }
    return safeCell_(v);
  });
}

// Security: text from an email that starts with = + - @ would be run as a sheet formula
// (it could even send data to other websites). A leading ' makes Sheets keep it as plain text.
function safeCell_(v) {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function addMail_(list) {
  if (!list.length) return;
  var sheet = tab_('Mail');
  // New mail is the newest, so it goes on top (fast). The rest is already newest first.
  list = list.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  sheet.insertRowsBefore(2, list.length);
  sheet.getRange(2, 1, list.length, MAIL_COLUMNS.length).setValues(list.map(toRow_));
  var rows = sheet.getLastRow() - 1;
  if (rows > KEEP_MAIL) sheet.deleteRows(KEEP_MAIL + 2, rows - KEEP_MAIL);
}

// Keeps the newest mail first (sorted by real time, not by how the cell looks) and trims old ones.
function resortMail_() {
  var sheet = tab_('Mail');
  var rows = readMail_().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  if (rows.length) sheet.getRange(2, 1, rows.length, MAIL_COLUMNS.length).setValues(rows.map(toRow_));
  if (rows.length > KEEP_MAIL) sheet.deleteRows(KEEP_MAIL + 2, rows.length - KEEP_MAIL);
}

function updateMail_(m) {
  tab_('Mail').getRange(m._row, 1, 1, MAIL_COLUMNS.length).setValues([toRow_(m)]);
}

function log_(text) {
  tab_('Log').insertRowAfter(1);
  tab_('Log').getRange(2, 1, 1, 2).setValues([[new Date(), safeCell_(String(text))]]);
}

function readLog_(limit) {
  var sheet = tab_('Log');
  var n = Math.min(limit, sheet.getLastRow() - 1);
  if (n <= 0) return [];
  return sheet.getRange(2, 1, n, 2).getValues().map(function (r) {
    return { at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), text: r[1] };
  });
}

function readCorrections_() {
  var values = tab_('Corrections').getDataRange().getValues();
  var map = Object.create(null);
  for (var i = 1; i < values.length; i++) {
    var section = String(values[i][1]).trim();
    // Only real section names count (protects against bad rows).
    if (values[i][0] && Object.prototype.hasOwnProperty.call(SECTION_KEYS, section)) map[String(values[i][0]).toLowerCase().trim()] = section;
  }
  return map;
}

function saveCorrection_(sender, sectionName) {
  var sheet = tab_('Corrections');
  var values = sheet.getDataRange().getValues();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]).toLowerCase() === sender) {
      sheet.getRange(i + 1, 2, 1, 2).setValues([[safeCell_(sectionName), new Date()]]);
      return;
    }
  }
  sheet.appendRow([safeCell_(sender), safeCell_(sectionName), new Date()]);
}

// Removes the rule for a sender (Undo of a move that made it).
function deleteCorrection_(sender) {
  var sheet = tab_('Corrections');
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][0]).toLowerCase().trim() === String(sender).toLowerCase().trim()) sheet.deleteRow(i + 1);
  }
}

if (typeof module !== 'undefined') module.exports = { safeCell_: safeCell_ };
