// Smart Mail - the link between the app and your mail.
// The app sends your secret key in the request body (older apps: in the web address). Without the key it gets nothing.

// The AI actions check the key themselves (chatWho_ in Chat.js).
var KEY_AI_ = { chat: 1, compose: 1, searchPlan: 1, send: 1, setAiKey: 1 };

// Every value as text, the way a web address carries it.
function textValues_(o) {
  var q = {};
  Object.keys(o).forEach(function (k) { var v = o[k]; q[k] = v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v); });
  return q;
}

// "Sign in with Google" admins send their requests here (see adminPost_ in Admin.js), and so does the private-link app.
function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { body = {}; }
  // The private-link app sends its key in the body, so it never shows in a web address (C4).
  if (body.token && !KEY_AI_[body.action]) return keyedCall_(textValues_(body));
  try { return json_(body.action === 'chat' ? chat_(body) : body.action === 'compose' ? composeAi_(body) : body.action === 'searchPlan' ? searchPlan_(body) : body.action === 'send' ? chatSend_(body) : body.action === 'setAiKey' ? chatSetKey_(body) : adminPost_(body)); }
  catch (err) { return json_({ ok: false, error: String(err && err.message || err).slice(0, 200) }); }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  // Public member check-ins (only the admin's copy answers these).
  if ((p.action === 'join' || p.action === 'ping') && isAdmin_()) {
    if (limitHit_('CHECKIN', LIMITS.checkin)) return json_({ ok: false, error: 'Busy, try again later' }); // their own count (C2)
    try { return json_(p.action === 'join' ? join_(p) : ping_(p)); }
    catch (err) { return json_({ ok: false, error: 'Try again later' }); }
  }
  // Opened in a browser with nothing else: this is the page Google shows after "Allow".
  if (!p.action && !p.token) {
    return HtmlService.createHtmlOutput('<div style="font:18px system-ui;padding:40px;text-align:center">' +
      '<h2>&#9989; Smart Mail is allowed</h2><p>You can close this tab and go back to the Smart Mail app.</p></div>')
      .setTitle('Smart Mail');
  }
  return keyedCall_(p);
}

// Everything the private-link app asks with its key: by POST (key in the body, C4) or, from older apps, by GET.
function keyedCall_(p) {
  var token = apiToken_();
  if (!token || !sameText_(String(p.token || ''), token)) return json_({ ok: false, error: 'Wrong or missing key' });

  try {
    var a = p.action;
    var ms = memberStatus_();
    if (ms === 'blocked' || ms === 'removed' || ms === 'pending') {
      return json_({ ok: false, error: 'blocked', status: ms });
    }
    if (a === 'list') {
      firstRun_();
      ensureFastTrigger_();
      return json_(listPayload_());
    }
    if (a === 'quick') return json_(quick_(p.hid));
    if (a === 'report') return json_(saveReport_(p));
    if (a === 'stats') return json_(saveStats_(p, ownerEmail_()));
    if (a === 'survey') return json_(saveSurvey_(p, ownerEmail_()));
    if (a === 'metrics') return json_(metrics_());
    if (a === 'message') return json_(readMessage_(p.id));
    if (a === 'attachment') return json_(readAttachment_(p.id, p.att));
    if (a === 'sortNow') return json_({ ok: true, added: Math.max(0, sortNewMail() || 0) });
    if (a === 'pushInfo') return json_(pushInfo_(p.since));
    if (a === 'vapidKey') return json_({ ok: true, key: vapidKeys_().pub });
    if (a === 'repairSections') { LockService.getScriptLock().waitLock(20000); return json_(repairSections_()); }
    if (a === 'members') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(membersList_()); }
    if (a === 'annList') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_({ ok: true, announcements: annAdminList_() }); }
    if (a === 'audit') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_({ ok: true, audit: readAudit_(200) }); }
    if (a === 'digest') return json_({ ok: true, digest: lastDigest_(), preview: buildDigest_() });
    if (a === 'oneClickUnsub') return json_(oneClickUnsub_(p.url, 'owner'));

    // Everything below changes data: one at a time, so rows never get mixed up.
    var WRITES = { flag: 1, move: 1, moveBack: 1, rebuildCards: 1, subscribe: 1, unsubscribe: 1, notify: 1, pause: 1, resume: 1, testPush: 1, setMember: 1, setRole: 1, announce: 1, annSave: 1, annDelete: 1, rotateKey: 1 };
    if (!WRITES[a]) return json_({ ok: false, error: 'Unknown action' });
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (a === 'flag') return json_(setFlag_(p.id, p.field, p.value === 'true'));
      if (a === 'move') return json_(move_(p.id, p.section, p.scope));
      if (a === 'moveBack') return json_(moveBack_(p.undo));
      if (a === 'rebuildCards') return json_(rebuildCards_());
      if (a === 'subscribe') return json_(subscribe_(p.endpoint, p.device));
      if (a === 'unsubscribe') return json_(unsubscribe_(p.endpoint));
      if (a === 'notify') return json_(setNotifySettings_(p));
      if (a === 'pause') { pause(); return json_({ ok: true, paused: true }); }
      if (a === 'resume') { resume(); return json_({ ok: true, paused: false }); }
      if (a === 'testPush') return json_(testPush_());
      if (a === 'rotateKey') return json_(rotateKey_());
      if (a === 'setMember') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(setMember_(p.member, p.status)); }
      if (a === 'setRole') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(setRole_(p.member, p.role)); }
      if (a === 'announce') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(setAnnouncement_(p.text)); }
      if (a === 'annSave') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(annSave_(p, 'main admin')); }
      if (a === 'annDelete') { if (!isAdmin_()) return json_({ ok: false, error: 'Admin only' }); return json_(annDelete_(p.id, 'main admin')); }
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err).slice(0, 200) });
  }
}

// The secret key. If there is none yet, a preset key from a Key file is used once.
function apiToken_() {
  var props = PropertiesService.getScriptProperties();
  var t = props.getProperty('API_TOKEN');
  if (!t && typeof PRESET_TOKEN === 'string' && /^[a-f0-9]{64}$/.test(PRESET_TOKEN)) {
    t = PRESET_TOKEN;
    props.setProperty('API_TOKEN', t);
  }
  return t;
}

// The first time a new account opens the app: start the sorter, make the data sheet,
// and join the admin's member list. Runs once.
function firstRun_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SETUP_DONE')) return;
  props.setProperty('SETUP_DONE', '1');
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sortNewMail'; })) resume();
  dataSheet_();
  try { joinAdmin_(); } catch (e) { /* tries again at the next check-in */ }
}

// Makes a new secret key. Every other device (and any leaked link) stops working at once.
function rotateKey_() {
  var props = PropertiesService.getScriptProperties();
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  props.setProperty('API_TOKEN', token);
  props.deleteProperty('PUSH_SUBS'); // old devices stop getting notifications too
  try {
    var settings = dataSheet_().getSheetByName('Settings');
    if (settings) settings.getRange(1, 2).setValue(token);
  } catch (e) { /* the sheet copy is only a backup */ }
  log_('Secret key changed. All other devices were signed out.');
  return { ok: true, token: token };
}

// Compares two keys without leaking how many characters matched (timing-safe).
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function listPayload_() {
  return { ok: true, mail: publicMail_(readMail_()), log: readLog_(200), paused: isPaused_(), otp: latestOtp_(),
    notify: notifySettings_(), devices: readSubs_().length, digest: lastDigest_(), admin: isAdmin_(),
    role: isAdmin_() ? 'owner' : 'member', announcement: isAdmin_() ? announcement_() : null, announcements: isAdmin_() ? activeAnnouncements_() : [], me: myEmailSafe_() };
}

// Your own address, so "Reply all" never copies you in.
function myEmailSafe_() {
  try { return ownerEmail_(); } catch (e) { return ''; }
}

// The app asks this every 1-2 seconds while it is open. One tiny Gmail call says if anything changed
// (new mail, a star, read/unread). Only then does it sort and send the mail list back.
function quick_(clientHid) {
  // Gmail's change number, plus our own for changes Gmail doesn't know about (pins, moves).
  var hid = String(Gmail.Users.getProfile('me').historyId || '') + '.' + (PropertiesService.getScriptProperties().getProperty('MAIL_VER') || '0');
  if (clientHid && String(clientHid) === hid) return { ok: true, changed: false, hid: hid };
  // Only our own change number moved (a pin or a move on another device): no need to look at Gmail.
  var gmailSame = clientHid && String(clientHid).split('.')[0] === hid.split('.')[0];
  var n = gmailSame ? 0 : sortNewMail(true);
  if (n === -1) return { ok: true, changed: false, hid: clientHid || '' }; // busy: the next check tries again
  // Only what changes with new mail (fast); settings and the log come with the normal list.
  return { ok: true, changed: true, hid: hid, added: n, light: true, mail: publicMail_(readMail_()), otp: n ? latestOtp_() : undefined };
}

function publicMail_(rows) {
  return rows.map(function (m) {
    var copy = {};
    MAIL_COLUMNS.forEach(function (c) { copy[c] = m[c]; });
    copy.snippet = unescapeHtml_(String(copy.snippet || ''));
    return copy;
  });
}

function isPaused_() {
  return !ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sortNewMail'; });
}

function findMail_(id) {
  if (!/^[a-f0-9]{6,40}$/i.test(String(id || ''))) throw new Error('Bad id');
  var m = readMail_().filter(function (x) { return x.id === id; })[0];
  if (!m) throw new Error('Email not found');
  return m;
}

function bumpMailVer_() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('MAIL_VER', String(Number(props.getProperty('MAIL_VER') || 0) + 1));
}

function setFlag_(id, field, value) {
  if (['read', 'starred', 'pinned'].indexOf(field) === -1) throw new Error('Bad field');
  var m = findMail_(id);
  m[field] = value;
  updateMail_(m);
  bumpMailVer_();
  // Keep Gmail in step: read/unread and star.
  if (field === 'read') Gmail.Users.Messages.modify(value ? { removeLabelIds: ['UNREAD'] } : { addLabelIds: ['UNREAD'] }, 'me', id);
  if (field === 'starred') Gmail.Users.Messages.modify(value ? { addLabelIds: ['STARRED'] } : { removeLabelIds: ['STARRED'] }, 'me', id);
  return { ok: true };
}

// Moves an email to another section: this one only (scope "one"), or all mail from its sender, which
// is then remembered for new mail too (what older apps, which send no scope, always did).
// Gmail's labels change with it. An email Gmail will not change stays where it was, here too, so the
// app never shows an email where Gmail does not. What it did is kept for 10 minutes for Undo (moveBack_).
function move_(id, sectionKey, scope) {
  // Security: only the six real sections (blocks tricks like "__proto__").
  if (!Object.prototype.hasOwnProperty.call(KEY_TO_NAME, sectionKey)) throw new Error('Bad section');
  var all = scope !== 'one';
  var toName = KEY_TO_NAME[sectionKey];
  var m = findMail_(id);
  var fromName = KEY_TO_NAME[m.section] || 'Other';
  var u = { sender: m.from, all: all, rule: all ? readCorrections_()[String(m.from).toLowerCase().trim()] || '' : '', items: [] };
  var why = all ? 'You moved mail from ' + m.from + ' here' : 'You moved this email here';
  var failed = 0;
  readMail_().forEach(function (x) {
    if ((all ? x.from !== m.from : x.id !== m.id) || x.section === sectionKey) return;
    if (!relabel_(x.id, x.section, sectionKey)) { failed++; return; }
    var was = { id: x.id, section: x.section, reason: x.reason };
    if (/"failed":true/.test(x.card)) { was.card = x.card; x.card = ''; } // checked for the old section: check again for the new one
    x.section = sectionKey;
    x.reason = why;
    updateMail_(x);
    u.items.push(was);
  });
  var moved = u.items.length, done = moved || all && !failed; // "all" with nothing left to move still sets the rule
  if (all && done) saveCorrection_(m.from, toName);
  if (done) log_('You moved "' + m.subject + '" from ' + fromName + ' to ' + toName + (all ? ', with all mail from ' + m.from + '. New mail from them will go there too.' : ' (this email only).'));
  if (failed) log_(failed + (failed === 1 ? ' email' : ' emails') + ' could not be moved in Gmail, so ' + (failed === 1 ? 'it' : 'they') + ' stayed where ' + (failed === 1 ? 'it was.' : 'they were.'));
  bumpMailVer_();
  var r = { ok: true, moved: moved, failed: failed };
  if (done) r.undo = keepUndo_(u);
  return r;
}

// Changes an email's Smart Mail label in Gmail. Junk is archived (out of the inbox); out of Junk an
// email goes back to the inbox (and out of Spam). False if Gmail would not change it.
function relabel_(id, fromKey, toKey) {
  try {
    var change = { addLabelIds: [labelId_(KEY_TO_NAME[toKey])], removeLabelIds: [labelId_(KEY_TO_NAME[fromKey] || 'Other')] };
    if (toKey === 'junk') change.removeLabelIds.push('INBOX');
    if (fromKey === 'junk') { change.addLabelIds.push('INBOX'); change.removeLabelIds.push('SPAM'); }
    Gmail.Users.Messages.modify(change, 'me', id);
    return true;
  } catch (e) {
    return false;
  }
}

// What a move did, for Undo: kept 10 minutes, then gone. None if it is too big to keep (thousands of emails).
function keepUndo_(u) {
  var id = Utilities.getUuid().replace(/-/g, '');
  try { CacheService.getScriptCache().put('UNDO_' + id, JSON.stringify(u), 600); return id; } catch (e) { return undefined; }
}

// Undo for move_: each email goes back to where it was (not all to one place), with its Gmail label,
// and the sender's rule is as it was. Works once.
function moveBack_(undoId) {
  var key = 'UNDO_' + String(undoId || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  var cache = CacheService.getScriptCache();
  var raw = key.length > 5 ? cache.get(key) : null;
  if (!raw) return { ok: false, error: 'Too late to undo' };
  cache.remove(key);
  var u = JSON.parse(raw), was = {};
  u.items.forEach(function (w) { was[w.id] = w; });
  if (u.all) { if (u.rule) saveCorrection_(u.sender, u.rule); else deleteCorrection_(u.sender); }
  var moved = 0, failed = 0;
  readMail_().forEach(function (x) {
    var w = was[x.id];
    if (!w || x.section === w.section) return;
    if (!relabel_(x.id, x.section, w.section)) { failed++; return; }
    x.section = w.section;
    x.reason = w.reason;
    if (w.card && !x.card) x.card = w.card; // a card made since the move is kept
    updateMail_(x);
    moved++;
  });
  log_('You undid the move' + (u.all ? ' of mail from ' + u.sender : '') + '.' + (failed ? ' ' + failed + ' could not be put back in Gmail.' : ''));
  bumpMailVer_();
  return { ok: true, moved: moved, failed: failed };
}

// Gmail previews come HTML-escaped (&#39; etc.). Turn them back into normal text.
function unescapeHtml_(s) {
  return s.replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

// Upgrades an older 5-minute timer to every minute (once).
function ensureFastTrigger_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('TRIGGER_MINUTES') === '1' || isPaused_()) return;
  resume();
}

// The newest OTP from the last 10 minutes, read live from Gmail.
// The code is never saved anywhere and never sent to any other service.
function latestOtp_() {
  var tenMin = 10 * 60 * 1000;
  var otp = readMail_().filter(function (m) {
    return m.section === 'otp' && Date.now() - new Date(m.date).getTime() < tenMin;
  })[0];
  if (!otp) return null;
  var msg = Gmail.Users.Messages.get('me', otp.id, { format: 'full' });
  var email = toEmail_(msg);
  var code = findOtpCode(email.subject, String(email.body));
  if (!code) return null;
  return { id: otp.id, code: code, fromName: otp.fromName, date: otp.date, expiresAt: new Date(new Date(otp.date).getTime() + tenMin).toISOString() };
}

// Clears all smart cards so they are made again with the latest rules.
function rebuildCards_() {
  var n = 0;
  readMail_().forEach(function (m) {
    if (m.section === 'opportunities' && m.card) { m.card = ''; m.deadline = ''; m.deadlineLabel = ''; updateMail_(m); n++; }
  });
  log_('Smart cards cleared (' + n + ') to be made again with improved rules.');
  return { ok: true, cleared: n };
}

// Repairs emails whose section is not one of the five real ones (from the "__proto__" bug),
// removes the stray Gmail label it made, and drops invalid corrections.
function repairSections_() {
  var valid = { academics: 1, opportunities: 1, personal: 1, otp: 1, other: 1, junk: 1, scam: 1 };
  var fixed = 0;
  var corrections = readCorrections_();
  readMail_().forEach(function (m) {
    if (valid[m.section] === 1 && Object.prototype.hasOwnProperty.call(valid, m.section)) return;
    var result = classifyEmail({ subject: m.subject, from: m.from, body: m.snippet }, corrections);
    var key = SECTION_KEYS[result.section] || 'other';
    try { Gmail.Users.Messages.modify({ addLabelIds: [labelId_(result.section)] }, 'me', m.id); } catch (e) { /* label add best effort */ }
    m.section = key;
    m.reason = result.reason;
    updateMail_(m);
    fixed++;
  });
  // Remove the stray label.
  var props = PropertiesService.getScriptProperties();
  var removedLabel = false;
  (Gmail.Users.Labels.list('me').labels || []).forEach(function (l) {
    if (l.name === 'Smart Mail/[object Object]') { Gmail.Users.Labels.remove('me', l.id); removedLabel = true; }
  });
  props.deleteProperty('LABEL_[object Object]');
  // Drop corrections that point to a section that does not exist.
  var sheet = tab_('Corrections');
  var values = sheet.getDataRange().getValues();
  var dropped = 0;
  for (var i = values.length - 1; i >= 1; i--) {
    if (!Object.prototype.hasOwnProperty.call(SECTION_KEYS, String(values[i][1]).trim())) { sheet.deleteRow(i + 1); dropped++; }
  }
  log_('Repair: fixed ' + fixed + ' emails, removed bad label: ' + removedLabel + ', dropped ' + dropped + ' bad corrections.');
  return { ok: true, fixed: fixed, removedLabel: removedLabel, droppedCorrections: dropped };
}
