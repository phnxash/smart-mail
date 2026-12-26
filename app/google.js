// Smart Mail - "Sign in with Google".
// Your browser talks straight to Gmail with a short-lived Google key (about 1 hour).
// Your password is only ever typed on Google's own page. No server stores your mail.
// It never deletes mail: Junk is only archived (taken out of the inbox).
(function () {
  'use strict';

  var CLIENT_ID = '150624307082-0bmtpuilljr0308o0t4cas13sltsn3ph.apps.googleusercontent.com';
  var SCOPE = 'https://www.googleapis.com/auth/gmail.modify';
  var ADMIN_URL = 'https://script.google.com/macros/s/AKfycbxjG-lirkXOu2w1M6i-frMHbc-Crvb1eRKs48-oMgTTbK9F3IhC87xgG9gFcnkFmf6Z/exec';
  var GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/';
  // The free Cloudflare server (worker/, docs/backend-design.md) keeps the members list, admin and counts. On the
  // app's own addresses these requests go to /api/ on the same site (Render passes them on; the Google key goes in a
  // header). The AI requests (Mail Assistant, writing help) still go to the Apps Script server. On localhost
  // (tests, tools/serve.js) everything goes to Apps Script as before.
  var HOST = typeof location !== 'undefined' ? String(location.hostname || '') : '';
  var NEW_SERVER = HOST === 'smart-mail-app-n3nd.onrender.com' || /\.workers\.dev$/.test(HOST);
  var NEW_ACTIONS = ['join', 'ping', 'whoami', 'report', 'stats', 'survey', 'oneClickUnsub', 'announcements', 'members', 'annList', 'audit',
    'reports', 'metrics', 'setMember', 'setRole', 'announce', 'annSave', 'annDelete', 'moveData', 'dateMiss', 'switches', 'setSwitch'];
  var KEEP = 400;
  var SECTION_KEYS = { 'Exams & Academics': 'academics', 'Opportunities': 'opportunities', 'Personal': 'personal', 'OTPs & Codes': 'otp', 'Junk': 'junk', 'Possible scams': 'scam', 'Other': 'other' };
  var KEY_TO_NAME = {};
  Object.keys(SECTION_KEYS).forEach(function (n) { KEY_TO_NAME[SECTION_KEYS[n]] = n; });

  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full */ } }
  function randomHex(bytes) {
    var a = new Uint8Array(bytes);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function qs(o) { return Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); }

  // The newest KEEP emails, and every pinned one however old it is. saved: the mail as saved now, with pins made meanwhile.
  function newest(list, saved) {
    var pins = {};
    saved.forEach(function (m) { if (m.pinned) pins[m.id] = true; });
    return list.sort(function (a, b) { return a.date < b.date ? 1 : -1; }).filter(function (m, i) { return i < KEEP || pins[m.id]; });
  }

  // ---------- Sign in ----------
  // extra: one more permission to ask for, on top of mail (Calendar sync asks for calendars this app makes).
  // A quiet renewal asks for mail only: include_granted_scopes brings back what you already allowed.
  function signIn(silent, extra) {
    var state = randomHex(16);
    sessionStorage.setItem('sm-oauth-state', state);
    if (/^#\/[\w\/-]*$/.test(location.hash)) sessionStorage.setItem('sm-return', location.hash);
    var acct = get('sm-google', null);
    var q = { client_id: CLIENT_ID, redirect_uri: location.origin + '/', response_type: 'token', scope: SCOPE + (extra ? ' ' + extra : ''), state: state, include_granted_scopes: 'true' };
    if (extra && acct && acct.email) q.login_hint = acct.email;
    else if (silent && acct && acct.email) { q.prompt = 'none'; q.login_hint = acct.email; }
    else q.prompt = 'select_account'; // review 2: the picker shows every Google account, not only srmap.edu.in
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + qs(q));
  }

  // Google sends you back here with the key in the address (#access_token=...).
  var result = null;
  (function handleRedirect() {
    var h = location.hash;
    if (!/[#&](access_token|error)=/.test(h)) return;
    var p = {};
    h.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    var expected = sessionStorage.getItem('sm-oauth-state');
    sessionStorage.removeItem('sm-oauth-state');
    var back = sessionStorage.getItem('sm-return') || '#/';
    sessionStorage.removeItem('sm-return');
    history.replaceState(null, '', location.pathname + back);
    if (!expected || p.state !== expected) { result = 'bad-state'; return; } // not started by this app: ignore
    if (p.access_token) {
      set('sm-gtoken', { token: p.access_token, exp: Date.now() + (Number(p.expires_in) || 3600) * 1000 - 60000, scope: p.scope || '' });
      result = 'ok';
    } else {
      result = p.error === 'access_denied' ? 'denied' : 'need-signin';
      localStorage.removeItem('sm-gtoken');
    }
  })();

  function token() {
    var t = get('sm-gtoken', null);
    return t && t.exp > Date.now() ? t.token : null;
  }

  function NeedsSignIn() { var e = new Error('Redirecting to Google'); e.redirecting = true; return e; }

  // The 1-hour key ran out (or Google refused it). Right after the app opens, before you tap or type anything,
  // a new key is fetched straight away, as before: Google sends you back in a second. After that the page never
  // leaves by itself, because you may be writing something: the app is told (GM.onExpired) and shows
  // "Session expired, tap to continue". It signs in again only when you tap that (B7).
  var touched = false, expiredNow = false;
  if (window.addEventListener) ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { touched = true; }, true); });
  function tell(name, a, b) { var g = window.GM; if (g && typeof g[name] === 'function') try { return g[name](a, b); } catch (e) { /* app not ready */ } }
  function expired() {
    if (!touched && !tell('busy')) { signIn(true); return NeedsSignIn(); }
    var e = new Error('Your Google sign-in has expired. Tap “Session expired” at the top to continue.');
    e.expired = true;
    if (!expiredNow) { expiredNow = true; tell('onExpired'); }
    return e;
  }
  // A key again (say, signed in again in another tab): the app hides its note.
  function keyOk() { if (expiredNow) { expiredNow = false; tell('onRenewed'); } }
  // Errors that stop a whole check, instead of skipping one email.
  function stops(e) { return !!(e && (e.redirecting || e.expired)); }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Google lets one person use 6,000 units a minute, and a full email costs 60. So Smart Mail reads at most
  // READS full emails a minute (4,200 units), which leaves room for labels, searches and what you do yourself.
  // The first check of a new account can need 400: the newest come first, the rest over the next few minutes.
  // The first round of a new account is smaller (FIRST), so the newest mail is on screen soon.
  var READS = 70, FIRST = 40, MINUTE = 60 * 1000, reads = [];
  // Google also limits all Smart Mail users together. When it says "too many", this device leaves it alone for a
  // while: about 1 minute, then 2, 4 and 8, plus a random part, so phones do not all come back in the same second.
  var busyUntil = 0, busyCount = 0;
  function holdFor(n) { return Math.min(8, Math.pow(2, n - 1)) * MINUTE * (1 + Math.random() / 2); }
  function leaveAlone() {
    if (Date.now() < busyUntil) return; // several calls at once were refused: that is one time, not many
    busyUntil = Date.now() + holdFor(++busyCount);
    tell('onBusy');
  }
  function busyNow() { return Date.now() < busyUntil; }
  function busyError() { var e = new Error('Gmail is busy. Still loading your mail.'); e.status = 429; e.over = true; return e; }
  function room() {
    var now = Date.now();
    if (busyNow()) return 0;
    reads = reads.filter(function (t) { return now - t < MINUTE; });
    return READS - reads.length;
  }
  function readFull(id) { reads.push(Date.now()); return gfetch('messages/' + id + '?format=full'); }
  // Google says "too many requests" with a 429, or with a 403 that names the rate limit.
  function overLimit(status, j) {
    if (status === 429) return true;
    var e = (j && j.error) || {}, why = ((e.errors || [])[0] || {}).reason || '';
    return status === 403 && (/^(userRateLimitExceeded|rateLimitExceeded|quotaExceeded)$/.test(why) || /rate limit|quota exceeded/i.test(e.message || ''));
  }

  // A Gmail call. "Too many requests" or "busy" (503): waits a moment (longer each time, plus a random part) and tries again.
  function gfetch(path, opts, tries) {
    var t = token();
    if (!t) return Promise.reject(expired());
    keyOk();
    opts = opts || {};
    tries = tries || 0;
    var headers = { Authorization: 'Bearer ' + t };
    if (opts.body) headers['Content-Type'] = 'application/json';
    return fetch(GMAIL + path, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        if (r.status === 401) { localStorage.removeItem('sm-gtoken'); throw expired(); }
        return r.json().catch(function (x) { if (r.ok) throw x; return null; }).then(function (j) {
          if (r.ok) return j;
          var over = overLimit(r.status, j);
          if ((over || r.status === 503) && tries < 3 && (!busyNow() || opts.method)) return wait((1 + Math.random()) * 1500 * Math.pow(2, tries)).then(function () { return gfetch(path, opts, tries + 1); });
          var e = new Error(over ? 'Gmail is busy. Try again in a minute.' : (j && j.error && j.error.message) || 'Gmail error ' + r.status);
          e.status = r.status; e.over = over;
          if (over) leaveAlone();
          throw e;
        });
      });
  }

  // A Google Calendar call (Calendar sync, only once you turned it on). Gives back { status, data } so the sync
  // can explain a refusal; a key that ran out is handled like a Gmail call.
  function calendar(method, path, body) {
    var t = token();
    if (!t) return Promise.reject(expired());
    keyOk();
    var headers = { Authorization: 'Bearer ' + t };
    if (body) headers['Content-Type'] = 'application/json';
    return fetch('https://www.googleapis.com/calendar/v3/' + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.status === 401) { localStorage.removeItem('sm-gtoken'); throw expired(); }
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, data: j || {} }; });
      });
  }
  function hasCalendar() {
    var t = get('sm-gtoken', null);
    return !!(t && t.exp > Date.now() && window.SMGcal && SMGcal.hasScope(t.scope));
  }

  // Sends a whole email message (already built) with Gmail's upload address.
  function gupload(raw, threadId) {
    var t = token();
    if (!t) return Promise.reject(expired());
    keyOk();
    var up = window.SMMime.uploadRequest(raw, threadId);
    return fetch('https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?' + up.query,
      { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': up.contentType }, body: up.body })
      .then(function (r) {
        if (r.status === 401) { localStorage.removeItem('sm-gtoken'); throw expired(); }
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(window.SMMime.explainError(r.status, j && j.error && j.error.message)); e.status = r.status; throw e; }
          return j;
        });
      });
  }

  // Runs fn on every item, a few at a time. One that fails gives null, except when the sign-in ran out:
  // then the rest is not asked for, and the whole run fails, so nothing is counted as done.
  function pool(items, n, fn) {
    var out = new Array(items.length), i = 0, stop = null;
    function next() {
      if (i >= items.length || stop) return Promise.resolve();
      var k = i++;
      return Promise.resolve(fn(items[k])).then(function (v) { out[k] = v; }, function (e) { out[k] = null; if (stops(e)) stop = e; }).then(next);
    }
    var workers = [];
    for (var w = 0; w < Math.min(n, items.length); w++) workers.push(next());
    return Promise.all(workers).then(function () { if (stop) throw stop; return out; });
  }

  // ---------- Reading an email ----------
  function header(msg, name) {
    var hs = (msg.payload && msg.payload.headers) || [];
    for (var i = 0; i < hs.length; i++) if (hs[i].name.toLowerCase() === name.toLowerCase()) return hs[i].value;
    return '';
  }
  function decode(data) {
    try {
      var s = String(data).replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '');
      while (s.length % 4) s += '=';
      var bin = atob(s), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(bytes);
    } catch (e) { return ''; }
  }
  function bodyText(part) {
    if (!part) return '';
    if (part.mimeType === 'text/plain' && part.body && part.body.data) return decode(part.body.data);
    var html = '';
    var parts = part.parts || [];
    for (var i = 0; i < parts.length; i++) {
      var inner = bodyText(parts[i]);
      if (inner && parts[i].mimeType === 'text/plain') return inner;
      if (inner && !html) html = inner;
    }
    if (!html && part.mimeType === 'text/html' && part.body && part.body.data) {
      html = decode(part.body.data).replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
    }
    return html;
  }
  function links(part, out) {
    out = out || [];
    if (!part) return out;
    if (part.mimeType === 'text/html' && part.body && part.body.data) {
      var re = /href\s*=\s*["']([^"']+)["']/gi, m, html = decode(part.body.data);
      while ((m = re.exec(html)) && out.length < 40) {
        var url = m[1].replace(/&amp;/g, '&');
        if (/^https?:\/\//i.test(url) && out.indexOf(url) === -1 && !/unsubscribe/i.test(url)) out.push(url);
      }
    }
    (part.parts || []).forEach(function (p) { links(p, out); });
    return out;
  }
  function unescapeHtml(s) {
    return String(s || '').replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
      .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  }
  // The same code-hiding rules as the server (backend/Secrets.js, copied into rules.js).
  function maskCodes(text) { return window.SMRules.maskCodes(text); }

  // ---------- Saved data (only in this browser) ----------
  function data() {
    var acct = get('sm-google', {}) || {};
    var d = get('sm-g-data', null);
    if (!d || d.email !== acct.email) d = { email: acct.email || '', mail: [], log: [], corrections: {}, labels: {}, lastSync: 0 };
    return d;
  }
  function save(d) { set('sm-g-data', d); }
  // The log uses the names on screen; the Gmail labels keep their own names.
  var SHOWN = { 'Exams & Academics': 'Courses', 'Personal': 'People', 'OTPs & Codes': 'OTPs & passwords', 'Other': 'Everything else' };
  function shown(name) { return SHOWN[name] || name; }
  function log(d, text) { d.log.unshift({ at: new Date().toISOString(), text: text }); d.log = d.log.slice(0, 300); }

  var otpCodes = {}; // OTP codes stay in memory only, never saved.

  function ensureAccount() {
    var acct = get('sm-google', null);
    if (acct && acct.email) return Promise.resolve(acct);
    return gfetch('profile').then(function (p) {
      acct = { email: String(p.emailAddress || '').toLowerCase() };
      set('sm-google', acct);
      return acct;
    });
  }

  // Makes the "Smart Mail/..." labels once.
  function ensureLabels(d) {
    var names = Object.keys(SECTION_KEYS);
    if (names.every(function (n) { return d.labels[n]; })) return Promise.resolve();
    return gfetch('labels').then(function (r) {
      var have = {};
      (r.labels || []).forEach(function (l) { have[l.name] = l.id; });
      var chain = Promise.resolve();
      if (!have['Smart Mail']) chain = chain.then(function () { return gfetch('labels', { method: 'POST', body: { name: 'Smart Mail', labelListVisibility: 'labelShow', messageListVisibility: 'show' } }); }).catch(function () {});
      names.forEach(function (n) {
        var full = 'Smart Mail/' + n;
        if (have[full]) { d.labels[n] = have[full]; return; }
        chain = chain.then(function () {
          return gfetch('labels', { method: 'POST', body: { name: full, labelListVisibility: 'labelShow', messageListVisibility: 'show' } })
            .then(function (l) { d.labels[n] = l.id; });
        });
      });
      return chain;
    });
  }

  // An email as the sorting rules read it, and the section they give it.
  // Names of the attached files, so search can find them. Pictures inside the text do not count.
  function fileList(msg) {
    var out = [];
    (function walk(part) {
      if (!part) return;
      if (part.filename && !(/^image\//.test(part.mimeType || '') && (part.headers || []).some(function (h) { return /^content-id$/i.test(h.name); }))) out.push(String(part.filename).slice(0, 120));
      (part.parts || []).forEach(walk);
    })(msg.payload);
    return out.slice(0, 10);
  }
  function readEmail(d, msg) {
    var email = { from: header(msg, 'From'), subject: header(msg, 'Subject'), date: new Date(Number(msg.internalDate)),
      hasUnsubscribe: !!header(msg, 'List-Unsubscribe'), isList: !!header(msg, 'List-Id') || /bulk|list|junk/i.test(header(msg, 'Precedence') || '') };
    email.body = bodyText(msg.payload) || msg.snippet || '';
    if (d.email && window.SMRules.setCollegeDomain) window.SMRules.setCollegeDomain(d.email);
    return email;
  }
  function sectionFor(d, msg, email) {
    if ((msg.labelIds || []).indexOf('SPAM') !== -1) return { section: 'Junk', reason: 'Gmail put this in Spam. Move it if it is not junk.' };
    return window.SMRules.classifyEmail(email, d.corrections);
  }

  function sortOne(d, msg) {
    var email = readEmail(d, msg), r = sectionFor(d, msg, email);
    var key = SECTION_KEYS[r.section] || 'other';
    var fromName = (email.from.split('<')[0] || email.from).replace(/"/g, '').trim();
    var address = ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(email.from) || [email.from])[0]).toLowerCase();
    var subject = email.subject || '(no subject)';
    if (key === 'otp') {
      var code = window.SMRules.findOtpCode(email.subject, email.body);
      if (code) otpCodes[msg.id] = code;
      subject = maskCodes(subject);
    }
    var m = {
      id: msg.id, threadId: msg.threadId, date: email.date.toISOString(), fromName: fromName || address, from: address,
      subject: subject, snippet: key === 'otp' ? 'Code hidden. Open the OTP section to see it.' : window.SMRules.hidePasswords(unescapeHtml(msg.snippet)).slice(0, 300),
      section: key, reason: r.reason, sorted: window.SMRules.SORT_RULES, read: (msg.labelIds || []).indexOf('UNREAD') === -1,
      starred: (msg.labelIds || []).indexOf('STARRED') !== -1, pinned: false, deadline: '', deadlineLabel: '', card: ''
    };
    if (key === 'opportunities') {
      var card = null;
      try { card = window.SMRules.extractCardFree({ subject: email.subject, fromName: m.fromName, from: address, body: email.body, links: links(msg.payload), date: email.date }); } catch (e) { card = null; }
      if (card) { m.card = JSON.stringify(card); setCardDate(m, card); }
      else m.card = window.SMRules.checkedCard();
    } else if (key === 'academics' || key === 'personal') {
      // A deadline when a word points at a date ("submit by 23 Dec"); the card column says "checked".
      var due = null;
      try { due = window.SMRules.findDeadline({ subject: email.subject, body: email.body, date: email.date }, key); } catch (e) { due = null; }
      if (due) { m.deadline = due.iso; m.deadlineLabel = due.label; m.deadlineSure = !!due.sure; m.deadlineQuote = due.quote || ''; }
      m.card = window.SMRules.checkedCard();
    }
    if (key !== 'otp' && key !== 'junk' && key !== 'scam') m.change = changeOf(email);
    var files = key === 'otp' ? [] : fileList(msg);
    if (files.length) m.files = files;
    log(d, 'Sorted "' + subject + '" from ' + address + ' into ' + shown(r.section) + (key === 'junk' ? ' (archived, not deleted)' : '') + '. Why: ' + r.reason);
    var change = { addLabelIds: d.labels[r.section] ? [d.labels[r.section]] : [], removeLabelIds: key === 'junk' ? ['INBOX'] : [] };
    if (!change.addLabelIds.length && !change.removeLabelIds.length) return m;
    // Show the mail right away; the Gmail label is added in the background.
    gfetch('messages/' + msg.id + '/modify', { method: 'POST', body: change }).catch(function () {});
    return m;
  }

  // Stars and read/unread changed in Gmail (or on another device) show up here too.
  function gmailIds(q) {
    return gfetch('messages?includeSpamTrash=true&maxResults=500&q=' + encodeURIComponent(q)).then(function (r) {
      if (r.nextPageToken) return null; // too many to be sure: skip
      var set = {};
      (r.messages || []).forEach(function (m) { set[m.id] = true; });
      return set;
    });
  }
  function flagLists() { return Promise.all([gmailIds('is:starred'), gmailIds('is:unread newer_than:90d')]); }
  function syncFlags(d, pre) {
    return (pre || flagLists()).then(function (x) {
      var starred = x[0], unread = x[1], cutoff = Date.now() - 89 * 24 * 3600 * 1000, changed = false;
      d.mail.forEach(function (m) {
        var s = starred ? !!starred[m.id] : m.starred;
        var r = unread && new Date(m.date).getTime() > cutoff ? !unread[m.id] : m.read;
        if (s !== m.starred || r !== m.read) { m.starred = s; m.read = r; changed = true; }
      });
      if (!changed) return;
      // Saved onto what is there now, so a move made meanwhile is kept.
      var fresh = data(), by = {};
      d.mail.forEach(function (m) { by[m.id] = m; });
      fresh.mail.forEach(function (m) { var s = by[m.id]; if (s) { m.starred = s.starred; m.read = s.read; } });
      save(fresh);
    });
  }

  // "Postponed from 20 Dec", "Reminder", "Cancelled": lets Today show one item per deadline (app/deadlines.js).
  function changeOf(email) {
    try { return window.SMRules.findChange({ subject: email.subject, body: email.body, date: email.date }) || null; } catch (e) { return null; }
  }

  // An Opportunities card's date: registration closes, else the event starts.
  function setCardDate(m, card) {
    var dl = card.deadline_iso ? new Date(card.deadline_iso) : null, st = card.event_start_iso ? new Date(card.event_start_iso) : null;
    if (dl && !isNaN(dl)) { m.deadline = dl.toISOString(); m.deadlineLabel = 'Registration closes'; m.deadlineSure = !!card.deadline_sure; m.deadlineQuote = card.deadline_quote || ''; }
    else if (st && !isNaN(st)) { m.deadline = st.toISOString(); m.deadlineLabel = 'Event'; m.deadlineSure = !!card.start_sure; m.deadlineQuote = card.start_quote || ''; }
  }

  // Smart cards and deadlines for mail that has none yet, or that older rules read (see CARD_RULES in
  // Extract.js): 10 per check, newest first. The new reading replaces the old dates, which stay until then.
  // Mail that older sorting rules sorted (SORT_RULES in Rules.js) is sorted again in the same go, except mail you
  // moved yourself, and Junk and codes, which stay where they are.
  // An email deleted in Gmail is marked checked too, so it is not asked for again.
  function needsCard(m) { return (m.section === 'opportunities' || m.section === 'academics' || m.section === 'personal') && !window.SMRules.cardCurrent(m.card); }
  // Scams that older rules put in Junk are read again too: they have their own section now.
  function needsSort(m) { return (m.section !== 'junk' || /^Looks like a scam/.test(String(m.reason))) && m.section !== 'otp' && m.sorted !== window.SMRules.SORT_RULES && !/^You (corrected|moved)/.test(String(m.reason)); }
  function backfillCards(d) {
    var todo = d.mail.filter(function (m) {
      return needsCard(m) || needsSort(m);
    }).slice(0, Math.max(0, Math.min(10, room())));
    if (!todo.length) return Promise.resolve();
    return pool(todo, 4, function (m) {
      return readFull(m.id).then(function (msg) {
        var email = readEmail(d, msg), section = m.section, r = needsSort(m) && email.from ? sectionFor(d, msg, email) : null;
        if (r) section = SECTION_KEYS[r.section] || 'other';
        var out = { id: m.id, section: m.section, to: section, reason: r ? r.reason : m.reason, card: window.SMRules.checkedCard(), deadline: '', deadlineLabel: '', change: changeOf(email), files: section === 'otp' ? [] : fileList(msg) };
        try {
          if (section === 'opportunities') {
            var card = window.SMRules.extractCardFree({ subject: email.subject, fromName: m.fromName, from: m.from, body: email.body, links: links(msg.payload), date: email.date });
            if (card) { out.card = JSON.stringify(card); setCardDate(out, card); }
          } else {
            var due = window.SMRules.findDeadline(email, section); // null for sections without dates
            if (due) { out.deadline = due.iso; out.deadlineLabel = due.label; out.deadlineSure = !!due.sure; out.deadlineQuote = due.quote || ''; }
          }
        } catch (e) { /* checked: nothing found */ }
        return out;
      }, function (e) {
        if (e && e.status === 404) return { id: m.id, section: m.section, to: m.section, reason: m.reason, card: window.SMRules.keptCard(m.card), keep: true }; // keeps its card and dates
        throw e; // offline or signed out: try again next check
      });
    }).then(function (found) {
      var byId = {};
      found.forEach(function (f) { if (f) byId[f.id] = f; });
      var fresh = data(), changed = false;
      fresh.mail.forEach(function (m) {
        var f = byId[m.id];
        if (!f || m.section !== f.section || !(needsCard(m) || needsSort(m))) return; // moved meanwhile: read again later
        m.sorted = window.SMRules.SORT_RULES;
        if (f.files && f.files.length) m.files = f.files;
        if (f.to !== m.section) moveSorted(fresh, m, f);
        m.snippet = m.section === 'otp' ? 'Code hidden. Open the OTP section to see it.' : window.SMRules.hidePasswords(m.snippet);
        m.card = f.card;
        if (!f.keep) { m.deadline = f.deadline; m.deadlineLabel = f.deadlineLabel; m.change = f.change; m.deadlineSure = f.deadlineSure; m.deadlineQuote = f.deadlineQuote; }
        changed = true;
      });
      if (changed) save(fresh);
    });
  }

  // The new rules put this email in another section: here, and its label in Gmail. Nothing leaves the inbox.
  function moveSorted(d, m, f) {
    var was = d.labels[KEY_TO_NAME[m.section]], now = d.labels[KEY_TO_NAME[f.to]];
    m.section = f.to; m.reason = f.reason;
    if (f.to === 'otp') m.subject = maskCodes(m.subject);
    if (now) gfetch('messages/' + m.id + '/modify', { method: 'POST', body: { addLabelIds: [now], removeLabelIds: was ? [was] : [] } }).catch(function () {});
  }

  // One time: mail from real people that was sorted into Other before the Personal section existed.
  function movePeople(d) {
    if (d.personalDone) return Promise.resolve();
    var jobs = [];
    d.mail.forEach(function (m) {
      if (m.section !== 'other' || /^You (corrected|moved)/.test(String(m.reason))) return;
      if (d.email && window.SMRules.setCollegeDomain) window.SMRules.setCollegeDomain(d.email);
      var r = window.SMRules.classifyEmail({ subject: m.subject, from: (m.fromName || '') + ' <' + m.from + '>', body: m.snippet }, d.corrections);
      if (r.section !== 'Personal') return;
      m.section = 'personal'; m.reason = r.reason;
      if (d.labels.Personal) jobs.push(gfetch('messages/' + m.id + '/modify', { method: 'POST', body: { addLabelIds: [d.labels.Personal], removeLabelIds: d.labels.Other ? [d.labels.Other] : [] } }).catch(function () {}));
    });
    d.personalDone = true;
    save(d);
    return Promise.all(jobs);
  }

  // New mail from Gmail's change history. Unlike search, it lists an email the moment it
  // arrives. Returns the ids and the newest change number, or null if it can't be used
  // (first run, or the saved number is too old), and then search alone is used.
  var SKIP_LABELS = ['SENT', 'DRAFT', 'CHAT', 'TRASH'];
  function historyIds(d) {
    if (!d.histId) return Promise.resolve(null);
    var ids = [], pages = 0;
    function page(tokenP) {
      var path = 'history?historyTypes=messageAdded&maxResults=500&startHistoryId=' + encodeURIComponent(d.histId) +
        (tokenP ? '&pageToken=' + encodeURIComponent(tokenP) : '');
      return gfetch(path).then(function (r) {
        (r.history || []).forEach(function (h) {
          (h.messagesAdded || []).forEach(function (a) {
            var m = a.message || {};
            var skip = (m.labelIds || []).some(function (l) { return SKIP_LABELS.indexOf(l) !== -1; });
            if (m.id && !skip && ids.indexOf(m.id) === -1) ids.push(m.id);
          });
        });
        if (r.nextPageToken && ++pages < 5) return page(r.nextPageToken);
        return { ids: ids, histId: String(r.historyId || d.histId) };
      });
    }
    return page('').catch(function (e) { if (stops(e)) throw e; return null; });
  }

  // The ids a search finds, page by page, up to max (B8: the first check used to stop at 50).
  function searchIds(q, max) {
    var ids = [];
    function page(tok) {
      return gfetch('messages?includeSpamTrash=true&maxResults=' + Math.min(500, max - ids.length) + '&q=' + encodeURIComponent(q) +
        (tok ? '&pageToken=' + encodeURIComponent(tok) : '')).then(function (r) {
        (r.messages || []).forEach(function (m) { if (ids.length < max) ids.push(m.id); });
        return r.nextPageToken && ids.length < max ? page(r.nextPageToken) : ids;
      });
    }
    return page('');
  }

  // An email Gmail would not give (say, it was busy) is tried again at the next checks, even after the
  // check moved on. After RETRY_MAX tries it is left out, and the activity log says so (B8).
  // Emails that wait only because of Google's limit are on the same list, and waiting never counts as a try.
  var RETRY_MAX = 8;
  // Go on with the waiting ones when there is room for a good handful (or for all that are left).
  function stillWaiting() { return (data().retry || []).some(function (r) { return !r.tries; }); }
  function moreToRead() {
    var left = (data().retry || []).filter(function (r) { return !r.tries; }).length;
    return left > 0 && room() >= Math.min(20, left);
  }

  // Checks Gmail for mail it has not sorted yet.
  var syncing = null;
  function sync() {
    if (syncing) return syncing;
    if (busyNow()) return Promise.reject(busyError());
    var d, flagsP, failed = [], later = [];
    syncing = ensureAccount().then(function () {
      d = data();
      return ensureLabels(d).catch(function () {});
    }).then(function () {
      var started = Date.now();
      flagsP = flagLists(); // asked at the same time as new mail, to save time
      flagsP.catch(function () {});
      var q = '-in:sent -in:drafts -in:chats -in:trash ' + (d.lastSync ? 'after:' + (Math.floor(d.lastSync / 1000) - 2 * 86400) : 'newer_than:30d');
      // History finds brand-new mail at once; search is the safety net (and the first run).
      // On the first run, remember the change number from before the search, so nothing in between is missed.
      var startP = d.histId ? Promise.resolve(null) : gfetch('profile').then(function (p) { return String(p.historyId || ''); }, function () { return null; });
      return startP.then(function (startHid) {
        return Promise.all([historyIds(d), searchIds(q, KEEP)]).then(function (x) {
          var hist = x[0];
          d.histId = hist ? hist.histId : startHid;
          var known = {}, ids = [];
          d.mail.forEach(function (m) { known[m.id] = true; });
          (hist ? hist.ids : []).concat(x[1], (d.retry || []).map(function (r) { return r.id; })).forEach(function (id) {
            if (id && !known[id]) { known[id] = true; ids.push(id); }
          });
          var count = 0, all = ids.length, full = false;
          later = ids.splice(Math.max(0, Math.min(room(), d.lastSync ? READS : FIRST))); // newest first, so these are the oldest
          function step(v) { tell('onProgress', ++count, all); return v; }
          return pool(ids, 6, function (id) {
            if (full) { later.push(id); return null; } // Google said stop: the rest wait too
            return readFull(id).then(function (msg) { busyCount = 0; return step(sortOne(d, msg)); }, function (e) {
              if (stops(e)) throw e;
              if (e && e.over) { full = true; later.push(id); return null; } // gfetch has already set how long to wait
              step();
              if (!(e && e.status === 404)) failed.push(id); // 404: deleted in Gmail, nothing to get
              return null;
            });
          });
        });
      }).then(function (added) {
        added = added.filter(Boolean);
        d.mail = newest(added.concat(d.mail), data().mail);
        d.lastSync = started;
        var tries = {};
        (d.retry || []).forEach(function (r) { tries[r.id] = r.tries || 0; });
        if (later.length) tell('onWaiting', later.length);
        d.retry = later.map(function (id) { return { id: id, tries: tries[id] || 0 }; });
        failed.forEach(function (id) {
          var n = (tries[id] || 0) + 1;
          if (n < RETRY_MAX) d.retry.push({ id: id, tries: n });
          else log(d, 'An email could not be read from Gmail after ' + n + ' tries, so Smart Mail left it out. It is still in your Gmail.');
        });
        // Keep stars, reads and moves made while this check was running (and a sender's rule made with a move).
        var fresh = {}, now = data();
        now.mail.forEach(function (m) { fresh[m.id] = m; });
        d.mail.forEach(function (m) { var f = fresh[m.id]; if (f) { m.read = f.read; m.starred = f.starred; m.pinned = f.pinned; m.section = f.section; m.reason = f.reason; m.sorted = f.sorted; m.card = f.card; m.deadline = f.deadline; m.deadlineLabel = f.deadlineLabel; } });
        d.corrections = now.corrections || {};
        var seen = {};
        d.log.concat(now.log).forEach(function (x) { seen[x.at + '|' + x.text] = x; });
        d.log = Object.keys(seen).map(function (k) { return seen[k]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 300);
        save(d);
        return syncFlags(d, flagsP).catch(function (e) { if (stops(e)) throw e; }).then(function () { return movePeople(d); })
          .then(function () { return backfillCards(d).catch(function () {}); }).then(function () { return added.length; });
      });
    });
    var done = function () { syncing = null; };
    syncing.then(done, done);
    return syncing;
  }

  // The newest OTP from the last 10 minutes. The code is never saved.
  function latestOtp(d) {
    var tenMin = 10 * 60 * 1000;
    var m = d.mail.filter(function (x) { return x.section === 'otp' && Date.now() - new Date(x.date).getTime() < tenMin; })[0];
    if (!m) return Promise.resolve(null);
    var have = otpCodes[m.id] ? Promise.resolve(otpCodes[m.id]) : gfetch('messages/' + m.id + '?format=full').then(function (msg) {
      return window.SMRules.findOtpCode(header(msg, 'Subject'), bodyText(msg.payload) || msg.snippet || '');
    });
    return have.then(function (code) {
      if (!code) return null;
      otpCodes[m.id] = code;
      return { id: m.id, code: code, fromName: m.fromName, date: m.date, expiresAt: new Date(new Date(m.date).getTime() + tenMin).toISOString() };
    }, function () { return null; });
  }

  // ---------- Admin control (block / remove) ----------
  function devName() {
    var ua = navigator.userAgent;
    var os = /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : /linux/i.test(ua) ? 'Linux' : 'Device';
    var br = /edg\//i.test(ua) ? 'Edge' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : '';
    return (os + ' ' + br).trim();
  }
  // The server said no before there is a member: 'domain' (not a college account) or 'signups_off' (an admin paused
  // new sign-ups). Asked again after 10 minutes, or when the app is opened again.
  var refused = { why: '', at: 0 };
  function turnedAway(s) { return s === 'blocked' || s === 'removed' || s === 'domain' || s === 'signups_off'; }
  function memberStatus() {
    if (refused.why && Date.now() - refused.at < 10 * 60 * 1000) return Promise.resolve(refused.why);
    var acct = get('sm-google', {}) || {};
    var mem = get('sm-g-member', null);
    if (!mem || mem.email !== acct.email) mem = { email: acct.email, member: randomHex(16), secret: randomHex(32), status: 'new', checked: 0 };
    var wait = mem.status === 'active' ? 30 * 60 * 1000 : 10 * 60 * 1000;
    if (Date.now() - mem.checked < wait) return Promise.resolve(mem.status);
    var action = mem.status === 'new' ? 'join' : 'ping';
    // Sent with the Google key: the server checks with Google who this is, so nobody can
    // sign in (or fake a sign-in) under someone else's email.
    return adminPost({ action: action, member: mem.member, secret: mem.secret, name: acct.email.split('@')[0], device: devName() }).then(function (r) {
      if (r && (r.ok || r.code === 'domain' || r.code === 'signups_off')) refused = { why: r.ok ? '' : r.code, at: Date.now() };
      if (refused.why) return refused.why;
      if (r && r.ok && r.status) {
        mem.aiOff = !!r.aiOff; // the admins' switch: the app says so instead of asking the AI for nothing
        mem.status = r.status === 'unknown' ? 'new' : r.status;
        mem.checked = Date.now();
        mem.announcements = r.announcements || (r.announcement ? [r.announcement] : []);
        mem.announcement = r.announcement || null;
        set('sm-g-member', mem);
      }
      return mem.status;
    }, function () { return refused.why || (mem.status === 'new' ? 'active' : mem.status); });
  }

  // Admin requests go to the admin's server with this person's Google key, which the
  // server checks with Google. Only admins get an answer.
  function adminPost(body, opt) { // opt.signal cancels the request (Stop in the Mail Assistant)
    var t = token();
    if (!t) return Promise.reject(expired());
    keyOk();
    if (NEW_SERVER && NEW_ACTIONS.indexOf(body.action) !== -1) {
      var b = {};
      Object.keys(body).forEach(function (k) { if (k !== 'action' && k !== 'gtoken') b[k] = body[k]; });
      return fetch('/api/' + body.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify(b), signal: opt && opt.signal }).then(function (r) { return r.json(); });
    }
    body.gtoken = t;
    return fetch(ADMIN_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: opt && opt.signal })
      .then(function (r) { return r.json(); });
  }

  // Is this person an admin? Asked again every 10 minutes for admins, every hour for everyone else (the server
  // checks every admin request itself, so this only decides whether the Admin page shows).
  var moving = false;
  function myRole() {
    var acct = get('sm-google', {}) || {};
    var r = get('sm-g-role', null);
    if (r && r.email === acct.email && Date.now() - r.at < (r.role === 'member' && !r.moveNeeded ? 60 : 10) * 60 * 1000) return Promise.resolve(r.role);
    return adminPost({ action: 'whoami' }).then(function (x) {
      if (!(x && x.ok)) return r && r.email === acct.email ? r.role : 'member'; // don't remember a failed check
      // The data has not come over yet, and the old server said this is the main admin: move it now, once, by
      // itself (the old server checks again that it really is the main admin). Remembered until it works.
      var wasOwner = !!x.moveNeeded && !!r && r.email === acct.email && (r.role === 'owner' || !!r.wasOwner);
      set('sm-g-role', { email: acct.email, role: x.role, at: Date.now(), moveNeeded: !!x.moveNeeded, wasOwner: wasOwner });
      if (wasOwner && !moving) {
        moving = true;
        adminPost({ action: 'moveData' }).then(function (m) { if (m && m.ok) { localStorage.removeItem('sm-g-role'); tell('onMoved'); } }, function () {})
          .then(function () { moving = false; });
      }
      return x.role;
    }, function (e) { if (stops(e)) throw e; return r && r.email === acct.email ? r.role : 'member'; });
  }

  // ---------- Moving mail to another category ----------
  // The Gmail label change for a move. Junk is archived (out of the inbox); out of Junk an email
  // goes back to the inbox (and out of Spam).
  function labelChange(from, to, labels) {
    var oldName = KEY_TO_NAME[from] || 'Other', newName = KEY_TO_NAME[to];
    var ch = { addLabelIds: labels[newName] ? [labels[newName]] : [], removeLabelIds: labels[oldName] ? [labels[oldName]] : [] };
    if (to === 'junk') ch.removeLabelIds.push('INBOX');
    if (from === 'junk') { ch.addLabelIds.push('INBOX'); ch.removeLabelIds.push('SPAM'); }
    return ch;
  }
  // Moves emails. Each change is { id, was, now }, a place being { section, reason, card }. The app shows
  // the new places at once; then Gmail's labels change, a few at a time, and an email Gmail would not
  // change goes back to where it was, so the app never shows an email where Gmail does not.
  // Gives the ids Gmail did not change (if the sign-in ran out, the rest were not tried).
  function shift(changes) {
    function put(side, only) {
      var d = data(), by = {};
      changes.forEach(function (c) { if (!only || only[c.id]) by[c.id] = c[side]; });
      d.mail.forEach(function (x) { var s = by[x.id]; if (s) { x.section = s.section; x.reason = s.reason; x.card = s.card; } });
      save(d);
      return d;
    }
    var labels = put('now').labels || {}, done = {};
    return pool(changes, 4, function (c) {
      return gfetch('messages/' + c.id + '/modify', { method: 'POST', body: labelChange(c.was.section, c.now.section, labels) }).then(function () { done[c.id] = true; });
    }).catch(function () {}).then(function () {
      var bad = {}, ids = [];
      changes.forEach(function (c) { if (!done[c.id]) { bad[c.id] = true; ids.push(c.id); } });
      if (ids.length) put('was', bad);
      return ids;
    });
  }
  // The sender's rule as it was before a move.
  function putRule(d, u) { if (u.had) d.corrections[u.sender] = u.rule; else delete d.corrections[u.sender]; }
  // What a move did, kept (in memory, for 10 minutes) so Undo can put it back.
  var undos = {}, UNDO_FOR = 10 * 60 * 1000;
  function keepUndo(u) {
    var id = randomHex(8);
    undos[id] = u;
    Object.keys(undos).forEach(function (k) { if (Date.now() - undos[k].at > UNDO_FOR) delete undos[k]; });
    return id;
  }

  // ---------- The same actions the app uses ----------
  var lastList = 0;
  function call(p) {
    var a = p.action;
    if (a === 'list') {
      var stillBusy = false; // Google said "too many requests": show what is here, and go on later
      return ensureAccount().catch(function (e) { if (!e || !e.over) throw e; stillBusy = true; return null; }).then(function (acct) {
        return acct ? memberStatus() : 'active';
      }).then(function (status) {
        if (turnedAway(status)) return { ok: false, error: 'blocked', status: status };
        var s = Date.now() - lastList > 8000 ? sync().catch(function (e) { if (stops(e)) throw e; stillBusy = stillBusy || !!e.over; return 0; }) : Promise.resolve(0);
        lastList = Date.now();
        return s.then(function () {
          var d = data();
          return Promise.all([latestOtp(d), myRole()]).then(function (x) {
            var role = x[1];
            var mem = get('sm-g-member', {}) || {}, rl = get('sm-g-role', null);
            return { ok: true, mail: d.mail, log: d.log.slice(0, 200), paused: false, otp: x[0], notify: null, devices: 0, digest: null,
              admin: role === 'owner' || role === 'admin', role: role, announcement: mem.announcement || null,
              announcements: mem.announcements || (mem.announcement ? [mem.announcement] : []), google: true, email: d.email, loading: stillBusy || busyNow() || stillWaiting(), aiOff: !!mem.aiOff,
              moveNeeded: !!(rl && rl.moveNeeded) };
          });
        });
      });
    }
    if (a === 'quick') {
      // Turned away (blocked, or not a college account): no mail is read or labelled. Asked again every 10 minutes.
      var was = refused.why || (get('sm-g-member', {}) || {}).status;
      if (turnedAway(was)) {
        return memberStatus().then(function (s) { return turnedAway(s) ? { ok: true, changed: false, hid: '' } : call({ action: 'list' }).then(function (r) { if (r && r.ok) r.changed = true; return r; }); });
      }
      // One tiny Gmail call: has anything changed (new mail, stars, read)? Only then sort and reload.
      if (busyNow()) return Promise.resolve({ ok: true, changed: false, hid: p.hid || '' });
      return gfetch('profile').then(function (pr) {
        var h = String(pr.historyId || '');
        if (p.hid && String(p.hid) === h && !moreToRead()) return { ok: true, changed: false, hid: h };
        // Sort first. If that fails, keep the old change number so the next check tries again
        // (before, the new mail waited until something else changed in Gmail).
        return sync().then(function () {
          lastList = Date.now();
          return call({ action: 'list' }).then(function (r) { if (r && r.ok) { r.changed = true; r.hid = h; } return r; });
        }, function (e) {
          if (stops(e)) throw e;
          return { ok: true, changed: false, hid: p.hid || '' };
        });
      });
    }
    if (a === 'sortNow') return sync().then(function (n) { lastList = Date.now(); return { ok: true, added: n }; });
    if (a === 'flag') {
      if (['read', 'starred', 'pinned'].indexOf(p.field) === -1) return Promise.resolve({ ok: false, error: 'Bad field' });
      var d = data();
      var m = d.mail.filter(function (x) { return x.id === p.id; })[0];
      if (!m) return Promise.resolve({ ok: false, error: 'Email not found' });
      var value = p.value === 'true';
      m[p.field] = value;
      save(d);
      var change = null;
      if (p.field === 'read') change = value ? { removeLabelIds: ['UNREAD'] } : { addLabelIds: ['UNREAD'] };
      if (p.field === 'starred') change = value ? { addLabelIds: ['STARRED'] } : { removeLabelIds: ['STARRED'] };
      if (!change) return Promise.resolve({ ok: true });
      return gfetch('messages/' + m.id + '/modify', { method: 'POST', body: change }).then(function () { return { ok: true }; });
    }
    if (a === 'move') {
      if (!Object.prototype.hasOwnProperty.call(KEY_TO_NAME, p.section)) return Promise.resolve({ ok: false, error: 'Bad section' });
      var dd = data();
      var mm = dd.mail.filter(function (x) { return x.id === p.id; })[0];
      if (!mm) return Promise.resolve({ ok: false, error: 'Email not found' });
      var all = p.scope !== 'one'; // an older app sends no choice: it always meant all mail from the sender
      var toName = KEY_TO_NAME[p.section], fromName = KEY_TO_NAME[mm.section] || 'Other';
      var u = { sender: mm.from, all: all, had: Object.prototype.hasOwnProperty.call(dd.corrections, mm.from), rule: dd.corrections[mm.from], at: Date.now() };
      var why = all ? 'You moved mail from ' + mm.from + ' here' : 'You moved this email here';
      u.changes = dd.mail.filter(function (x) { return (all ? x.from === mm.from : x.id === mm.id) && x.section !== p.section; }).map(function (x) {
        // A card that could not be made for the old category is tried again in the new one.
        return { id: x.id, was: { section: x.section, reason: x.reason, card: x.card }, now: { section: p.section, reason: why, card: /"failed":true/.test(x.card) ? '' : x.card } };
      });
      if (all) { dd.corrections[mm.from] = toName; save(dd); }
      return shift(u.changes).then(function (bad) {
        var moved = u.changes.length - bad.length, d2 = data();
        if (all && bad.length && !moved) putRule(d2, u); // Gmail moved none of them: no rule either
        if (moved || all && !bad.length) {
          log(d2, 'You moved "' + mm.subject + '" from ' + shown(fromName) + ' to ' + shown(toName) + (all ? ', with all mail from ' + mm.from + '. New mail from them will go there too.' : ' (this email only).'));
        }
        if (bad.length) log(d2, bad.length + (bad.length === 1 ? ' email' : ' emails') + ' could not be moved in Gmail, so ' + (bad.length === 1 ? 'it' : 'they') + ' stayed where ' + (bad.length === 1 ? 'it was' : 'they were') + '.');
        save(d2);
        var r = { ok: true, moved: moved, failed: bad.length };
        if (moved || all && !bad.length) {
          u.changes = u.changes.filter(function (c) { return bad.indexOf(c.id) === -1; });
          r.undo = keepUndo(u);
        }
        return r;
      });
    }
    // Undo for a move: each email goes back to where it was (not all to one place), with its Gmail
    // label, and the sender's rule is as it was. Works once.
    if (a === 'moveBack') {
      var ub = undos[p.undo];
      delete undos[p.undo];
      if (!ub || Date.now() - ub.at > UNDO_FOR) return Promise.resolve({ ok: false, error: 'Too late to undo' });
      var db = data(), cur = {};
      db.mail.forEach(function (x) { cur[x.id] = x; });
      var back = ub.changes.filter(function (c) { return cur[c.id] && cur[c.id].section !== c.was.section; }).map(function (c) {
        var x = cur[c.id]; // a card made since the move is kept
        return { id: c.id, was: { section: x.section, reason: x.reason, card: x.card }, now: { section: c.was.section, reason: c.was.reason, card: x.card || c.was.card } };
      });
      if (ub.all) { putRule(db, ub); save(db); }
      return shift(back).then(function (bad) {
        var d3 = data();
        log(d3, 'You undid the move' + (ub.all ? ' of mail from ' + ub.sender : '') + '.' + (bad.length ? ' ' + bad.length + ' could not be put back in Gmail.' : ''));
        save(d3);
        return { ok: true, moved: back.length - bad.length, failed: bad.length };
      });
    }
    if (a === 'members' || a === 'setMember' || a === 'setRole' || a === 'announce' || a === 'oneClickUnsub' ||
        a === 'annList' || a === 'annSave' || a === 'annDelete' || a === 'audit' || a === 'moveData' ||
        a === 'dateMiss' || a === 'switches' || a === 'setSwitch') {
      var body = { action: a };
      ['member', 'status', 'role', 'text', 'url', 'id', 'pinned', 'expires', 'replace', 'kind'].forEach(function (k) { if (p[k] !== undefined) body[k] = p[k]; });
      return adminPost(body).then(function (r) {
        if (r && (r.error === 'Admin only' || (a === 'moveData' && r.ok))) localStorage.removeItem('sm-g-role'); // ask again who this is
        // An admin who just changed the announcements sees the change on Home straight away.
        if (r && r.ok && r.announcements && (a === 'annSave' || a === 'annDelete')) {
          var mem = get('sm-g-member', null);
          if (mem) {
            mem.announcements = r.announcements.filter(function (x) { return !x.expired; }).slice(0, 5).map(function (x) { return { id: x.id, text: x.text, pinned: x.pinned, at: x.at, expires: x.expires }; });
            mem.announcement = mem.announcements[0] || null;
            set('sm-g-member', mem);
          }
        }
        return r;
      });
    }
    return Promise.resolve({ ok: false, error: 'This needs the full Smart Mail setup.' });
  }

  function signOut() {
    var t = token();
    ['sm-gtoken', 'sm-google', 'sm-g-data', 'sm-g-role'].forEach(function (k) { localStorage.removeItem(k); });
    // Tell Google to forget this key too.
    if (t) return fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST' }).catch(function () {});
    return Promise.resolve();
  }

  window.GM = {
    result: result,
    signIn: signIn,
    holdFor: holdFor, // for the tests
    signOut: signOut,
    calendar: calendar,
    hasCalendar: hasCalendar,
    // Turning on Calendar sync: Google's page asks you to allow "calendars this app makes". Leaves the page.
    askCalendar: function () { signIn(false, window.SMGcal && SMGcal.SCOPE); return new Promise(function () {}); },
    call: call,
    role: myRole,
    // Mail Assistant: questions go to the Smart Mail server with this person's Google key.
    post: function (body, opt) { return adminPost(body, opt); },
    // Sends an email from this Google account (only after the person taps Send and confirms).
    send: function (m) {
      var X = window.SMMime, built;
      try {
        built = X.build({ to: m.to, cc: m.cc, bcc: m.bcc, subject: m.subject, text: m.body, html: m.html,
          inReplyTo: m.inReplyTo, references: m.references, attachments: m.attachments });
      } catch (e) { return Promise.reject(e); }
      var plain = !(m.attachments && m.attachments.length);
      // The message goes up as it is (Gmail's upload address, up to 35 MB). If the browser cannot reach it
      // and there are no attachments, the older small JSON way is tried once.
      return gupload(built.raw, m.threadId).catch(function (e) {
        if (!plain || !e || e.status || stops(e)) throw e;
        return gfetch('messages/send', { method: 'POST', body: X.jsonPayload(built.raw, m.threadId) });
      }).then(function (r) { return { ok: !!(r && r.id), id: r && r.id, threadId: r && r.threadId }; });
    },
    // One whole email for the reader: text, HTML, attachments (straight from Gmail).
    message: function (id) {
      return gfetch('messages/' + encodeURIComponent(id) + '?format=full').then(function (msg) {
        var out = { text: '', html: '', attachments: [] };
        (function walk(part) {
          if (!part) return;
          var type = String(part.mimeType || '').toLowerCase(), body = part.body || {}, cid = '';
          (part.headers || []).forEach(function (h) { if (/^content-id$/i.test(h.name)) cid = String(h.value).replace(/[<>]/g, ''); });
          if (part.filename || (body.attachmentId && !/^text\/(plain|html)$/.test(type))) {
            out.attachments.push({ name: part.filename || 'attachment', type: type, size: body.size || 0, id: body.attachmentId || '', cid: cid,
              data: body.data ? String(body.data).replace(/-/g, '+').replace(/_/g, '/') : '' });
          } else if (type === 'text/plain' && body.data && !out.text) out.text = decode(body.data);
          else if (type === 'text/html' && body.data && !out.html) out.html = decode(body.data);
          (part.parts || []).forEach(walk);
        })(msg.payload);
        var inl = out.attachments.filter(function (a) { return a.cid && a.id && !a.data && /^image\//.test(a.type) && a.size < 400000; }).slice(0, 8);
        return pool(inl, 4, function (a) {
          return gfetch('messages/' + encodeURIComponent(id) + '/attachments/' + encodeURIComponent(a.id)).then(function (r) { a.data = String(r.data || '').replace(/-/g, '+').replace(/_/g, '/'); });
        }).then(function () {
          return { ok: true, id: msg.id, threadId: msg.threadId, labels: msg.labelIds || [],
            headers: { from: header(msg, 'From'), to: header(msg, 'To'), cc: header(msg, 'Cc'), replyTo: header(msg, 'Reply-To'), subject: header(msg, 'Subject'),
              date: header(msg, 'Date'), messageId: header(msg, 'Message-ID') || header(msg, 'Message-Id'), references: header(msg, 'References'),
              listUnsubscribe: header(msg, 'List-Unsubscribe'), listUnsubscribePost: header(msg, 'List-Unsubscribe-Post'), listId: header(msg, 'List-Id') },
            text: out.text, html: out.html, attachments: out.attachments };
        });
      });
    },
    attachment: function (id, attId) {
      return gfetch('messages/' + encodeURIComponent(id) + '/attachments/' + encodeURIComponent(attId)).then(function (r) {
        return { ok: true, data: String(r.data || '').replace(/-/g, '+').replace(/_/g, '/'), size: r.size || 0 };
      });
    },
    // Full text of a few emails (read straight from Gmail in this browser).
    bodies: function (ids) {
      return pool(ids, 4, function (id) {
        return gfetch('messages/' + encodeURIComponent(id) + '?format=full').then(function (msg) { return bodyText(msg.payload); });
      });
    },
    // Signed in = has a key now, or signed in before (a fresh key is fetched by itself).
    signedIn: function () { return !!token() || !!(get('sm-google', null) && result !== 'need-signin' && result !== 'denied'); },
    email: function () { return (get('sm-google', {}) || {}).email || ''; }
  };
})();
