// Smart Mail - the sorter. Runs by itself every minute (see setup()), and also
// whenever the app is opened.
// It labels each new email in Gmail with its section, and archives Junk
// (removes it from the inbox). It NEVER deletes anything.

var SECTION_KEYS = {
  'Exams & Academics': 'academics',
  'Opportunities': 'opportunities',
  'Personal': 'personal',
  'OTPs & Codes': 'otp',
  'Junk': 'junk',
  'Possible scams': 'scam',
  'Other': 'other'
};
var KEY_TO_NAME = {};
Object.keys(SECTION_KEYS).forEach(function (n) { KEY_TO_NAME[SECTION_KEYS[n]] = n; });

// One-time setup: makes your secret app key, starts the 5-minute timer and sorts your latest mail.
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('API_TOKEN')) {
    props.setProperty('API_TOKEN', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sortNewMail') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sortNewMail').timeBased().everyMinutes(1).create();
  props.setProperty('TRIGGER_MINUTES', '1');
  props.setProperty('SETUP_DONE', '1');
  // Put the app's secret key in the data sheet (only you can open it).
  var ss = dataSheet_();
  var settings = ss.getSheetByName('Settings') || ss.insertSheet('Settings');
  settings.getRange(1, 1, 2, 2).setValues([
    ['App key (keep private: anyone with it can see your sorted mail list)', props.getProperty('API_TOKEN')],
    ['Sorter', 'runs every minute']
  ]);
  try { joinAdmin_(); } catch (e) { /* the admin can be reached later */ }
  sortNewMail();
  Logger.log('Setup done. Sorter runs every minute. Data sheet: ' + dataSheet_().getUrl());
}

// Pause / resume the sorter.
function pause() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sortNewMail') ScriptApp.deleteTrigger(t);
  });
  log_('Sorter paused.');
}
function resume() {
  pause();
  ScriptApp.newTrigger('sortNewMail').timeBased().everyMinutes(1).create();
  PropertiesService.getScriptProperties().setProperty('TRIGGER_MINUTES', '1');
  log_('Sorter resumed (every minute).');
}

function labelId_(sectionName) {
  var props = PropertiesService.getScriptProperties();
  var key = 'LABEL_' + sectionName;
  var id = props.getProperty(key);
  if (id) return id;
  var full = 'Smart Mail/' + sectionName;
  var existing = (Gmail.Users.Labels.list('me').labels || []).filter(function (l) { return l.name === full; })[0];
  if (!existing) {
    // Parent label first, so Gmail shows them nested.
    var parentExists = (Gmail.Users.Labels.list('me').labels || []).some(function (l) { return l.name === 'Smart Mail'; });
    if (!parentExists) Gmail.Users.Labels.create({ name: 'Smart Mail', labelListVisibility: 'labelShow', messageListVisibility: 'show' }, 'me');
    existing = Gmail.Users.Labels.create({ name: full, labelListVisibility: 'labelShow', messageListVisibility: 'show' }, 'me');
  }
  props.setProperty(key, existing.id);
  return existing.id;
}

// Adds the ids of new incoming mail since change number 'start' to 'ids' (skipping known ones).
// Returns the newest change number, or '' if history can't be used (no start, or too old).
function newMailFromHistory_(start, known, ids) {
  if (!start) return '';
  var skip = ['SENT', 'DRAFT', 'CHAT', 'TRASH'];
  var pageToken = '', latest = '';
  try {
    for (var pages = 0; pages < 5; pages++) {
      var opts = { startHistoryId: start, historyTypes: ['messageAdded'], maxResults: 500 };
      if (pageToken) opts.pageToken = pageToken;
      var r = Gmail.Users.History.list('me', opts);
      latest = String(r.historyId || latest || start);
      (r.history || []).forEach(function (h) {
        (h.messagesAdded || []).forEach(function (a) {
          var m = a.message || {};
          var outgoing = (m.labelIds || []).some(function (l) { return skip.indexOf(l) !== -1; });
          if (m.id && !outgoing && !known[m.id]) { known[m.id] = true; ids.push(m.id); }
        });
      });
      pageToken = r.nextPageToken;
      if (!pageToken) break;
    }
  } catch (e) {
    return ''; // usually "start is too old": fall back to search
  }
  return latest;
}

// fast === true: called by the app's live check, so the slow extras (digest, smart cards) wait for the timer.
function sortNewMail(fast) {
  fast = fast === true;
  // A friend's copy stops here if the admin blocked or removed it.
  try { if (memberBlocked_()) return 0; } catch (e) { /* never stop sorting over a check-in error */ }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(fast ? 3000 : 1000)) return -1; // another run is still going
  try {
    var props = PropertiesService.getScriptProperties();
    var lastRun = Number(props.getProperty('LAST_RUN') || 0);
    var startedAt = Math.floor(Date.now() / 1000);
    var query = '-in:sent -in:drafts -in:chats -in:trash ' + (lastRun ? 'after:' + (lastRun - 2 * 86400) : 'newer_than:60d');

    var known = {};
    readMail_().forEach(function (m) { known[m.id] = true; });
    var corrections = readCorrections_();

    var ids = [];
    // History lists brand-new mail the moment it arrives (search can lag behind by a minute or more).
    var histStart = props.getProperty('HIST_ID') || '';
    var histNow = newMailFromHistory_(histStart, known, ids);
    if (!histNow) histNow = String(Gmail.Users.getProfile('me').historyId || ''); // first run, or too old: search alone
    // Search is the safety net. Spam too, so no mail goes missing.
    var page = Gmail.Users.Messages.list('me', { q: query, maxResults: 100, includeSpamTrash: true });
    (page.messages || []).forEach(function (m) { if (!known[m.id]) { known[m.id] = true; ids.push(m.id); } });

    var added = [];
    ids.forEach(function (id) {
      var msg;
      try { msg = Gmail.Users.Messages.get('me', id, { format: 'full' }); }
      catch (e) { return; } // deleted before we could read it: skip it, don't stop sorting
      var email = toEmail_(msg);
      var result = classifyEmail(email, corrections);
      var inSpam = (msg.labelIds || []).indexOf('SPAM') !== -1;
      if (inSpam) result = { section: 'Junk', reason: 'Gmail put this in Spam. Move it if it is not junk.' };
      var key = SECTION_KEYS[result.section] || 'other';
      var fromName = (email.from.split('<')[0] || email.from).replace(/"/g, '').trim();
      var address = ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(email.from) || [email.from])[0]).toLowerCase();

      // OTP codes in the subject are hidden before anything is saved.
      var subject = email.subject || '(no subject)';
      if (key === 'otp') subject = maskCodes_(subject);

      // Courses and People mail: a deadline when a word points at a date ("submit by 23 Dec").
      // The card column then says "checked", so the backfill in Cards.js skips it.
      var checks = key === 'academics' || key === 'personal', due = null;
      if (checks) { try { due = findDeadline(email, key); } catch (e) { due = null; } }

      var change = { addLabelIds: [labelId_(result.section)], removeLabelIds: [] };
      if (key === 'junk') change.removeLabelIds.push('INBOX'); // archive, never delete
      Gmail.Users.Messages.modify(change, 'me', id);

      added.push({
        id: id,
        threadId: msg.threadId,
        date: email.date,
        fromName: fromName || address,
        from: address,
        subject: subject,
        // OTP codes are never stored here; the OTP section fetches them live.
        snippet: key === 'otp' ? 'Code hidden. Open the OTP section to see it.' : (msg.snippet || '').slice(0, 300),
        section: key,
        reason: result.reason,
        read: (msg.labelIds || []).indexOf('UNREAD') === -1,
        starred: (msg.labelIds || []).indexOf('STARRED') !== -1,
        pinned: false,
        deadline: due ? due.iso : '',
        deadlineLabel: due ? due.label : '',
        card: checks ? checkedCard_() : ''
      });
      log_('Sorted "' + subject + '" from ' + address + ' into ' + result.section +
        (key === 'junk' ? ' (archived, not deleted)' : '') + '. Why: ' + result.reason);
    });

    addMail_(added);
    props.setProperty('LAST_RUN', String(startedAt));
    if (histNow) props.setProperty('HIST_ID', histNow);
    // Stars and read/unread changed in Gmail (or on another device) show up here too.
    // (With new mail in a live check, this waits for the next check: sorting itself changes Gmail, so one follows at once.)
    if (!(fast && added.length)) { try { syncFlags_(); } catch (e) { /* never stop sorting over this */ } }
    // Phone / laptop notifications (only if you turned them on).
    try { notifyNewMail_(added); } catch (e) { log_('Notification failed: ' + e.message); }
    if (!fast) {
      try { movePeopleToPersonal_(); } catch (e) { log_('Personal upgrade paused: ' + e.message); }
      try { maybeDigest_(); } catch (e) { log_('Digest failed: ' + e.message); }
      // Smart cards for new Opportunities (free pattern rules).
      try { makeMissingCards_(8); } catch (e) { log_('Smart cards paused: ' + e.message); }
    }
    return added.length;
  } finally {
    lock.releaseLock();
  }
}

// One time: mail from real people that was sorted into Other before the Personal section existed.
function movePeopleToPersonal_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('PERSONAL_DONE')) return;
  var corrections = readCorrections_(), moved = 0;
  readMail_().forEach(function (m) {
    if (m.section !== 'other' || /^You (corrected|moved)/.test(String(m.reason))) return;
    var r = classifyEmail({ subject: m.subject, from: (m.fromName || '') + ' <' + m.from + '>', body: m.snippet }, corrections);
    if (r.section !== 'Personal') return;
    Gmail.Users.Messages.modify({ addLabelIds: [labelId_('Personal')], removeLabelIds: [labelId_('Other')] }, 'me', m.id);
    m.section = 'personal'; m.reason = r.reason;
    updateMail_(m);
    moved++;
  });
  props.setProperty('PERSONAL_DONE', '1');
  if (moved) log_('Moved ' + moved + ' emails from people into the new Personal section.');
}

// Copies stars and read/unread from Gmail into the sheet, for mail it already sorted.
function gmailIds_(q) {
  var r = Gmail.Users.Messages.list('me', { q: q, maxResults: 500, includeSpamTrash: true });
  if (r.nextPageToken) return null; // too many to be sure: skip this check
  var set = {};
  (r.messages || []).forEach(function (m) { set[m.id] = true; });
  return set;
}
function syncFlags_() {
  var starred = gmailIds_('is:starred');
  var unread = gmailIds_('is:unread newer_than:90d');
  var cutoff = Date.now() - 89 * 24 * 3600 * 1000;
  var rows = readMail_(), sheet = tab_('Mail'), changed = false;
  var cols = rows.map(function (m) {
    var s = starred ? !!starred[m.id] : m.starred;
    var r = unread && new Date(m.date).getTime() > cutoff ? !unread[m.id] : m.read;
    if (s !== m.starred || r !== m.read) changed = true;
    return [r, s];
  });
  if (changed && rows.length) sheet.getRange(2, 10, rows.length, 2).setValues(cols); // columns: read, starred
}

// "Your code is 482913" -> "Your code is ••••••"
// maskCodes_ (hiding codes in OTP subjects) is in backend/Secrets.js, shared with the browser.
