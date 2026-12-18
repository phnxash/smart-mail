// Smart Mail - members and admin.
// Every friend runs their OWN copy of Smart Mail in their own Google account, so their
// mail never leaves their account. Each copy joins the admin's member list (name, email,
// last active) and checks in now and then. The admin can Block or Remove a member;
// a blocked copy stops sorting and its app shows "access turned off".

var ADMIN_SCRIPT_ID = '1Lg0yQuEb2UyO9iq2uZ7EZb5nBtWC37LXNbrtw6X4cqjxj5uRP0oKRw_w';
var ADMIN_URL = 'https://script.google.com/macros/s/AKfycbxjG-lirkXOu2w1M6i-frMHbc-Crvb1eRKs48-oMgTTbK9F3IhC87xgG9gFcnkFmf6Z/exec';
var APP_URL = 'https://smart-mail-app-n3nd.onrender.com/';
var MEMBER_COLUMNS = ['member', 'secretHash', 'name', 'email', 'joined', 'lastSeen', 'status'];
var MEMBER_LIMIT = 500;
var MEMBER_STATUSES = { active: 1, blocked: 1, removed: 1 };

function isAdmin_() {
  return ScriptApp.getScriptId() === ADMIN_SCRIPT_ID;
}

// ---------- Admin side (runs only in the admin's copy) ----------

// Speed limit for the two actions that work without a key (join, ping), so nobody
// can flood the sorter. Over the limit, requests are refused before any work is done.
function publicLimitHit_() {
  var cache = CacheService.getScriptCache();
  var slot = 'PUBLIC_' + Math.floor(Date.now() / 600000); // 10-minute window
  var n = Number(cache.get(slot) || 0) + 1;
  cache.put(slot, String(n), 900);
  return n > 600;
}

function membersSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('Members');
  if (!sh) {
    sh = ss.insertSheet('Members');
    sh.appendRow(MEMBER_COLUMNS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readMembers_() {
  var sh = membersSheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, MEMBER_COLUMNS.length).getValues().map(function (r, i) {
    var m = { row: i + 2 };
    MEMBER_COLUMNS.forEach(function (c, j) { m[c] = r[j]; });
    return m;
  });
}

function hashHex_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function cleanName_(s, max) {
  return String(s || '').replace(/[\u0000-\u001f<>"]/g, '').trim().slice(0, max);
}

function validMemberParams_(p) {
  return /^[a-f0-9]{32}$/.test(String(p.member || '')) && /^[a-f0-9]{64}$/.test(String(p.secret || ''));
}

// Public (no key): a new copy introduces itself.
function join_(p) {
  if (!validMemberParams_(p)) return { ok: false, error: 'Bad member' };
  var email = cleanName_(p.email, 100).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email)) return { ok: false, error: 'Bad email' };
  var name = cleanName_(p.name, 60) || email.split('@')[0];
  // Speed limit: at most 15 new members per hour, so nobody can flood the list.
  var cache = CacheService.getScriptCache();
  var recent = Number(cache.get('JOINS_THIS_HOUR') || 0);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var list = readMembers_();
    var hash = hashHex_(p.secret);
    var now = new Date();
    var same = list.filter(function (m) { return m.member === p.member; })[0];
    if (same) {
      if (!sameText_(String(same.secretHash), hash)) return { ok: false, error: 'Bad member' };
      membersSheet_().getRange(same.row, 3, 1, 4).setValues([[safeCell_(name), safeCell_(email), same.joined, now]]);
      return { ok: true, status: same.status };
    }
    if (list.length >= MEMBER_LIMIT) return { ok: false, error: 'Member list is full' };
    if (recent >= 15) return { ok: false, error: 'Too many new members right now. Try again in an hour.' };
    cache.put('JOINS_THIS_HOUR', String(recent + 1), 3600);
    // Someone the admin removed cannot come back with a fresh copy.
    var removed = list.some(function (m) { return m.email === email && m.status === 'removed'; });
    var status = removed ? 'removed' : 'active';
    membersSheet_().appendRow([p.member, hash, safeCell_(name), safeCell_(email), now, now, status]);
    log_('New member joined: ' + name + (removed ? ' (was removed before, still removed)' : '') + '.');
    return { ok: true, status: status };
  } finally {
    lock.releaseLock();
  }
}

// Public (no key): a copy checks whether it is still allowed.
function ping_(p) {
  if (!validMemberParams_(p)) return { ok: false, error: 'Bad member' };
  var m = readMembers_().filter(function (x) { return x.member === p.member; })[0];
  if (!m || !sameText_(String(m.secretHash), hashHex_(p.secret))) return { ok: true, status: 'unknown' };
  var last = m.lastSeen instanceof Date ? m.lastSeen.getTime() : 0;
  if (Date.now() - last > 3600 * 1000) membersSheet_().getRange(m.row, 6).setValue(new Date());
  return { ok: true, status: m.status };
}

// Admin only (needs the key).
function membersList_() {
  return {
    ok: true,
    members: readMembers_().map(function (m) {
      return { member: m.member, name: m.name, email: m.email, status: m.status,
        joined: m.joined instanceof Date ? m.joined.toISOString() : '',
        lastSeen: m.lastSeen instanceof Date ? m.lastSeen.toISOString() : '' };
    })
  };
}

function setMember_(member, status) {
  if (!/^[a-f0-9]{32}$/.test(String(member || ''))) throw new Error('Bad member');
  if (status !== 'forget' && !Object.prototype.hasOwnProperty.call(MEMBER_STATUSES, status)) throw new Error('Bad status');
  var m = readMembers_().filter(function (x) { return x.member === member; })[0];
  if (!m) throw new Error('Member not found');
  if (status === 'forget') {
    // Deleting the row also lets them join again later.
    membersSheet_().deleteRow(m.row);
    log_('Admin deleted ' + m.name + ' from the member list.');
    return { ok: true, member: member, status: 'forget' };
  }
  membersSheet_().getRange(m.row, 7).setValue(status);
  log_('Admin set ' + m.name + ' to ' + status + '.');
  return { ok: true, member: member, status: status };
}

// ---------- Member side (runs in each friend's copy) ----------

function memberIds_() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('MEMBER_ID')) {
    props.setProperty('MEMBER_ID', Utilities.getUuid().replace(/-/g, ''));
    props.setProperty('MEMBER_SECRET', hashHex_(Utilities.getUuid() + Utilities.getUuid()));
  }
  return { member: props.getProperty('MEMBER_ID'), secret: props.getProperty('MEMBER_SECRET') };
}

function adminCall_(action, extra) {
  var p = memberIds_();
  Object.keys(extra || {}).forEach(function (k) { p[k] = extra[k]; });
  var q = Object.keys(p).map(function (k) { return k + '=' + encodeURIComponent(p[k]); }).join('&');
  var res = UrlFetchApp.fetch(ADMIN_URL + '?action=' + action + '&' + q, { muteHttpExceptions: true, followRedirects: true });
  if (res.getResponseCode() !== 200) return null;
  try { return JSON.parse(res.getContentText()); } catch (e) { return null; }
}

function saveMemberStatus_(status) {
  if (!MEMBER_STATUSES[status]) return;
  var props = PropertiesService.getScriptProperties();
  props.setProperty('MEMBER_STATUS', status);
  props.setProperty('MEMBER_CHECKED', String(Date.now()));
}

function joinAdmin_() {
  if (isAdmin_()) return;
  var email = Session.getEffectiveUser().getEmail();
  var r = adminCall_('join', { email: email, name: email.split('@')[0].replace(/[._]+/g, ' ') });
  if (r && r.ok) saveMemberStatus_(r.status);
}

// Returns true when the admin has turned this copy off. Checks in every 6 hours
// (every 15 minutes while blocked). If the admin can't be reached, nothing changes.
function memberBlocked_() {
  if (isAdmin_()) return false;
  var props = PropertiesService.getScriptProperties();
  var status = props.getProperty('MEMBER_STATUS') || 'active';
  var last = Number(props.getProperty('MEMBER_CHECKED') || 0);
  var wait = status === 'active' ? 6 * 3600 * 1000 : 15 * 60 * 1000;
  if (Date.now() - last > wait) {
    try {
      var r = adminCall_('ping');
      if (r && r.ok && r.status === 'unknown') { joinAdmin_(); }
      else if (r && r.ok) saveMemberStatus_(r.status);
      else props.setProperty('MEMBER_CHECKED', String(Date.now()));
    } catch (e) { props.setProperty('MEMBER_CHECKED', String(Date.now())); }
    status = props.getProperty('MEMBER_STATUS') || 'active';
  }
  return status !== 'active';
}

function memberStatus_() {
  if (isAdmin_()) return 'admin';
  return PropertiesService.getScriptProperties().getProperty('MEMBER_STATUS') || 'active';
}

// Run this in the editor AFTER "Deploy > New deployment". It prints your private
// connect link: open it on each of your devices. Never share it.
function connectLink() {
  var token = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!token) { Logger.log('Run setup first.'); return; }
  var url = ScriptApp.getService().getUrl();
  if (!url) { Logger.log('Deploy first: Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).'); return; }
  url = url.replace(/\/dev$/, '/exec');
  Logger.log('Your private connect link (open it on your phone/laptop, never share it):\n' +
    APP_URL + '#connect=' + encodeURIComponent(Utilities.base64Encode(url + '|' + token)));
}

if (typeof module !== 'undefined') module.exports = { cleanName_: cleanName_, validMemberParams_: validMemberParams_ };
