// Smart Mail - members and admins.
// Everyone who uses Smart Mail joins the member list (name, email, last active), never
// their mail. Admins can block, remove, allow again, delete, make admins and post an
// announcement. The main admin (the owner of this script) can never be blocked,
// removed or demoted by anyone. Admins come from the server settings (OWNER_EMAIL and ADMIN_EMAILS in
// Script Properties) or are made admin by the main admin. Every admin request is checked here on the server.
// Announcements and the audit log are in Announce.js.

var ADMIN_SCRIPT_ID = '1Lg0yQuEb2UyO9iq2uZ7EZb5nBtWC37LXNbrtw6X4cqjxj5uRP0oKRw_w';
var ADMIN_URL = 'https://script.google.com/macros/s/AKfycbxjG-lirkXOu2w1M6i-frMHbc-Crvb1eRKs48-oMgTTbK9F3IhC87xgG9gFcnkFmf6Z/exec';
var APP_URL = 'https://smart-mail-app-n3nd.onrender.com/';
var MEMBER_COLUMNS = ['member', 'secretHash', 'name', 'email', 'joined', 'lastSeen', 'status', 'role'];
var WEB_CLIENT_ID = '150624307082-0bmtpuilljr0308o0t4cas13sltsn3ph.apps.googleusercontent.com';
var MEMBER_LIMIT = 500;
var MEMBER_STATUSES = { active: 1, blocked: 1, removed: 1, pending: 1 }; // pending: a private-link copy waiting for an admin (C3)
var PENDING_LIMIT = 30; // at most this many copies wait for approval at a time

function isAdmin_() {
  return ScriptApp.getScriptId() === ADMIN_SCRIPT_ID;
}

// ---------- Admin side (runs only in the admin's copy) ----------

// Speed limit for the two actions that work without a key (join, ping), so nobody
// can flood the sorter. Over the limit, requests are refused before any work is done.
// Request limits that nobody can use up for everybody else (C2), each per 10 minutes:
// - person: each signed-in person has their own count, kept after Google has said who they are;
// - newKey: checking a Google key the server has not seen yet (it asks Google, and this server may only ask 20,000
//   things a day); a flood of made-up keys holds back only new keys, never people whose key is already checked;
// - checkin: member check-ins that come without a Google key (doGet join/ping).
var LIMITS = { person: 300, newKey: 1000, checkin: 200 };
function limitHit_(name, max) {
  var cache = CacheService.getScriptCache();
  var slot = 'LIM_' + name + '_' + Math.floor(Date.now() / 600000); // 10-minute window
  var n = Number(cache.get(slot) || 0) + 1;
  cache.put(slot, String(n), 900);
  return n > max;
}

// Who sent a request with a Google key, within the limits: { email } or { error: 'busy' | 'Sign in again' }.
function signedIn_(gtoken) {
  var known = knownUser_(gtoken);
  if (!known && limitHit_('NEWKEY', LIMITS.newKey)) return { error: 'busy' };
  var email = known || googleUser_(gtoken);
  if (!email) return { error: 'Sign in again' };
  if (!allowedAccount_(email)) return { error: 'Smart Mail is only for college accounts.' };
  if (limitHit_('P_' + hashHex_(email).slice(0, 24), LIMITS.person)) return { error: 'busy' };
  return { email: email };
}
// Only college accounts: Script Properties > ALLOWED_DOMAINS (space separated), or srmap.edu.in. Admins named in the
// settings always can. The same rule as worker/src/auth.ts.
function allowedAccount_(email) {
  var domains = String(PropertiesService.getScriptProperties().getProperty('ALLOWED_DOMAINS') || 'srmap.edu.in').toLowerCase().split(/[\s,;]+/);
  return domains.indexOf(String(email).split('@').pop()) !== -1 || email === ownerEmail_() || adminEmails_().indexOf(email) !== -1;
}
// The email for a Google key checked before (kept until the key runs out), or ''.
function knownUser_(gtoken) {
  gtoken = String(gtoken || '');
  if (!/^[\w.\-~+\/=]{20,4096}$/.test(gtoken)) return '';
  return CacheService.getScriptCache().get('GT_' + hashHex_(gtoken).slice(0, 40)) || '';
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
  sh.getRange(1, 1, 1, MEMBER_COLUMNS.length).setValues([MEMBER_COLUMNS]); // older sheets: add new columns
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

// A new device introduces itself. 'verified' is the email Google confirmed (website sign-in).
// Without it (a private-link copy, no key), the email is only what the copy claims, so it never adds
// a device to someone who is already a member, and a new one waits until an admin approves it (C3).
function join_(p, verified) {
  if (!validMemberParams_(p)) return { ok: false, error: 'Bad member' };
  var email = verified || cleanName_(p.email, 100).toLowerCase();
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
      // A device row belongs to one person for good: moving it to another account would take a block away.
      if (!sameText_(String(same.secretHash), hash) || (verified && String(same.email).toLowerCase() !== email)) return { ok: false, error: 'Bad member' };
      // Without Google's proof the email stays the one this device first gave: no switching to someone else (C3).
      membersSheet_().getRange(same.row, 3, 1, 4).setValues([[safeCell_(name), safeCell_(verified ? email : String(same.email)), same.joined, now]]);
      return Object.assign({ ok: true, status: same.status }, annFields_());
    }
    // Same person on a new device, or after signing out and in again: not a new member.
    // Keep their first join date, status (blocked stays blocked) and role; log a sign-in only.
    var known = list.filter(function (m) { return String(m.email).toLowerCase() === email; });
    if (known.length && !verified) return { ok: false, error: 'Sign in with Google to add this device' };
    if (!verified && (email === ownerEmail_() || adminEmails_().indexOf(email) !== -1)) return { ok: false, error: 'Sign in with Google to add this device' };
    // Copies waiting for approval prove nothing about this person: they never set their status or fill the list (C3).
    known = known.filter(function (m) { return m.status !== 'pending'; });
    var members = list.filter(function (m) { return m.status !== 'pending'; }).length;
    if (known.length) {
      if (members >= MEMBER_LIMIT && known.length < 2) return { ok: false, error: 'Member list is full' };
      if (recent >= 60) return { ok: false, error: 'Too many sign-ins right now. Try again in an hour.' };
      cache.put('JOINS_THIS_HOUR', String(recent + 1), 3600);
      var first = known.reduce(function (a, b) { return (a.joined instanceof Date ? a.joined : now) <= (b.joined instanceof Date ? b.joined : now) ? a : b; });
      var st = known.some(function (m) { return m.status === 'removed'; }) ? 'removed' : known.some(function (m) { return m.status === 'blocked'; }) ? 'blocked' : 'active';
      var rl = st === 'active' && known.some(function (m) { return m.role === 'admin'; }) ? 'admin' : '';
      membersSheet_().appendRow([p.member, hash, safeCell_(name), safeCell_(email), first.joined instanceof Date ? first.joined : now, now, st, rl]);
      // Keep at most 5 devices per person: drop the longest-unused ones.
      if (known.length >= 5) {
        known.slice().sort(function (a, b) { return (a.lastSeen instanceof Date ? a.lastSeen : 0) - (b.lastSeen instanceof Date ? b.lastSeen : 0); })
          .slice(0, known.length - 4).map(function (m) { return m.row; }).sort(function (a, b) { return b - a; })
          .forEach(function (r) { membersSheet_().deleteRow(r); });
      }
      signIn_(name, email, p.device, false);
      return Object.assign({ ok: true, status: st }, annFields_());
    }
    if (members >= MEMBER_LIMIT) return { ok: false, error: 'Member list is full' };
    if (!verified) {
      // A private-link copy: Google has not confirmed this email, so it waits until an admin approves it.
      // Its own hourly count, so made-up joins can never use up the places of people who sign in with Google.
      if (list.filter(function (m) { return m.status === 'pending'; }).length >= PENDING_LIMIT) return { ok: false, error: 'Too many people are waiting for approval. Try again later.' };
      var asked = Number(cache.get('WAITING_THIS_HOUR') || 0);
      if (asked >= 15) return { ok: false, error: 'Too many new members right now. Try again in an hour.' };
      cache.put('WAITING_THIS_HOUR', String(asked + 1), 3600);
      membersSheet_().appendRow([p.member, hash, safeCell_(name), safeCell_(email), now, now, 'pending']);
      log_('New member waiting for approval: ' + name + ' (private link).');
      signIn_(name, email, p.device, true);
      return Object.assign({ ok: true, status: 'pending' }, annFields_());
    }
    if (recent >= 15) return { ok: false, error: 'Too many new members right now. Try again in an hour.' };
    cache.put('JOINS_THIS_HOUR', String(recent + 1), 3600);
    // Someone the admin removed cannot come back with a fresh copy.
    var removed = list.some(function (m) { return m.email === email && m.status === 'removed'; });
    var status = removed ? 'removed' : 'active';
    membersSheet_().appendRow([p.member, hash, safeCell_(name), safeCell_(email), now, now, status]);
    log_('New member joined: ' + name + (removed ? ' (was removed before, still removed)' : '') + '.');
    signIn_(name, email, p.device, true);
    return Object.assign({ ok: true, status: status }, annFields_());
  } finally {
    lock.releaseLock();
  }
}

// A device checks whether it is still allowed. With 'verified', the device must belong to that email.
function ping_(p, verified) {
  if (!validMemberParams_(p)) return { ok: false, error: 'Bad member' };
  var m = readMembers_().filter(function (x) { return x.member === p.member; })[0];
  if (!m || !sameText_(String(m.secretHash), hashHex_(p.secret))) return { ok: true, status: 'unknown' };
  if (verified && String(m.email).toLowerCase() !== verified) return { ok: true, status: 'unknown' };
  var last = m.lastSeen instanceof Date ? m.lastSeen.getTime() : 0;
  if (Date.now() - last > 3600 * 1000) membersSheet_().getRange(m.row, 6).setValue(new Date());
  return Object.assign({ ok: true, status: m.status }, annFields_());
}

// ---------- Roles ----------

// The main admin: the Google account that owns this script.
function ownerEmail_() {
  var props = PropertiesService.getScriptProperties();
  var e = props.getProperty('OWNER_EMAIL');
  if (!e) {
    e = String(Gmail.Users.getProfile('me').emailAddress || '').toLowerCase(); // already allowed, no new permission
    if (e) props.setProperty('OWNER_EMAIL', e);
  }
  return e;
}

// Admins named in the server settings: Script Properties > ADMIN_EMAILS (comma or space separated).
// They are admins whether or not they have joined yet. The app cannot change or block them.
function adminEmails_() {
  return String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '').toLowerCase().split(/[\s,;]+/).filter(function (e) { return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e); });
}

// 'owner', 'admin' or 'member'. Admins from the settings always count; others must be active members.
function roleOf_(email, list) {
  email = String(email || '').toLowerCase();
  if (!email) return 'member';
  if (email === ownerEmail_()) return 'owner';
  if (adminEmails_().indexOf(email) !== -1) return 'admin';
  var admin = (list || readMembers_()).some(function (m) {
    return String(m.email).toLowerCase() === email && m.role === 'admin' && m.status === 'active';
  });
  return admin ? 'admin' : 'member';
}

// Checks a Google sign-in key from the app and returns the person's email (or '').
// The key must be made for Smart Mail's own sign-in, and Gmail says whose it is.
function googleUser_(gtoken) {
  gtoken = String(gtoken || '');
  if (!/^[\w.\-~+\/=]{20,4096}$/.test(gtoken)) return '';
  var cache = CacheService.getScriptCache();
  var key = 'GT_' + hashHex_(gtoken).slice(0, 40);
  var hit = cache.get(key);
  if (hit) return hit;
  var info = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(gtoken), { muteHttpExceptions: true });
  if (info.getResponseCode() !== 200) return '';
  var j = JSON.parse(info.getContentText());
  if (j.aud !== WEB_CLIENT_ID && j.azp !== WEB_CLIENT_ID) return '';
  var prof = UrlFetchApp.fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile',
    { headers: { Authorization: 'Bearer ' + gtoken }, muteHttpExceptions: true });
  if (prof.getResponseCode() !== 200) return '';
  var email = String(JSON.parse(prof.getContentText()).emailAddress || '').toLowerCase();
  if (email) cache.put(key, email, Math.max(60, Math.min(Number(j.expires_in) || 300, 3000)));
  return email;
}

// Requests from "Sign in with Google" users (sent as POST, the key is in the body).
function adminPost_(body) {
  if (!isAdmin_()) return { ok: false, error: 'Not the admin server' };
  var who = signedIn_(body.gtoken);
  if (who.error) return { ok: false, error: who.error === 'busy' ? 'Busy, try again later' : who.error };
  var email = who.email;
  // Joining and check-ins from the website: the email comes from Google, never from the request.
  if (body.action === 'join') return join_(body, email);
  if (body.action === 'ping') return ping_(body, email);
  // Any signed-in member may ask for a one-click unsubscribe from a mailing list (after confirming in the app).
  if (body.action === 'oneClickUnsub') return oneClickUnsub_(body.url, email);
  // Crash reports (no mail, no email address saved: see Insights.js).
  if (body.action === 'report') return saveReport_(body);
  // Daily counts and the one-week survey (counts and answers only, under a scrambled ID: Insights.js).
  if (body.action === 'stats') return saveStats_(body, email);
  if (body.action === 'survey') return saveSurvey_(body, email);
  var list = readMembers_();
  var role = roleOf_(email, list);
  var a = body.action;
  if (a === 'whoami') return { ok: true, email: email, role: role };
  // The one-time move to the new server (Move.js): the main admin only, not other admins.
  if (a === 'export') return role === 'owner' ? exportAll_(email) : { ok: false, error: 'Only the main admin can move the data' };
  if (role !== 'owner' && role !== 'admin') return { ok: false, error: 'Admin only' };
  if (a === 'members') return membersList_();
  if (a === 'annList') return { ok: true, announcements: annAdminList_() };
  if (a === 'audit') return { ok: true, audit: readAudit_(200) };
  if (a === 'reports') return { ok: true, reports: readReports_(200) };
  if (a === 'metrics') return metrics_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (a === 'setMember') return setMember_(body.member, body.status, email);
    if (a === 'setRole') return setRole_(body.member, body.role, email);
    if (a === 'announce') return setAnnouncement_(body.text, email);
    if (a === 'annSave') return annSave_(body, email);
    if (a === 'annDelete') return annDelete_(body.id, email);
  } finally {
    lock.releaseLock();
  }
  return { ok: false, error: 'Unknown action' };
}

// Sign-in history: every sign-in (first time or again), newest first, kept to 1000 rows.
function signInsSheet_() {
  var ss = dataSheet_();
  var sh = ss.getSheetByName('SignIns');
  if (!sh) { sh = ss.insertSheet('SignIns'); sh.appendRow(['at', 'name', 'email', 'device', 'first']); sh.setFrozenRows(1); }
  return sh;
}
function signIn_(name, email, device, first) {
  try {
    var sh = signInsSheet_();
    sh.insertRowAfter(1);
    sh.getRange(2, 1, 1, 5).setValues([[new Date(), safeCell_(name), safeCell_(email), safeCell_(cleanName_(device, 40)), first ? 'yes' : '']]);
    if (sh.getLastRow() > 1001) sh.deleteRows(1002, sh.getLastRow() - 1001);
  } catch (e) { /* history is optional */ }
}
function signInsList_() {
  var sh = signInsSheet_();
  var n = Math.min(300, sh.getLastRow() - 1);
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 5).getValues().map(function (r) {
    return { at: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), name: String(r[1]), email: String(r[2]), device: String(r[3]), first: r[4] === 'yes' };
  });
}

// One entry per person (they may use several devices): first join date, newest activity.
function groupMembers_(rows) {
  var by = {}, order = [];
  rows.forEach(function (m) {
    var k = String(m.email).toLowerCase();
    if (!by[k]) { by[k] = { rows: [] }; order.push(k); }
    by[k].rows.push(m);
  });
  return order.map(function (k) {
    var rs = by[k].rows;
    var newest = rs.reduce(function (a, b) { return (b.lastSeen instanceof Date ? b.lastSeen : 0) > (a.lastSeen instanceof Date ? a.lastSeen : 0) ? b : a; });
    var joined = rs.reduce(function (a, b) { return b.joined instanceof Date && (!(a instanceof Date) || b.joined < a) ? b.joined : a; }, null);
    var status = rs.some(function (m) { return m.status === 'removed'; }) ? 'removed' : rs.some(function (m) { return m.status === 'blocked'; }) ? 'blocked' :
      rs.some(function (m) { return m.status === 'pending'; }) ? 'pending' : 'active';
    return { member: newest.member, name: newest.name, email: newest.email, status: status, role: rs.some(function (m) { return m.role === 'admin'; }) ? 'admin' : '',
      joined: joined, lastSeen: newest.lastSeen, devices: rs.length, rows: rs };
  });
}

// What a person may do, from their rows that are not waiting for approval: 'removed', 'blocked', 'active', or '' (C3).
function personStatus_(email) {
  var rs = readMembers_().filter(function (m) { return String(m.email).toLowerCase() === email && m.status !== 'pending'; });
  if (!rs.length) return '';
  return rs.some(function (m) { return m.status === 'removed'; }) ? 'removed' : rs.some(function (m) { return m.status === 'blocked'; }) ? 'blocked' : 'active';
}

// May this person use the AI? The members list lives on the new server (worker/), so it is asked with the person's
// own Google key, and the answer is kept for 5 minutes. Until the data has moved there, the list here decides.
// Someone not in the list yet is fine: any SRM account may join. Gives true, false, 'aioff' (an admin
// turned the AI off), or null (no answer: try later).
var NEW_SERVER = 'https://smart-mail.smartmail-app.workers.dev';
function memberNow_(email, gtoken) {
  var cache = CacheService.getScriptCache(), key = 'MEM_' + hashHex_(email).slice(0, 40);
  var status = cache.get(key);
  if (!status) {
    try {
      var r = UrlFetchApp.fetch(NEW_SERVER + '/api/whoami', { method: 'post', contentType: 'application/json', payload: '{}',
        headers: { Authorization: 'Bearer ' + gtoken }, muteHttpExceptions: true });
      var j = r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : {};
      if (!j.ok || j.email !== email) return null;
      status = j.aiOff ? 'aioff' : (j.moveNeeded ? personStatus_(email) : j.status) || 'new'; // aiOff: the switch on the Admin page
    } catch (e) { return null; }
    cache.put(key, status, 300);
  }
  return status === 'aioff' ? 'aioff' : status === 'active' || status === 'new';
}

// Admin only.
function membersList_() {
  var owner = ownerEmail_();
  var fixedAdmins = adminEmails_();
  var list = groupMembers_(readMembers_()).sort(function (x, y) { return (y.lastSeen instanceof Date ? y.lastSeen : 0) - (x.lastSeen instanceof Date ? x.lastSeen : 0); });
  return {
    ok: true,
    owner: owner,
    configAdmins: adminEmails_(),
    announcement: announcement_(),
    announcements: annAdminList_(),
    signIns: signInsList_(),
    members: list.map(function (m) {
      return { member: m.member, name: m.name, email: m.email, status: m.status, devices: m.devices,
        role: String(m.email).toLowerCase() === owner ? 'owner' : (m.role === 'admin' || fixedAdmins.indexOf(String(m.email).toLowerCase()) !== -1 ? 'admin' : 'member'),
        fixed: String(m.email).toLowerCase() === owner || fixedAdmins.indexOf(String(m.email).toLowerCase()) !== -1,
        joined: m.joined instanceof Date ? m.joined.toISOString() : '',
        lastSeen: m.lastSeen instanceof Date ? m.lastSeen.toISOString() : '' };
    })
  };
}

function findMember_(member) {
  if (!/^[a-f0-9]{32}$/.test(String(member || ''))) throw new Error('Bad member');
  var all = readMembers_();
  var m = all.filter(function (x) { return x.member === member; })[0];
  if (!m) throw new Error('Member not found');
  if (String(m.email).toLowerCase() === ownerEmail_()) throw new Error('Nobody can change the main admin');
  if (adminEmails_().indexOf(String(m.email).toLowerCase()) !== -1) throw new Error('This admin is set in the server settings (ADMIN_EMAILS). Change it there.');
  // Every device of the same person.
  m.all = all.filter(function (x) { return String(x.email).toLowerCase() === String(m.email).toLowerCase(); });
  return m;
}

function setMember_(member, status, by) {
  if (status === 'pending' || (status !== 'forget' && status !== 'decline' && !Object.prototype.hasOwnProperty.call(MEMBER_STATUSES, status))) throw new Error('Bad status');
  var m = findMember_(member);
  var who = by || 'Main admin';
  if (status === 'decline') {
    // Only the copies waiting for approval go; the person's other devices stay as they are (C3).
    var rows = m.all.filter(function (x) { return x.status === 'pending'; }).map(function (x) { return x.row; }).sort(function (a, b) { return b - a; });
    if (!rows.length) throw new Error('Nothing is waiting for approval');
    rows.forEach(function (r) { membersSheet_().deleteRow(r); });
    log_(who + ' declined ' + m.name + '.');
    audit_(by, 'declined a private-link copy', m.email, m.name);
    return { ok: true, member: member, status: 'decline' };
  }
  if (status === 'forget') {
    // Deleting the row also lets them join again later.
    m.all.map(function (x) { return x.row; }).sort(function (a, b) { return b - a; }).forEach(function (r) { membersSheet_().deleteRow(r); });
    log_(who + ' deleted ' + m.name + ' from the member list.');
    audit_(by, 'member deleted from list', m.email, m.name);
    return { ok: true, member: member, status: 'forget' };
  }
  m.all.forEach(function (x) {
    membersSheet_().getRange(x.row, 7).setValue(status);
    if (status !== 'active' && x.role === 'admin') membersSheet_().getRange(x.row, 8).setValue('member'); // blocked people lose admin
  });
  log_(who + ' set ' + m.name + ' to ' + status + '.');
  audit_(by, 'member set to ' + status, m.email, m.name);
  return { ok: true, member: member, status: status };
}

function setRole_(member, role, by) {
  if (role !== 'admin' && role !== 'member') throw new Error('Bad role');
  var m = findMember_(member);
  if (role === 'admin' && m.all.some(function (x) { return x.status !== 'active'; })) throw new Error('Allow them again first');
  m.all.forEach(function (x) { membersSheet_().getRange(x.row, 8).setValue(role); });
  log_((by || 'Main admin') + (role === 'admin' ? ' made ' + m.name + ' an admin.' : ' removed admin from ' + m.name + '.'));
  audit_(by, role === 'admin' ? 'made admin' : 'removed admin', m.email, m.name);
  return { ok: true, member: member, role: role };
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
  var token = apiToken_();
  if (!token) { Logger.log('Run setup first.'); return; }
  var url = ScriptApp.getService().getUrl();
  if (!url) { Logger.log('Deploy first: Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).'); return; }
  url = url.replace(/\/dev$/, '/exec');
  Logger.log('Your private connect link (open it on your phone/laptop, never share it):\n' +
    APP_URL + '#connect=' + encodeURIComponent(Utilities.base64Encode(url + '|' + token)));
}

if (typeof module !== 'undefined') module.exports = { cleanName_: cleanName_, validMemberParams_: validMemberParams_ };
