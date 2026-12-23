// Smart Mail - the app (Phase 2: UI with sample data)
(function () {
  'use strict';

  // ---------- Sections ----------
  var SECTIONS = {
    academics:     { name: 'Exams & Academics', short: 'Exams',  color: 'var(--academics)',     icon: 'book' },
    opportunities: { name: 'Opportunities',     short: 'Opps',   color: 'var(--opportunities)', icon: 'spark' },
    personal:      { name: 'Personal',          short: 'Personal', color: 'var(--personal)',    icon: 'person' },
    otp:           { name: 'OTPs & Codes',      short: 'OTPs',   color: 'var(--otp)',           icon: 'key' },
    other:         { name: 'Other',             short: 'Other',  color: 'var(--other)',         icon: 'inbox' },
    junk:          { name: 'Junk',              short: 'Junk',   color: 'var(--junk)',          icon: 'archive' }
  };
  var SECTION_NOTES = {
    junk: 'Archived, not deleted. These never show up on Home.',
    personal: 'Mail written by real people: friends, classmates and teachers. It never goes to Junk.',
    other: 'Mail the sorter was not sure about, grouped below so it is quick to scan. Open one and tap the right section to teach the sorter: mail from that sender goes there from then on.',
    otp: 'One-time codes hide themselves after 10 minutes. Account security mail (recovery codes, sign-in alerts, password resets) stays here.'
  };

  var ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3"/>',
    inbox: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    pin: '<path d="M9 3h6l-1 6 4 3v2H6v-2l4-3zM12 14v7"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
    auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    back: '<path d="M15 18 9 12l6-6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    mailOpen: '<path d="M3 9 12 3l9 6v11H3z"/><path d="m3 9 9 6 9-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    reply: '<path d="M10 8 5 12l5 4"/><path d="M5 12h9a5 5 0 0 1 5 5v1"/>',
    replyAll: '<path d="M11 8 6 12l5 4"/><path d="M7 8 2 12l5 4"/><path d="M6 12h9a5 5 0 0 1 5 5v1"/>',
    forward: '<path d="m14 8 5 4-5 4"/><path d="M19 12h-9a5 5 0 0 0-5 5v1"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    clip: '<path d="m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15.6 7"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="m11 13 9-9"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  // ---------- Helpers ----------
  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }

  function timeAgo(iso) {
    var diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h';
    if (diff < 7 * 86400) return Math.floor(diff / 86400) + 'd';
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function timeLeft(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return { text: 'Passed', cls: '' };
    var h = ms / 3600e3;
    if (h < 24) return { text: Math.max(1, Math.round(h)) + 'h left', cls: 'urgent' };
    var d = Math.round(h / 24);
    return { text: d + (d === 1 ? ' day left' : ' days left'), cls: d <= 3 ? 'soon' : '' };
  }
  function fullDate(iso) {
    return new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  }

  var toastTimer;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  // ---------- Data (saved in this browser) ----------
  var store = {
    get: function (key, fallback) {
      try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  };

  var mail = [];
  var otpData = null; // latest OTP (never stored on disk)
  var corrections = store.get('sm-corrections', {});
  var activity = store.get('sm-activity', []);

  // ---------- Connection to your Google backend ----------
  // The link is saved only in this browser. Open the app once with
  // #connect=<code> (I give you this link) and it remembers it.
  // Accepts a full link, "#connect=..." or just the code. Returns true if it worked.
  function saveConnect(text) {
    var m = /connect=([^&\s]+)/.exec(String(text || '')) || /^\s*([A-Za-z0-9+\/=%_-]{40,})\s*$/.exec(String(text || ''));
    if (!m) return false;
    try {
      var parts = atob(decodeURIComponent(m[1])).split('|');
      if (/^https:\/\/script\.google\.com\/[\w\/.-]+\/exec$/.test(parts[0]) && /^[a-f0-9]{32,128}$/.test(parts[1] || '')) {
        store.set('sm-api', { url: parts[0], token: parts[1] });
        localStorage.removeItem('sm-demo');
        return true;
      }
    } catch (e) { /* bad link */ }
    return false;
  }
  if (/#connect=/.test(location.hash)) {
    saveConnect(location.hash);
    history.replaceState(null, '', location.pathname + '#/');
  }
  var api = store.get('sm-api', null);
  // "Sign in with Google": the browser reads Gmail directly (see google.js).
  var GM = window.GM;
  if (!api && GM && GM.signedIn()) { api = { google: true }; localStorage.removeItem('sm-demo'); }

  function callApi(params) {
    if (api && api.google) {
      return GM.call(params).then(function (data) {
        if (!data.ok && data.error === 'blocked') { showAuth('blocked', data.status); throw new Error('Your access was turned off.'); }
        if (!data.ok) throw new Error(data.error || 'Something went wrong');
        return data;
      }, function (err) {
        if (err && err.redirecting) throw new Error('Signed out'); // back in a second with a fresh key
        throw err;
      });
    }
    var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(api.url + '?token=' + encodeURIComponent(api.token) + '&' + q, { redirect: 'follow' })
      .then(function (r) {
        return r.text().then(function (t) {
          try { return JSON.parse(t); } catch (e) {
            // Google sent a web page instead of data: this account has not pressed Allow yet.
            if (!loaded || !mail.length) showAuth('allow');
            throw new Error('Smart Mail needs your permission (press Allow).');
          }
        });
      })
      .then(function (data) {
        if (!data.ok && data.error === 'Wrong or missing key') {
          // The key was changed on another device (or this link is old): sign in again.
          ['sm-api', 'sm-cache', 'sm-state', 'sm-activity', 'sm-flags'].forEach(function (k) { localStorage.removeItem(k); });
          idbClear();
          api = null;
          showAuth('signin', 'expired');
          throw new Error('Signed out');
        }
        if (!data.ok && data.error === 'blocked') { showAuth('blocked', data.status); throw new Error('Your access was turned off.'); }
        if (!data.ok) throw new Error(data.error || 'Something went wrong');
        return data;
      });
  }

  function loadMail() {
    if (api) {
      return callApi({ action: 'list' }).then(useData);
    }
    return sampleMail();
  }

  // Takes the mail list (and settings) the server sent and keeps a copy for offline use.
  function useData(data) {
    if (data.light) { // a quick live update: only the mail list (and a new OTP) changed
      if (data.otp !== undefined) otpData = data.otp || null;
      store.set('sm-cache', { mail: data.mail, log: activity, at: Date.now() });
      return data.mail;
    }
    activity = data.log || [];
    otpData = data.otp || null;
    if (data.me && /^[^@\s]+@[^@\s]+$/.test(String(data.me))) store.set('sm-me', String(data.me).toLowerCase());
    serverState = { paused: !!data.paused, notify: data.notify || null, devices: data.devices || 0, digest: data.digest || serverState.digest, admin: !!data.admin,
      role: data.role || (data.admin ? 'owner' : 'member'), announcement: data.announcement || null };
    saveState();
    store.set('sm-cache', { mail: data.mail, log: activity, at: Date.now() });
    return data.mail;
  }

  function sampleMail() {
    // Not connected yet: sample mail.
    return new Promise(function (resolve) {
      setTimeout(function () {
        var flags = store.get('sm-flags', {});
        var list = (window.SAMPLE_MAIL || []).map(function (m) {
          var copy = Object.assign({}, m, flags[m.id] || {});
          var fix = corrections[m.from];
          if (fix && fix !== m.section) {
            copy.section = fix;
            copy.reason = 'You moved mail from ' + m.from + ' here before';
          }
          return copy;
        });
        resolve(list);
      }, 450);
    });
  }

  // Taps you just made win over an older answer from the server (for 30 seconds),
  // so a star doesn't flip back while the server is still saving it.
  var pendingFlags = {};
  function syncFlag(m, field) {
    if (!api) return;
    var key = m.id + '|' + field;
    pendingFlags[key] = { id: m.id, field: field, value: m[field], until: Date.now() + 30000 };
    callApi({ action: 'flag', id: m.id, field: field, value: String(m[field]) })
      .then(function (r) { if (r && r.ok === false) throw new Error(r.error || 'failed'); })
      .catch(function () { delete pendingFlags[key]; toast('Could not save. Check your internet.'); });
  }
  function keepPending(list) {
    var now = Date.now();
    Object.keys(pendingFlags).forEach(function (k) {
      var f = pendingFlags[k];
      if (f.until < now) { delete pendingFlags[k]; return; }
      list.forEach(function (m) { if (m.id === f.id) m[f.field] = f.value; });
    });
    return list;
  }

  function saveFlags(m) {
    var flags = store.get('sm-flags', {});
    flags[m.id] = { read: m.read, starred: m.starred, pinned: m.pinned, section: m.section, reason: m.reason };
    store.set('sm-flags', flags);
  }

  function log(text) {
    activity.unshift({ at: new Date().toISOString(), text: text });
    activity = activity.slice(0, 300);
    store.set('sm-activity', activity);
  }

  function seedLog() {
    if (activity.length) return;
    mail.slice().reverse().forEach(function (m) {
      activity.unshift({ at: m.date, text: 'Sorted "' + m.subject + '" into ' + SECTIONS[m.section].name + '. Why: ' + m.reason });
    });
    store.set('sm-activity', activity);
  }

  function byNewest(a, b) {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.date) - new Date(a.date);
  }

  // OTPs older than 10 minutes are hidden.
  // One-time codes hide after 10 minutes. Account security mail (recovery codes, sign-in alerts) stays.
  function isCodeMail(m) { return m.section === 'otp' && /one-time|verification code/i.test(m.reason || ''); }
  function visibleOtp(m) { return !isCodeMail(m) || Date.now() - new Date(m.date).getTime() < 10 * 60e3; }

  // ---------- Student smarts: deadlines, actions, key senders, courses, Other groups ----------
  var doneMap = store.get('sm-done', {}), snoozeMap = store.get('sm-snooze', {}), goingMap = store.get('sm-going', {});
  function dayStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); }
  function itemKind(m) {
    var label = m.deadlineLabel || '', t = label + ' ' + m.subject;
    if (/\b(exams?|examination|quiz|test|viva|mid-?sem|end-?sem|assessment|hall ticket)\b/i.test(t)) return 'exam';
    if (/clos|due|deadline|last date|submit|pay|fee|apply|sign-?up|register/i.test(label)) return 'deadline';
    return 'event';
  }
  var KIND_LABEL = { deadline: 'Deadline', event: 'Event', exam: 'Exam' };
  var ACTION_RE = /\b(register|registration|submit|submission|apply|fill (in|out|the)|form|pay|payment|fees?|reply|respond|confirm|rsvp|attendance|due|last date|complete|upload|sign[- ]?up|deadline|action required|mandatory|compulsory)\b/i;
  function needsAction(m) {
    if (doneMap[m.id] || m.section === 'junk' || m.section === 'otp') return false;
    if (m.section === 'personal') return !m.read && /\?/.test(m.subject + ' ' + m.snippet);
    if (m.section === 'other') return false;
    var upcoming = m.deadline && new Date(m.deadline).getTime() > Date.now();
    var old = Date.now() - new Date(m.date).getTime() > 21 * 864e5;
    return !old && (upcoming || (!m.read && ACTION_RE.test(m.subject + ' ' + m.snippet)));
  }
  function actionWhy(m) {
    var t = m.subject + ' ' + m.snippet;
    if (m.section === 'personal') return 'Reply';
    if (/\b(pay|payment|fees?)\b/i.test(t)) return 'Pay';
    if (/\b(submit|submission|upload|complete)\b/i.test(t)) return 'Submit';
    if (/\b(register|registration|sign[- ]?up|apply|form)\b/i.test(t)) return 'Register';
    if (/\b(confirm|rsvp|reply|respond|attendance)\b/i.test(t)) return 'Respond';
    return m.deadline ? 'Due soon' : 'Action';
  }
  function keySender(m) {
    var who = (m.fromName || '') + ' ' + (m.from || '');
    if (!/srmap\.edu\.in/i.test(m.from || '')) return '';
    if (/exam|controller|coe\b/i.test(who)) return 'Exam cell';
    if (/\b(dean|hod|head of|registrar|director|principal|vice chancellor|vc office)\b/i.test(who)) return 'Leadership';
    if (/\b(prof|professor|dr\.?|faculty|lecturer|instructor)\b/i.test(who)) return 'Faculty';
    if (/\b(academic|registration|admissions?|accounts|hostel|placement|career)\b/i.test(who)) return 'Office';
    return '';
  }
  function courseOf(m) {
    var r = /\b([A-Z]{2,4})[\s-]?(\d{3,4}[A-Z]?)\b/.exec(m.subject || '');
    if (!r || /^(19|20)\d\d$/.test(r[2])) return '';
    return r[1] + r[2];
  }
  var OTHER_GROUPS = [
    ['College notices', function (m) { return /srmap\.edu\.in/i.test(m.from); }],
    ['Social', function (m) { return /linkedin|instagram|facebook|twitter|x\.com|whatsapp|discord|reddit|quora|youtube|snapchat/i.test(m.from + ' ' + m.fromName); }],
    ['Orders & payments', function (m) { return /amazon|flipkart|myntra|swiggy|zomato|paytm|phonepe|gpay|razorpay|\border\b|delivery|shipped|invoice|receipt|refund/i.test(m.from + ' ' + m.subject); }],
    ['Newsletters', function (m) { return /newsletter|digest|weekly|substack|medium\.com|mailing-list/i.test(m.from + ' ' + m.subject + ' ' + m.reason); }],
    ['Apps & accounts', function (m) { return /github|google|microsoft|notion|canva|zoom|slack|apple|spotify|netflix|no-?reply|notifications?@/i.test(m.from); }]
  ];
  function otherGroup(m) {
    for (var i = 0; i < OTHER_GROUPS.length; i++) if (OTHER_GROUPS[i][1](m)) return OTHER_GROUPS[i][0];
    return 'Everything else';
  }
  function eventCalLink(m) {
    var st = new Date(m.deadline), en = new Date(st.getTime() + 3600e3);
    function f(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    var kind = itemKind(m);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent((kind === 'deadline' ? (m.deadlineLabel || 'Deadline') + ': ' : '') + m.subject) +
      '&dates=' + f(st) + '/' + f(en) + '&details=' + encodeURIComponent('From: ' + (m.fromName || m.from) + '\n' + location.origin + '/#/mail/' + m.id);
  }
  var dlFilter = 'all';
  function deadlinesHero() {
    var now = Date.now();
    var all = mail.filter(function (m) {
      return m.deadline && m.section !== 'junk' && new Date(m.deadline).getTime() > now - 12 * 3600e3;
    }).sort(function (a, b) { return new Date(a.deadline) - new Date(b.deadline); });
    var active = all.filter(function (m) { return !doneMap[m.id] && !(snoozeMap[m.id] > now); });
    var doneCount = all.length - active.length;
    var n = { all: active.length, deadline: 0, event: 0, exam: 0, going: 0 };
    active.forEach(function (m) { n[itemKind(m)]++; if (goingMap[m.id]) n.going++; });
    var list = active.filter(function (m) { return dlFilter === 'all' || (dlFilter === 'going' ? goingMap[m.id] : itemKind(m) === dlFilter); });
    var t0 = dayStart(now), groups = [['Today', t0 + 864e5], ['This week', t0 + 7 * 864e5], ['Later', Infinity]];
    var html = '', from = -Infinity;
    groups.forEach(function (g) {
      var items = list.filter(function (m) { var t = new Date(m.deadline).getTime(); return t >= from && t < g[1]; });
      from = g[1];
      if (!items.length) return;
      html += '<h3 class="dl-group">' + g[0] + ' <span>' + items.length + '</span></h3><ol class="dl-list">' + items.map(function (m) {
        var left = timeLeft(m.deadline), kind = itemKind(m), going = !!goingMap[m.id];
        return '<li class="dl-item" style="--c:' + SECTIONS[m.section].color + '">' +
          '<a class="dl-main" href="#/mail/' + esc(m.id) + '">' +
            '<span class="dl-kind k-' + kind + '">' + KIND_LABEL[kind] + '</span>' +
            '<span class="dl-text"><span class="dl-title">' + esc(m.subject) + '</span>' +
            '<span class="dl-sub">' + esc(m.deadlineLabel || 'Deadline') + ' · ' + fullDate(m.deadline) + (going ? ' · <strong>Going ✓</strong>' : '') + '</span></span>' +
            '<span class="chip ' + left.cls + '">' + left.text + '</span></a>' +
          '<div class="dl-actions">' +
            '<a class="mini-btn" href="' + esc(eventCalLink(m)) + '" target="_blank" rel="noopener" aria-label="Add ' + esc(m.subject) + ' to calendar">' + icon('calendar') + '<span>Calendar</span></a>' +
            (kind !== 'deadline' ? '<button class="mini-btn' + (going ? ' on' : '') + '" type="button" data-going="' + esc(m.id) + '" aria-pressed="' + going + '">' + icon('star') + '<span>' + (going ? 'Going' : 'I\'m going') + '</span></button>' : '') +
            '<button class="mini-btn" type="button" data-snooze="' + esc(m.id) + '" aria-label="Snooze ' + esc(m.subject) + ' for a day">' + icon('bell') + '<span>Snooze 1 day</span></button>' +
            '<button class="mini-btn" type="button" data-done="' + esc(m.id) + '" aria-label="Mark ' + esc(m.subject) + ' done">✓<span>Done</span></button>' +
          '</div></li>';
      }).join('') + '</ol>';
    });
    var chips = [['all', 'All'], ['deadline', 'Deadlines'], ['event', 'Events'], ['exam', 'Exams'], ['going', 'Going']].map(function (f) {
      return '<button class="filter" type="button" data-dl="' + f[0] + '" aria-pressed="' + (dlFilter === f[0]) + '">' + f[1] + ' <span class="fc">' + n[f[0]] + '</span></button>';
    }).join('');
    return '<section class="panel dl-hero" aria-labelledby="h-dead"><div class="panel-head"><h2 id="h-dead">' + icon('calendar') + 'Due & coming up</h2>' +
      (doneCount ? '<button class="link-btn" type="button" data-restore>' + doneCount + ' done or snoozed · Show again</button>' : '') + '</div>' +
      '<div class="toolbar dl-filters" role="group" aria-label="Show">' + chips + '</div>' +
      (html || '<div class="empty">' + (dlFilter === 'all' ? 'Nothing due. You\'re all clear. 🎉' : 'Nothing here for this filter.') + '</div>') + '</section>';
  }
  function actionPanel() {
    var list = mail.filter(needsAction).sort(function (a, b) {
      var ka = keySender(a) ? 0 : 1, kb = keySender(b) ? 0 : 1;
      if (ka !== kb) return ka - kb;
      return (a.deadline ? new Date(a.deadline) : Infinity) - (b.deadline ? new Date(b.deadline) : Infinity) || byNewest(a, b);
    }).slice(0, 6);
    return '<section class="panel" aria-labelledby="h-act"><div class="panel-head"><h2 id="h-act">Needs your action</h2></div>' +
      (list.length ? '<ul class="mail-list">' + list.map(function (m) { return mailRow(m, actionWhy(m)); }).join('') + '</ul>' : '<div class="empty">Nothing needs you right now.</div>') + '</section>';
  }

  // ---------- Theme ----------
  var THEMES = ['system', 'light', 'dark'];
  var THEME_LABEL = { system: 'Theme: Auto', light: 'Theme: Light', dark: 'Theme: Dark' };
  var THEME_ICON = { system: 'auto', light: 'sun', moon: 'moon', dark: 'moon' };
  var themeMode = localStorage.getItem('sm-theme') || 'system';
  var darkQuery = matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    var dark = themeMode === 'dark' || (themeMode === 'system' && darkQuery.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.setAttribute('content', dark ? '#0f1115' : '#f6f7fb');
    });
    $('#theme-btn').innerHTML = icon(THEME_ICON[themeMode]) + '<span>' + THEME_LABEL[themeMode] + '</span>';
    $('#theme-btn-mobile').innerHTML = icon(THEME_ICON[themeMode]);
    $('#theme-btn-mobile').setAttribute('aria-label', THEME_LABEL[themeMode] + '. Tap to change.');
  }
  function cycleTheme() {
    themeMode = THEMES[(THEMES.indexOf(themeMode) + 1) % THEMES.length];
    localStorage.setItem('sm-theme', themeMode);
    applyTheme();
    toast(THEME_LABEL[themeMode]);
  }
  darkQuery.addEventListener('change', applyTheme);

  // ---------- Navigation ----------
  function counts() {
    var c = { unread: {}, total: {} };
    Object.keys(SECTIONS).forEach(function (k) { c.unread[k] = 0; c.total[k] = 0; });
    mail.filter(visibleOtp).forEach(function (m) {
      c.total[m.section]++;
      if (!m.read) c.unread[m.section]++;
    });
    return c;
  }

  function renderNav(route) {
    var c = counts();
    var current = route.name === 'section' ? route.id : route.name;
    function item(href, key, label, ic, count) {
      return '<a class="nav-item" href="' + href + '"' + (current === key ? ' aria-current="page"' : '') + '>' +
        icon(ic) + '<span>' + label + '</span>' + (count ? '<span class="count">' + count + '</span>' : '') + '</a>';
    }
    var side = item('#/', 'home', 'Home', 'home');
    ['academics', 'opportunities', 'personal', 'otp', 'other'].forEach(function (k) {
      side += item('#/s/' + k, k, SECTIONS[k].name, SECTIONS[k].icon, c.unread[k]);
    });
    side += '<div class="nav-sep"></div>';
    side += item('#/s/starred', 'starred', 'Starred', 'star');
    side += item('#/s/junk', 'junk', 'Junk', 'archive', c.total.junk);
    side += item('#/activity', 'activity', 'Activity log', 'list');
    side += item('#/3d', '3d', '3D Galaxy', 'orbit');
    side += item('#/digest', 'digest', 'Daily digest', 'moon');
    if (serverState.admin) side += item('#/members', 'members', 'Members', 'shield');
    side += item('#/settings', 'settings', 'Settings', 'gear');
    $('#side-nav').innerHTML = side;

    function tab(href, keys, label, ic, count) {
      var on = keys.indexOf(current) !== -1;
      return '<a class="tab" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(ic) +
        '<span>' + label + '</span>' + (count ? '<span class="dot">' + count + '</span>' : '') + '</a>';
    }
    $('#tab-nav').innerHTML =
      tab('#/', ['home'], 'Home', 'home') +
      tab('#/s/academics', ['academics'], 'Exams', 'book', c.unread.academics) +
      tab('#/s/opportunities', ['opportunities'], 'Opps', 'spark', c.unread.opportunities) +
      tab('#/s/personal', ['personal'], 'Personal', 'person', c.unread.personal) +
      tab('#/more', ['more', 'otp', 'other', 'junk', 'starred', 'activity', '3d', 'settings', 'digest', 'help', 'members'], 'More', 'more');
  }

  function parseRoute() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 's' && parts[1]) return { name: 'section', id: parts[1] };
    if (parts[0] === 'mail' && parts[1]) return { name: 'mail', id: parts[1] };
    if (parts[0] === 'activity') return { name: 'activity' };
    if (parts[0] === '3d') return { name: '3d' };
    if (parts[0] === 'more') return { name: 'more' };
    if (parts[0] === 'settings' || parts[0] === 'digest' || parts[0] === 'help' || parts[0] === 'members') return { name: parts[0] };
    return { name: 'home' };
  }

  // ---------- Mail Assistant bridge (chat.js) ----------
  window.SM = {
    mail: function () { return mail; },
    sections: SECTIONS,
    route: parseRoute,
    mode: function () { return !api ? 'demo' : api.google ? 'google' : 'link'; },
    me: function () { return (GM && GM.email && GM.email()) || store.get('sm-me', '') || ''; },
    card: parseCard,
    toast: function (t) { toast(t); },
    post: function (body) {
      if (api && api.google) return GM.post(body);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      body.token = api.token;
      return fetch(api.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
        .then(function (r) { return r.json(); });
    },
    bodies: function (ids) { return api && api.google && GM.bodies ? GM.bodies(ids) : Promise.resolve([]); },
    // Sends an email from your own account. Only called after you tap Send and confirm.
    send: function (mailOut) {
      // A reply written by the assistant on an email page stays in that conversation.
      var rt = parseRoute(), rc = rt.name === 'mail' && readerCache[rt.id];
      if (rc && !mailOut.threadId && /^re:/i.test(mailOut.subject || '') && rc.headers) {
        mailOut.threadId = rc.threadId; mailOut.inReplyTo = rc.headers.messageId; mailOut.references = rc.headers.references;
      }
      if (api && api.google) return GM.send(mailOut);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      return window.SM.post({ action: 'send', to: mailOut.to, cc: mailOut.cc || '', subject: mailOut.subject, body: mailOut.body,
        threadId: mailOut.threadId || '', inReplyTo: mailOut.inReplyTo || '', references: mailOut.references || '' })
        .then(function (r) { if (!r.ok) throw new Error(r.error || 'failed'); return r; });
    }
  };

  // ---------- Views ----------
  var filterState = 'all';
  var groupState = { section: '', group: '' };

  function mailRow(m, why) {
    var s = SECTIONS[m.section];
    var key = keySender(m), course = courseOf(m);
    var initial = (m.fromName || m.from || '?').trim().charAt(0).toUpperCase();
    return '<li><a class="mail' + (m.read ? '' : ' unread') + '" href="#/mail/' + esc(m.id) + '" style="--c:' + s.color + '">' +
      '<span class="avatar" aria-hidden="true">' + esc(initial) + '</span>' +
      '<span style="min-width:0">' +
        '<span class="mail-top"><span class="mail-from">' + esc(m.fromName || m.from) + '</span>' +
          (key ? '<span class="badge key">' + esc(key) + '</span>' : '') + (course ? '<span class="badge">' + esc(course) + '</span>' : '') +
          (why ? '<span class="badge act">' + esc(why) + '</span>' : '') + '</span>' +
        '<span class="mail-subject" style="display:block">' + (m.read ? '' : '<span class="sr-only">Unread. </span>') + esc(m.subject) + '</span>' +
        '<span class="mail-snippet" style="display:block">' + esc(m.snippet) + '</span>' +
      '</span>' +
      '<span class="mail-meta"><time datetime="' + esc(m.date) + '">' + timeAgo(m.date) + '</time>' +
        '<span class="flags">' + (m.pinned ? icon('pin', 'pin-on') : '') + (m.starred ? icon('star', 'star-on') : '') + '</span>' +
        '<span class="tag">' + esc(s.short) + '</span>' +
      '</span></a></li>';
  }

  function skeleton(kind) {
    var rows = '';
    for (var i = 0; i < 6; i++) {
      rows += '<div class="sk-row"><div class="sk sk-av"></div><div><div class="sk sk-line" style="width:' + (40 + (i * 13) % 35) + '%"></div>' +
        '<div class="sk sk-line" style="width:' + (70 + (i * 7) % 25) + '%"></div></div></div>';
    }
    if (kind === 'home') {
      var stats = '';
      for (var j = 0; j < 5; j++) stats += '<div class="sk sk-stat"></div>';
      return '<div class="stats">' + stats + '</div><div class="grid-2"><div class="panel">' + rows + '</div><div class="panel">' + rows + '</div></div>';
    }
    return '<div class="panel">' + rows + '</div>';
  }

  function viewHome() {
    var c = counts();
    var hour = new Date().getHours();
    var hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    var unreadImportant = c.unread.academics + c.unread.opportunities + c.unread.personal;
    var now = Date.now(), weekEnd = dayStart(now) + 7 * 864e5;
    var dueWeek = mail.filter(function (m) {
      var t = m.deadline && new Date(m.deadline).getTime();
      return t && t > now && t < weekEnd && m.section !== 'junk' && !doneMap[m.id] && !(snoozeMap[m.id] > now);
    }).length;

    // Every card shows the same thing: how many are unread (what you're missing), then the total.
    var stats = Object.keys(SECTIONS).map(function (k) {
      var s = SECTIONS[k];
      var big = k === 'junk' ? c.total[k] : c.unread[k];
      return '<a class="stat" href="#/s/' + k + '" style="--c:' + s.color + '" aria-label="' + esc(s.name) + ': ' + (k === 'junk' ? big + ' archived' : big + ' unread of ' + c.total[k]) + '">' +
        '<div class="stat-label">' + icon(s.icon) + esc(s.name) + '</div>' +
        '<div class="stat-num">' + big + '</div>' +
        '<div class="stat-sub">' + (k === 'junk' ? 'archived, never deleted' : 'unread · ' + c.total[k] + ' total') + '</div></a>';
    }).join('');

    var latest = mail.filter(function (m) { return m.section !== 'junk' && visibleOtp(m); }).sort(byNewest).slice(0, 6);

    var ann = serverState.announcement;
    var banner = ann && ann.text && store.get('sm-ann-hidden', '') !== ann.id
      ? '<div class="announce" role="status">' + icon('bell') + '<p><strong>From the admin:</strong> ' + esc(ann.text) + '</p>' +
        '<button class="icon-btn" type="button" data-setting="ann-hide" aria-label="Hide this message">✕</button></div>' : '';

    var summary = unreadImportant || dueWeek
      ? 'You have <a href="#/s/academics"><strong>' + unreadImportant + ' unread</strong></a> in Exams, Opportunities and Personal' +
        (dueWeek ? ' and <button class="link-btn" type="button" data-scroll="h-dead"><strong>' + dueWeek + ' due this week</strong></button>' : '') + '.'
      : 'You are all caught up. 🎉';

    return '<div class="page">' + banner +
      '<p class="greeting">' + hello + '. ' + summary + '</p>' +
      otpHero() +
      deadlinesHero() +
      '<div class="grid-2">' + actionPanel() +
        '<section class="panel" aria-labelledby="h-latest"><div class="panel-head"><h2 id="h-latest">Latest mail</h2></div>' +
          '<ul class="mail-list">' + latest.map(function (m) { return mailRow(m); }).join('') + '</ul></section>' +
      '</div>' +
      '<h2 class="sub-head">Your sections <small>big number = unread</small></h2>' +
      '<div class="stats stagger">' + stats + '</div>' +
      '<a class="galaxy-mini" href="#/3d">' + icon('orbit') + '<span>Explore your inbox in 3D (Mail Galaxy)</span><span aria-hidden="true">→</span></a>' +
      '</div>';
  }

  function viewSection(id, query) {
    var list;
    var title;
    if (id === 'starred') {
      list = mail.filter(function (m) { return m.starred || m.pinned; });
      title = 'Starred';
    } else if (id === 'search') {
      var q = query.toLowerCase();
      list = mail.filter(function (m) {
        return (m.subject + ' ' + m.snippet + ' ' + m.fromName + ' ' + m.from).toLowerCase().indexOf(q) !== -1;
      });
      title = 'Search';
    } else if (SECTIONS[id]) {
      list = mail.filter(function (m) { return m.section === id; });
      title = SECTIONS[id].name;
    } else {
      return '<div class="empty">This page does not exist. <a href="#/">Go home</a></div>';
    }

    var hiddenOtps = 0;
    if (id === 'otp') {
      var before = list.length;
      list = list.filter(visibleOtp);
      hiddenOtps = before - list.length;
    }
    if (groupState.section !== id) { groupState = { section: id, group: '' }; }
    var subChips = '';
    if (id === 'other' || id === 'academics') {
      var byKey = {};
      list.forEach(function (m) { var g = id === 'other' ? otherGroup(m) : courseOf(m); if (g) byKey[g] = (byKey[g] || 0) + 1; });
      var keys = Object.keys(byKey).sort(function (a, b) { return byKey[b] - byKey[a]; });
      if (keys.length > (id === 'other' ? 1 : 0)) {
        subChips = '<div class="toolbar sub-filters" role="group" aria-label="' + (id === 'other' ? 'Groups' : 'Courses') + '">' +
          '<button class="filter" type="button" data-group="" aria-pressed="' + !groupState.group + '">' + (id === 'other' ? 'All groups' : 'All courses') + '</button>' +
          keys.map(function (k) { return '<button class="filter" type="button" data-group="' + esc(k) + '" aria-pressed="' + (groupState.group === k) + '">' + esc(k) + ' <span class="fc">' + byKey[k] + '</span></button>'; }).join('') + '</div>';
      }
      if (groupState.group) list = list.filter(function (m) { return (id === 'other' ? otherGroup(m) : courseOf(m)) === groupState.group; });
    }
    if (filterState === 'unread') list = list.filter(function (m) { return !m.read; });
    if (filterState === 'starred') list = list.filter(function (m) { return m.starred || m.pinned; });
    if (filterState === 'action') list = list.filter(needsAction);
    list.sort(byNewest);

    var filters = [['all', 'All'], ['unread', 'Unread'], ['action', 'Needs action'], ['starred', 'Starred']].map(function (f) {
      return '<button class="filter" type="button" data-filter="' + f[0] + '" aria-pressed="' + (filterState === f[0]) + '">' + f[1] + '</button>';
    }).join('');

    var note = SECTION_NOTES[id] || '';
    if (id === 'search') note = list.length + ' result' + (list.length === 1 ? '' : 's') + ' for "' + esc(query) + '"';
    if (hiddenOtps) note += ' ' + hiddenOtps + ' older code' + (hiddenOtps === 1 ? ' is' : 's are') + ' hidden.';

    var body;
    if (id === 'opportunities' && list.length) {
      var withCards = list.filter(parseCard);
      var without = list.filter(function (m) { return !parseCard(m); });
      body = (withCards.length ? '<div class="scards stagger">' + withCards.map(function (m) { return smartCard(m); }).join('') + '</div>' : '') +
        (without.length ? '<h2 class="sub-head">Other opportunity emails</h2><div class="panel"><ul class="mail-list">' + without.map(function (m) { return mailRow(m); }).join('') + '</ul></div>' : '');
    } else {
      body = list.length
        ? '<div class="panel"><ul class="mail-list stagger">' + list.map(function (m) { return mailRow(m, filterState === 'action' ? actionWhy(m) : ''); }).join('') + '</ul></div>'
        : '<div class="panel empty">' + icon(id === 'search' ? 'search' : 'inbox') + '<div>Nothing here.</div></div>';
    }
    if (id === 'otp') body = otpHero() + body;

    return { title: title, html: '<div class="page"><div class="toolbar" role="group" aria-label="Filter">' + filters + '</div>' + subChips +
      (note ? '<p class="section-note">' + note + '</p>' : '') + body + '</div>' };
  }

  // ---------- Smart cards ----------
  var NM = 'Not mentioned';
  function parseCard(m) {
    if (!m.card) return null;
    try { var c = JSON.parse(m.card); return c.failed ? null : c; } catch (e) { return null; }
  }
  function calendarLink(c, m) {
    var start = c.event_start_iso || c.deadline_iso || m.deadline;
    if (!start) return '';
    var s = new Date(start);
    var e = new Date(s.getTime() + 3600e3);
    function fmt(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    var title = c.event_start_iso ? c.event_name : 'Deadline: ' + c.event_name;
    var details = [c.summary, c.form_link !== NM ? 'Register: ' + c.form_link : '', 'From: ' + m.fromName].filter(Boolean).join('\n');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) +
      '&dates=' + fmt(s) + '/' + fmt(e) + '&details=' + encodeURIComponent(details) +
      (c.venue !== NM ? '&location=' + encodeURIComponent(c.venue) : '');
  }
  function countdownChip(iso, label) {
    if (!iso) return '<span class="chip">No deadline mentioned</span>';
    var left = timeLeft(iso);
    return '<span class="chip ' + left.cls + '" data-countdown="' + esc(iso) + '">' + esc(label) + ': ' + left.text + '</span>';
  }
  function smartCard(m, full) {
    var c = parseCard(m);
    if (!c) return '';
    // Security: only open normal web links (never javascript: links).
    if (!/^https?:\/\/[^\s"'<>]+$/i.test(c.form_link || '')) c.form_link = NM;
    function field(label, value, isLink) {
      var missing = !value || value === NM;
      var shown = missing ? '<span class="nm">' + NM + '</span>' :
        (isLink ? '<a href="' + esc(value) + '" target="_blank" rel="noopener">' + esc(value.replace(/^https?:\/\//, '').slice(0, 38)) + '</a>' : esc(value));
      return '<div class="cf"><dt>' + label + '</dt><dd>' + shown + '</dd></div>';
    }
    var cal = calendarLink(c, m);
    var deadlineIso = c.deadline_iso || '';
    return '<article class="scard" style="--c:var(--opportunities)">' +
      '<header class="scard-head"><div><h3>' + esc(c.event_name) + '</h3><p class="scard-org">' + esc(c.organiser) + '</p></div>' +
        countdownChip(deadlineIso, 'Apply') + '</header>' +
      '<p class="scard-sum">' + (c.summary === NM ? '<span class="nm">' + NM + '</span>' : esc(c.summary)) + '</p>' +
      '<dl class="scard-grid">' +
        field('Date & time', c.date_time) + field('Venue', c.venue) + field('Deadline', c.registration_deadline) +
        field('Cost', c.cost) + field('Team size', c.team_size) + field('Prizes', c.prizes) +
        field('Eligibility', c.eligibility) + field('How to apply', c.how_to_apply) + field('Form', c.form_link, true) +
      '</dl>' +
      '<div class="actions scard-actions">' +
        (c.form_link !== NM ? '<a class="btn primary" href="' + esc(c.form_link) + '" target="_blank" rel="noopener">Register</a>' : '') +
        (cal ? '<a class="btn" href="' + esc(cal) + '" target="_blank" rel="noopener">' + icon('calendar') + 'Add to calendar</a>' : '') +
        (full ? '' : '<a class="btn" href="#/mail/' + esc(m.id) + '">' + icon('mail') + 'Open email</a>') +
      '</div></article>';
  }

  function otpHero() {
    if (!otpData || new Date(otpData.expiresAt) <= Date.now()) return '';
    return '<section class="otp-hero" aria-label="Latest code">' +
      '<div class="otp-from">' + icon('key') + ' Latest code from <strong>' + esc(otpData.fromName) + '</strong></div>' +
      '<div class="otp-code" id="otp-code">' + esc(otpData.code) + '</div>' +
      '<div class="otp-row"><button class="btn primary" type="button" data-copy-otp>' + icon('copy') + 'Copy</button>' +
      '<span class="otp-left" data-otp-expires="' + esc(otpData.expiresAt) + '"></span></div></section>';
  }

  function viewMail(id) {
    var m = mail.find(function (x) { return x.id === id; });
    if (!m) return '<div class="empty">That email was not found. <a href="#/">Go home</a></div>';
    if (!m.read) { m.read = true; saveFlags(m); syncFlag(m, 'read'); }
    var s = SECTIONS[m.section];
    var moves = Object.keys(SECTIONS).filter(function (k) { return k !== m.section; }).map(function (k) {
      return '<button class="filter" type="button" data-move="' + k + '">' + esc(SECTIONS[k].name) + '</button>';
    }).join('');
    var tb = function (act, ic, label, extra) {
      return '<button class="tbtn" type="button" data-' + act + ' title="' + label + '" aria-label="' + label + '"' + (extra || '') + '>' + icon(ic) + '<span>' + label + '</span></button>';
    };
    return '<article class="page detail reader-page" data-id="' + esc(m.id) + '">' +
      '<div class="reader-top">' +
        '<a class="back" href="#/s/' + m.section + '">' + icon('back') + esc(s.name) + '</a>' +
        '<div class="reader-tools">' +
          '<button class="tbtn icon-only" type="button" data-act="star" title="Star" aria-label="Star" aria-pressed="' + !!m.starred + '">' + icon('star', m.starred ? 'star-on' : '') + '</button>' +
          '<button class="tbtn icon-only" type="button" data-act="pin" title="Pin" aria-label="Pin" aria-pressed="' + !!m.pinned + '">' + icon('pin', m.pinned ? 'pin-on' : '') + '</button>' +
          '<button class="tbtn icon-only" type="button" data-act="unread" title="Mark unread" aria-label="Mark unread">' + icon('mail') + '</button>' +
          '<a class="tbtn icon-only" href="' + esc(gmailLink(m)) + '" target="_blank" rel="noopener" title="Open in Gmail" aria-label="Open in Gmail">' + icon('external') + '</a>' +
        '</div></div>' +
      '<h1 class="reader-subject">' + esc(m.subject) + ' <span class="sec-pill" style="--c:' + s.color + '">' + esc(s.name) + '</span></h1>' +
      '<div class="detail-from" style="--c:' + s.color + '"><span class="avatar" aria-hidden="true">' + esc((m.fromName || m.from).charAt(0).toUpperCase()) + '</span>' +
        '<div class="who-wrap"><div class="who">' + esc(m.fromName) + ' <span class="addr">&lt;' + esc(m.from) + '&gt;</span></div>' +
        '<div class="addr" id="reader-to">' + fullDate(m.date) + '</div></div></div>' +
      (m.deadline ? '<p class="reader-due"><span class="chip ' + timeLeft(m.deadline).cls + '">' + icon('calendar') + esc(m.deadlineLabel || 'Deadline') + ': ' + fullDate(m.deadline) + ' · ' + timeLeft(m.deadline).text + '</span></p>' : '') +
      (m.section === 'opportunities' ? smartCard(m, true) : '') +
      (m.section !== 'otp' ? '<div class="ai-strip"><span class="ai-strip-label">' + icon('spark') + 'Assistant</span>' +
        '<button class="ai-pill" type="button" data-ask="summary">Summarise</button>' +
        '<button class="ai-pill" type="button" data-ask="Help me reply to this email">Draft a reply</button>' +
        '<button class="ai-pill" type="button" data-ask="What do I need to do for this email, and by when?">What do I need to do?</button></div>' : '') +
      '<div class="reader" id="reader"><div class="reader-loading"><span class="skel-line"></span><span class="skel-line"></span><span class="skel-line short"></span></div></div>' +
      '<div class="reader-actions">' + tb('reply', 'reply', 'Reply') + tb('replyall', 'replyAll', 'Reply all') + tb('forward', 'forward', 'Forward') + '</div>' +
      '<div id="composer"></div>' +
      '<details class="why"><summary><strong>Why it is in ' + esc(s.name) + '</strong> · move it</summary><p>' + esc(m.reason) + '</p>' +
        '<div style="margin-top:8px">Wrong section? Move it, and mail from this sender will go there from now on:</div>' +
        '<div class="move-row">' + moves + '</div></details>' +
      '</article>';
  }

  // ---------- Reading the whole email inside Smart Mail ----------
  var readerCache = {};
  var imagesOk = store.get('sm-img-ok', {});
  function gmailLink(m) {
    var who = (api && api.google && GM && GM.email && GM.email()) || '';
    return 'https://mail.google.com/mail/u/' + (who ? '?authuser=' + encodeURIComponent(who) : '0/') + '#all/' + encodeURIComponent(m.thread || m.id);
  }
  function fetchMessage(m) {
    if (readerCache[m.id]) return Promise.resolve(readerCache[m.id]);
    var p;
    if (api && api.google && GM.message) p = GM.message(m.id);
    else if (api && api.url) p = callApi({ action: 'message', id: m.id });
    else p = Promise.resolve({ ok: true, demo: true, text: (m.body || m.snippet || ''), html: m.html || '', attachments: m.attachments || [],
      headers: { from: (m.fromName || '') + ' <' + m.from + '>', to: 'you@srmap.edu.in', subject: m.subject, date: m.date } });
    return p.then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || 'Could not open this email');
      readerCache[m.id] = r;
      return r;
    });
  }
  function fileSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : (n || 0) + ' B'; }
  function linkify(t) {
    return esc(t).replace(/(https?:\/\/[^\s<>"')\]]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  // Plain text: quoted history folded away, links clickable.
  function textBody(t) {
    var lines = String(t || '').replace(/\r/g, '').split('\n');
    var cut = -1;
    for (var i = 0; i < lines.length; i++) {
      if (/^On .{6,120} wrote:\s*$/.test(lines[i]) || /^-{2,} ?(Original|Forwarded) Message ?-{2,}/i.test(lines[i]) || (/^>/.test(lines[i]) && i > 2)) { cut = i; break; }
    }
    var main = cut > 0 ? lines.slice(0, cut) : lines;
    var html = '<div class="text-body">' + linkify(main.join('\n').trim()) + '</div>';
    if (cut > 0) html += '<details class="quoted"><summary>Show earlier messages</summary><div class="text-body">' + linkify(lines.slice(cut).join('\n')) + '</div></details>';
    return html;
  }
  // HTML email goes into a locked frame: no scripts, no forms, links open in a new tab.
  function htmlDoc(html, atts, allowImages) {
    var byCid = {};
    (atts || []).forEach(function (a) { if (a.cid && a.data) byCid[a.cid] = 'data:' + (a.type || 'image/png') + ';base64,' + a.data.replace(/\s/g, ''); });
    var clean = String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<(iframe|object|embed|frame|frameset|applet)[\s\S]*?(<\/\1>|>)/gi, '')
      .replace(/<meta[^>]*http-equiv[^>]*>/gi, '')
      .replace(/<base[^>]*>/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')
      .replace(/(["'(])cid:([^"')\s]+)/gi, function (a, q, id) { return byCid[id] ? q + byCid[id] : q + 'about:blank'; });
    // Remote styles and fonts count as pictures: they also tell the sender you opened the email.
    var csp = "default-src 'none'; form-action 'none'; style-src 'unsafe-inline'" + (allowImages ? ' https:' : '') + '; font-src data:' + (allowImages ? ' https:' : '') +
      '; img-src data:' + (allowImages ? ' https: http:' : '') + ';';
    return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '">' +
      '<base target="_blank"><meta name="viewport" content="width=device-width">' +
      '<style>html,body{margin:0;background:#fff;color:#1f2328}body{padding:20px 22px;font:15px/1.6 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;overflow-wrap:anywhere}' +
      'img{max-width:100%!important;height:auto!important}table{max-width:100%!important}a{color:#0b57d0}pre{white-space:pre-wrap}blockquote{margin:0 0 0 8px;padding-left:12px;border-left:3px solid #d0d7de;color:#57606a}</style></head><body>' +
      clean + '</body></html>';
  }
  function fitFrame(f) {
    try {
      var d = f.contentDocument;
      if (!d || !d.documentElement) return;
      var h = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0);
      f.style.height = Math.min(Math.max(h + 4, 80), 20000) + 'px';
    } catch (e) { f.style.height = '70vh'; }
  }
  function loadReader(m) {
    var box = document.getElementById('reader');
    if (!box) return;
    fetchMessage(m).then(function (r) {
      box = document.getElementById('reader');
      if (!box || parseRoute().id !== m.id) return;
      var h = r.headers || {};
      var toEl = document.getElementById('reader-to');
      if (toEl && h.to) toEl.innerHTML = 'to ' + esc(h.to.replace(/"/g, '').slice(0, 160)) + (h.cc ? ', cc ' + esc(h.cc.replace(/"/g, '').slice(0, 120)) : '') + ' · ' + fullDate(m.date);
      var files = (r.attachments || []).filter(function (a) { return !(a.cid && /^image\//.test(a.type) && r.html && r.html.indexOf('cid:' + a.cid) >= 0); });
      var trusted = /@(srmap\.edu\.in|google\.com|github\.com)$/i.test(m.from) || imagesOk[m.from];
      var remote = /<img[^>]+src\s*=\s*["']?https?:/i.test(r.html || '') || /url\(\s*["']?https?:/i.test(r.html || '');
      var html = '';
      if (r.html && remote && !trusted) {
        html += '<div class="img-bar">' + icon('image') + '<span>Pictures are hidden to protect your privacy.</span>' +
          '<button class="mini-btn" type="button" data-images="once">Show pictures</button>' +
          '<button class="mini-btn" type="button" data-images="always">Always for this sender</button></div>';
      }
      html += r.html ? '<iframe class="mail-frame" title="Email" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe>'
        : textBody(r.text || m.snippet || '(No text in this email)');
      if (files.length) {
        html += '<div class="att-head">' + icon('clip') + files.length + ' attachment' + (files.length > 1 ? 's' : '') + '</div><div class="att-list">' +
          files.map(function (a, i) {
            var isImg = /^image\//.test(a.type), isPdf = /pdf/.test(a.type) || /\.pdf$/i.test(a.name);
            return '<button class="att" type="button" data-att="' + i + '" title="Open ' + esc(a.name) + '">' +
              '<span class="att-ic' + (isPdf ? ' pdf' : isImg ? ' img' : '') + '">' + (isPdf ? 'PDF' : icon(isImg ? 'image' : 'file')) + '</span>' +
              '<span class="att-name">' + esc(a.name) + '</span><span class="att-size">' + fileSize(a.size) + '</span></button>';
          }).join('') + '</div>';
      }
      box.innerHTML = html;
      box._files = files;
      box._msg = r;
      var f = box.querySelector('iframe');
      if (f) {
        f.addEventListener('load', function () {
          fitFrame(f);
          try {
            var d = f.contentDocument;
            if (window.ResizeObserver && d.body) new ResizeObserver(function () { fitFrame(f); }).observe(d.body);
            Array.prototype.forEach.call(d.images, function (img) { img.addEventListener('load', function () { fitFrame(f); }); });
          } catch (e) { /* fine */ }
        });
        f.srcdoc = htmlDoc(r.html, r.attachments, trusted);
      }
    }).catch(function (err) {
      box = document.getElementById('reader');
      if (!box) return;
      box.innerHTML = textBody(m.snippet || '') + '<p class="hint reader-err">Couldn\'t load the full email (' + esc(err.message) + '). ' +
        '<button class="mini-btn" type="button" data-reader-retry>Try again</button> or <a href="' + esc(gmailLink(m)) + '" target="_blank" rel="noopener">open it in Gmail</a>.</p>';
    });
  }
  function b64Blob(data, type) {
    var bin = atob(String(data).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type || 'application/octet-stream' });
  }
  function openAttachment(m, a) {
    // Only plain pictures and PDFs open in a tab. Anything else (SVG and HTML can carry code) is downloaded.
    var view = /^image\/(png|jpe?g|gif|webp|bmp|avif)$/i.test(a.type) || /^application\/pdf$/i.test(a.type) || /\.pdf$/i.test(a.name);
    var win = view ? window.open('', '_blank') : null;
    if (win) win.document.write('<p style="font:16px system-ui;padding:24px">Opening ' + esc(a.name) + '…</p>');
    var got = a.data ? Promise.resolve({ ok: true, data: a.data }) :
      !a.id ? Promise.reject(new Error('Not available')) :
      api && api.google ? GM.attachment(m.id, a.id) : api && api.url ? callApi({ action: 'attachment', id: m.id, att: a.id }) : Promise.reject(new Error('Demo mode'));
    toast('Opening ' + a.name + '…');
    got.then(function (r) {
      if (!r.ok) throw new Error(r.error || 'failed');
      var type = !view ? 'application/octet-stream' : /pdf/i.test(a.type) || /\.pdf$/i.test(a.name) ? 'application/pdf' : a.type;
      var url = URL.createObjectURL(b64Blob(r.data, type));
      if (win) { win.location.href = url; }
      else { var l = document.createElement('a'); l.href = url; l.download = a.name; document.body.appendChild(l); l.click(); l.remove(); }
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
    }).catch(function (err) { if (win) win.close(); toast('Could not open it: ' + err.message); });
  }

  // ---------- Reply / reply all / forward, inside the app ----------
  function addrOnly(list) {
    return String(list || '').split(',').map(function (x) { var mm = /<([^>]+)>/.exec(x); return (mm ? mm[1] : x).trim(); })
      .filter(function (x) { return /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(x); });
  }
  function myAddr() { return String((GM && GM.email && GM.email()) || store.get('sm-me', '') || '').toLowerCase(); }
  function openComposer(m, kind, presetBody) {
    var box = document.getElementById('composer');
    if (!box) return;
    var r = readerCache[m.id] || { headers: {} };
    var h = r.headers || {};
    var me = myAddr();
    var to = [], cc = [];
    var subj = String(h.subject || m.subject || '');
    if (kind === 'forward') {
      subj = /^fwd?:/i.test(subj) ? subj : 'Fwd: ' + subj;
    } else {
      to = addrOnly(h.replyTo || h.from || m.from);
      if (!to.length) to = [m.from];
      if (kind === 'replyall') {
        cc = addrOnly(h.to).concat(addrOnly(h.cc)).filter(function (x) { return x.toLowerCase() !== me && to.indexOf(x) < 0; });
      }
      subj = /^re:/i.test(subj) ? subj : 'Re: ' + subj;
    }
    var quoteText = String(r.text || '').trim() || String(r.html || '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim() || m.snippet || '';
    var tail = kind === 'forward'
      ? '\n\n---------- Forwarded message ----------\nFrom: ' + (h.from || m.from) + '\nDate: ' + (h.date || fullDate(m.date)) + '\nSubject: ' + (h.subject || m.subject) + '\nTo: ' + (h.to || '') + '\n\n' + quoteText.slice(0, 8000)
      : '\n\nOn ' + fullDate(m.date) + ', ' + (m.fromName || m.from) + ' wrote:\n' + quoteText.slice(0, 4000).split('\n').map(function (l) { return '> ' + l; }).join('\n');
    var label = { reply: 'Reply', replyall: 'Reply all', forward: 'Forward' }[kind];
    box.innerHTML = '<form class="composer" autocomplete="off">' +
      '<div class="comp-head"><strong>' + icon(kind === 'forward' ? 'forward' : kind === 'replyall' ? 'replyAll' : 'reply') + label + '</strong>' +
        '<button class="tbtn icon-only" type="button" data-comp-close aria-label="Discard">' + icon('x') + '</button></div>' +
      '<label class="comp-row"><span>To</span><input name="to" value="' + esc(to.join(', ')) + '" placeholder="name@srmap.edu.in" inputmode="email"></label>' +
      '<label class="comp-row"' + (cc.length ? '' : ' hidden') + '><span>Cc</span><input name="cc" value="' + esc(cc.join(', ')) + '"></label>' +
      '<label class="comp-row"><span>Subject</span><input name="subject" value="' + esc(subj) + '"></label>' +
      '<textarea name="body" rows="8" placeholder="Write your message…">' + esc(presetBody || '') + '</textarea>' +
      '<details class="quoted"><summary>' + (kind === 'forward' ? 'Forwarded message (included)' : 'Earlier message (included)') + '</summary><div class="text-body">' + esc(tail.trim()) + '</div></details>' +
      (kind === 'forward' && (r.attachments || []).some(function (a) { return !a.cid; }) ? '<p class="hint">Attachments are not forwarded from here. To forward them, use Open in Gmail.</p>' : '') +
      '<div class="comp-foot"><button class="btn primary" type="submit">' + icon('send') + 'Send</button>' +
        '<button class="btn ai-soft" type="button" data-comp-ai>' + icon('spark') + 'Write it for me</button>' +
        '<span class="comp-status" aria-live="polite"></span></div></form>';
    var form = box.querySelector('form');
    form._tail = tail; form._kind = kind; form._mid = m.id;
    form._thread = r.threadId || m.thread || '';
    form._irt = h.messageId || '';
    form._refs = h.references || '';
    var bodyEl = form.querySelector('textarea');
    setTimeout(function () { (kind === 'forward' ? form.querySelector('[name=to]') : bodyEl).focus(); bodyEl.setSelectionRange(0, 0); }, 50);
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  var pendingSend = null;
  function sendComposer(form) {
    var st = form.querySelector('.comp-status');
    var btn = form.querySelector('[type=submit]');
    if (pendingSend) { clearTimeout(pendingSend.t); pendingSend = null; btn.innerHTML = icon('send') + 'Send'; st.textContent = 'Not sent.'; form.classList.remove('sending'); return; }
    var to = addrOnly(form.to.value.replace(/;/g, ','));
    var cc = addrOnly(form.cc.value.replace(/;/g, ','));
    if (!to.length || to.length !== form.to.value.split(/[,;]/).filter(function (x) { return x.trim(); }).length) { st.textContent = 'Check the To address.'; form.to.focus(); return; }
    if (!form.body.value.trim()) { st.textContent = 'Write a message first.'; form.body.focus(); return; }
    var out = { to: to.join(', '), cc: cc.join(', '), subject: form.subject.value.trim(), body: form.body.value.trim() + form._tail };
    if (form._kind !== 'forward') { out.threadId = form._thread; out.inReplyTo = form._irt; out.references = form._refs; }
    // 5 seconds to change your mind.
    var left = 5;
    form.classList.add('sending');
    btn.innerHTML = 'Undo (' + left + ')';
    st.textContent = 'Sending to ' + out.to + '…';
    function tick() {
      left--;
      if (left > 0) { btn.innerHTML = 'Undo (' + left + ')'; pendingSend.t = setTimeout(tick, 1000); return; }
      pendingSend = null;
      btn.disabled = true; btn.innerHTML = 'Sending…';
      window.SM.send(out).then(function () {
        form.parentNode.innerHTML = '<div class="sent-note">' + icon('send') + 'Sent to ' + esc(out.to) + '. It\'s in your Gmail Sent folder.</div>';
        log('You sent "' + out.subject + '" to ' + out.to + ' from Smart Mail.');
        toast('Sent');
      }).catch(function (err) {
        btn.disabled = false; btn.innerHTML = icon('send') + 'Send'; form.classList.remove('sending');
        st.textContent = err && err.message === 'demo' ? 'Demo mode: connect your mail to send.' : 'Not sent: ' + ((err && err.message) || 'try again') + '.';
      });
    }
    pendingSend = { t: setTimeout(tick, 1000) };
  }
  $('#main').addEventListener('submit', function (e) {
    if (!e.target.classList.contains('composer')) return;
    e.preventDefault();
    sendComposer(e.target);
  });

  function viewActivity() {
    var rows = activity.map(function (a) {
      return '<li><time datetime="' + esc(a.at) + '">' + esc(timeAgo(a.at)) + ' ago</time><span>' + esc(a.text) + '</span></li>';
    }).join('');
    return '<div class="page"><p class="section-note">Every sort, move and correction, newest first.</p>' +
      '<div class="panel"><ul class="log">' + (rows || '<li>No activity yet.</li>') + '</ul></div></div>';
  }

  function viewMore() {
    var c = counts();
    function row(href, ic, label, sub, color) {
      return '<li><a class="mail" href="' + href + '" style="--c:' + color + '"><span class="avatar" aria-hidden="true">' + icon(ic) + '</span>' +
        '<span><span class="mail-subject" style="display:block;font-weight:600">' + label + '</span><span class="mail-snippet" style="display:block">' + sub + '</span></span><span></span></a></li>';
    }
    return '<div class="page"><div class="panel"><ul class="mail-list stagger">' +
      row('#/s/otp', 'key', 'OTPs & Codes', 'Login and verification codes, hidden after 10 minutes', 'var(--otp)') +
      row('#/s/other', 'inbox', 'Other', c.total.other + ' emails the sorter was not sure about', 'var(--other)') +
      row('#/s/starred', 'star', 'Starred', 'Starred and pinned emails', '#f59e0b') +
      row('#/s/junk', 'archive', 'Junk', c.total.junk + ' archived, never deleted', 'var(--junk)') +
      row('#/activity', 'list', 'Activity log', 'What was sorted where, and why', 'var(--accent)') +
      row('#/3d', 'orbit', '3D Galaxy', 'Fly through your inbox in 3D', '#a78bfa') +
      row('#/digest', 'moon', 'Daily digest', 'Your 8 PM summary', '#6366f1') +
      (serverState.admin ? row('#/members', 'shield', 'Members', 'Admin: who uses Smart Mail, block or remove', '#ef4444') : '') +
      row('#/settings', 'gear', 'Settings', 'Notifications, pause, install the app', '#64748b') +
      row('#/help', 'help', 'Help', 'How to use, privacy, cost (free)', '#0ea5e9') +
      '</ul></div></div>';
  }

  // ---------- Settings, digest and help (Phase 4 and 5) ----------
  var serverState = store.get('sm-state', { paused: false, notify: null, devices: 0, digest: null });
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; if (parseRoute().name === 'settings') render(); });
  window.addEventListener('appinstalled', function () { deferredInstall = null; toast('Smart Mail is installed'); });

  // The background worker needs the connection to fetch notification text.
  function idb(mode, fn) {
    return new Promise(function (resolve) {
      if (!('indexedDB' in window)) return resolve(null);
      var req = indexedDB.open('smart-mail', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
      req.onerror = function () { resolve(null); };
      req.onsuccess = function () {
        var tx = req.result.transaction('kv', mode);
        var out = fn(tx.objectStore('kv'));
        tx.oncomplete = function () { resolve(out && out.result); };
        tx.onerror = function () { resolve(null); };
      };
    });
  }
  function idbSet(key, value) { return idb('readwrite', function (s) { s.put(value, key); }); }
  function idbClear() { return idb('readwrite', function (s) { s.clear(); }); }
  if (api) idbSet('api', api);

  function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function pushSupport() {
    if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ok';
    return isIos() && !isStandalone() ? 'ios-install' : 'none';
  }
  function deviceName() {
    var ua = navigator.userAgent;
    var os = /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' :
      /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Device';
    var br = /edg\//i.test(ua) ? 'Edge' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : '';
    return (os + ' ' + br).trim();
  }
  function keyBytes(b64) {
    var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function currentSub() {
    if (pushSupport() !== 'ok') return Promise.resolve(null);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).catch(function () { return null; });
  }
  function enablePush() {
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser or phone settings, then try again.');
      return callApi({ action: 'vapidKey' });
    }).then(function (r) {
      return navigator.serviceWorker.ready.then(function (reg) {
        return reg.pushManager.getSubscription().then(function (old) { return old ? old.unsubscribe() : true; }).then(function () {
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(r.key) });
        });
      });
    }).then(function (sub) {
      return idbSet('api', api).then(function () { return idbSet('since', Date.now()); }).then(function () {
        return callApi({ action: 'subscribe', endpoint: sub.endpoint, device: deviceName() });
      });
    }).then(function (r) { serverState.devices = r.devices; saveState(); store.set('sm-push-sync', new Date().toDateString()); });
  }
  function disablePush() {
    return currentSub().then(function (sub) {
      if (!sub) return null;
      var endpoint = sub.endpoint;
      return sub.unsubscribe().then(function () { return api ? callApi({ action: 'unsubscribe', endpoint: endpoint }) : null; });
    }).then(function (r) { if (r) { serverState.devices = r.devices; saveState(); } });
  }
  function saveState() { store.set('sm-state', serverState); }

  function toggle(key, on, label, sub) {
    return '<label class="switch-row"><span><strong>' + label + '</strong>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' +
      '<input type="checkbox" role="switch" data-notify="' + key + '"' + (on ? ' checked' : '') + (api && !api.google ? '' : ' disabled') + '><i aria-hidden="true"></i></label>';
  }

  function viewSettings() {
    var n = serverState.notify || { academics: true, opportunities: true, personal: true, otp: true, other: false, digest: true };
    var support = pushSupport();
    var pushBlock;
    if (!api) pushBlock = '<p class="hint">Sign in first to get notifications.</p>';
    else if (api.google) pushBlock = '<p class="hint">Notifications are coming soon for Google sign-in. New mail is sorted every time you open Smart Mail.</p>';
    else if (support === 'ios-install') pushBlock = '<p class="hint">On iPhone and iPad, notifications work after you install the app: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>, open Smart Mail from your Home Screen, then come back here.</p>';
    else if (support === 'none') pushBlock = '<p class="hint">This browser cannot show notifications. Try Chrome, Edge, Firefox or Safari (on iPhone/iPad: install the app first).</p>';
    else pushBlock = '<p id="push-status" class="status-line">Checking…</p>' +
      '<div class="actions"><button class="btn primary" type="button" data-setting="push-on" id="push-on" hidden>Turn on notifications</button>' +
      '<button class="btn" type="button" data-setting="push-test" id="push-test" hidden>Send a test</button>' +
      '<button class="btn" type="button" data-setting="push-off" id="push-off" hidden>Turn off on this device</button></div>';

    var install;
    if (isStandalone()) install = '<p class="status-line ok">✓ Installed. You are using the Smart Mail app.</p>';
    else if (deferredInstall) install = '<p class="hint">Add Smart Mail to this device as an app with its own icon.</p><div class="actions"><button class="btn primary" type="button" data-setting="install">Install Smart Mail</button></div>';
    else if (isIos()) install = '<ol class="steps"><li>Open this page in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button (square with an arrow).</li><li>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li><li>Open Smart Mail from your Home Screen.</li></ol>';
    else if (/android/i.test(navigator.userAgent)) install = '<ol class="steps"><li>Open this page in <strong>Chrome</strong>.</li><li>Tap the <strong>⋮</strong> menu.</li><li>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</li></ol>';
    else install = '<ol class="steps"><li>In Chrome or Edge, click the <strong>install icon</strong> at the right end of the address bar.</li><li>Click <strong>Install</strong>. Smart Mail gets its own icon and window.</li></ol>';

    return '<div class="page settings">' +
      '<section class="panel set-card"><h2>' + icon('bell') + 'Notifications</h2>' + pushBlock +
        '<div class="switches">' +
          toggle('academics', n.academics, 'Exams & Academics', 'Every new academic email') +
          toggle('opportunities', n.opportunities, 'Opportunities', 'Hackathons, internships, events') +
          toggle('personal', n.personal !== false, 'Personal', 'Mail from friends, classmates and teachers') +
          toggle('otp', n.otp, 'OTPs & Codes', 'Says "New OTP from …", never the code') +
          toggle('other', n.other, 'Other', 'Everything else (off by default)') +
          toggle('digest', n.digest, '8 PM daily digest', 'A short summary of your day at 8 PM') +
        '</div>' +
        (api && !api.google ? '<p class="hint">' + (serverState.devices || 0) + ' device' + (serverState.devices === 1 ? '' : 's') + ' getting notifications.</p>' : '') +
      '</section>' +
      '<section class="panel set-card"><h2>' + icon('spark') + 'Sorting</h2>' +
        (api && api.google ? '<p class="status-line ok">● New mail is sorted while Smart Mail is open (checked every 20 seconds).</p>' +
          '<div class="actions"><button class="btn" type="button" data-setting="check">Check mail now</button></div>' :
        api ? '<p class="status-line ' + (serverState.paused ? 'warn' : 'ok') + '">' + (serverState.paused ? '⏸ Paused. New mail is not being sorted.' : '● Running. New mail is checked every minute.') + '</p>' +
          '<div class="actions"><button class="btn' + (serverState.paused ? ' primary' : '') + '" type="button" data-setting="' + (serverState.paused ? 'resume' : 'pause') + '">' + (serverState.paused ? 'Resume sorting' : 'Pause sorting') + '</button>' +
          '<button class="btn" type="button" data-setting="check">Check mail now</button></div>'
          : '<p class="hint">Showing sample mail. Connect your college mail to start sorting.</p>') +
      '</section>' +
      '<section class="panel set-card"><h2>' + icon('download') + 'Install as an app</h2>' + install + '</section>' +
      '<section class="panel set-card"><h2>' + icon('shield') + 'This device</h2>' +
        (api && api.google ? '<p class="status-line ok">✓ Signed in as ' + esc(GM.email()) + '</p><p class="hint">Sign out if this is not your device.</p>' +
          '<div class="actions"><button class="btn danger" type="button" data-setting="disconnect">Sign out</button></div>' :
        api ? '<p class="status-line ok">✓ Connected to your college mail.</p><p class="hint">Your secret key is saved only in this browser. Disconnect if this is not your device.</p>' +
          '<div class="actions"><button class="btn danger" type="button" data-setting="disconnect">Disconnect this device</button>' +
          '<button class="btn" type="button" data-setting="copylink">Copy my connect link</button>' +
          '<button class="btn danger" type="button" data-setting="rotate">Sign out all other devices</button></div>' +
          '<p class="hint">Lost a phone, or shared your link by mistake? "Sign out all other devices" makes a new secret key right away. Only this device stays signed in.</p>'
          : '<p class="hint">Not connected. Showing sample mail.</p><div class="actions"><button class="btn primary" type="button" data-setting="signin">Sign in or create my Smart Mail</button></div>') +
      '</section>' +
      '<p class="hint center"><a href="#/help">How to use Smart Mail →</a></p>' +
      '</div>';
  }

  // Once a day, quietly make sure the server still knows this device (for example
  // after "Sign out all other devices"), so notifications keep working.
  function syncPush() {
    if (!api || api.google || pushSupport() !== 'ok' || Notification.permission !== 'granted') return;
    var today = new Date().toDateString();
    if (store.get('sm-push-sync', '') === today) return;
    currentSub().then(function (sub) {
      if (!sub) return;
      return idbSet('api', api).then(function () {
        return callApi({ action: 'subscribe', endpoint: sub.endpoint, device: deviceName() });
      }).then(function (r) { serverState.devices = r.devices; saveState(); store.set('sm-push-sync', today); });
    }).catch(function () {});
  }

  function refreshPushStatus() {
    var el = $('#push-status');
    if (!el) return;
    currentSub().then(function (sub) {
      var on = !!sub && Notification.permission === 'granted';
      el.textContent = Notification.permission === 'denied' ? 'Blocked. Allow notifications for this site in your settings.' :
        on ? '🔔 On for this device.' : 'Off for this device.';
      el.className = 'status-line ' + (on ? 'ok' : '');
      $('#push-on').hidden = on;
      $('#push-off').hidden = !on;
      $('#push-test').hidden = !on;
    });
  }

  function handleSetting(what, btn) {
    function busy(p, done) {
      btn.disabled = true;
      return p.then(function (r) { if (done) done(r); }).catch(function (err) { toast(err.message || 'Something went wrong'); })
        .then(function () { btn.disabled = false; render(); });
    }
    if (what === 'push-on') return busy(enablePush(), function () { toast('Notifications are on'); });
    if (what === 'push-off') return busy(disablePush(), function () { toast('Notifications are off on this device'); });
    if (what === 'push-test') return busy(callApi({ action: 'testPush' }), function (r) { toast(r.sent ? 'Test sent. It should appear in a few seconds.' : 'Could not reach this device. Turn notifications off and on again.'); });
    if (what === 'pause' || what === 'resume') return busy(callApi({ action: what }), function (r) { serverState.paused = r.paused; saveState(); toast(r.paused ? 'Sorting paused' : 'Sorting resumed'); });
    if (what === 'check') return busy(checkNow(), function () { toast('Checked'); });
    if (what === 'install' && deferredInstall) {
      deferredInstall.prompt();
      return deferredInstall.userChoice.then(function () { deferredInstall = null; render(); });
    }
    if (what === 'copylink') {
      var link = location.origin + location.pathname + '#connect=' + encodeURIComponent(btoa(api.url + '|' + api.token));
      navigator.clipboard.writeText(link).then(function () { toast('Copied. Open it only on YOUR devices. Never send it to anyone.'); },
        function () { toast('Could not copy on this device.'); });
      return;
    }
    if (what === 'rotate') {
      if (!confirm('Sign out every other device? Any copy of your connect link stops working right away. This device stays signed in.')) return;
      return busy(currentSub().then(function (sub) {
        var hadPush = !!sub;
        return callApi({ action: 'rotateKey' }).then(function (r) {
          api = { url: api.url, token: r.token };
          store.set('sm-api', api);
          return idbSet('api', api).then(function () { return hadPush ? enablePush().catch(function () {}) : null; });
        });
      }), function () { toast('Done. All other devices are signed out.'); });
    }
    if (what === 'signin') { localStorage.removeItem('sm-demo'); showAuth('welcome'); return; }
    if (what === 'members-refresh') { members = null; render(); return; }
    if (what === 'copy-app-link') {
      navigator.clipboard.writeText(location.origin + '/').then(function () { toast('Copied. Send it to friends: they tap "Sign in with Google".'); }, function () { toast(location.origin); });
      return;
    }
    if (what === 'ann-hide') { store.set('sm-ann-hidden', serverState.announcement && serverState.announcement.id); render(); return; }
    if (what === 'ann-post' || what === 'ann-clear') {
      var text = what === 'ann-clear' ? '' : ($('#ann-text') || {}).value || '';
      if (what === 'ann-post' && !text.trim()) { toast('Write a message first'); return; }
      return busy(callApi({ action: 'announce', text: text }), function (r) {
        serverState.announcement = r.announcement || null; membersInfo.announcement = r.announcement || null; saveState();
        toast(r.announcement ? 'Posted. Everyone sees it on their Home page.' : 'Announcement removed');
      });
    }
    if (what === 'disconnect') {
      if (!confirm(api.google ? 'Sign out of Smart Mail on this device?' : 'Disconnect this device? You will need the connect link again to see your mail here.')) return;
      return disablePush().catch(function () {}).then(function () {
        if (api.google) return GM.signOut();
      }).then(function () {
        ['sm-api', 'sm-cache', 'sm-state', 'sm-activity', 'sm-flags'].forEach(function (k) { localStorage.removeItem(k); });
        return idbClear();
      }).then(function () { location.replace(location.pathname + '#/'); location.reload(); });
    }
  }

  function viewDigest() {
    var d = serverState.digest;
    var body;
    if (!api) body = '<p class="hint">Sign in to get a digest every evening at 8 PM.</p>';
    else if (api.google) body = '<p class="hint">The 8 PM digest is coming soon for Google sign-in. Your deadlines are on the Home page.</p>';
    else if (!d) body = '<p class="hint">Your first digest arrives today at 8 PM. Tap below to see what it would say right now.</p>';
    else {
      body = '<p class="digest-when">' + esc(fullDate(d.at)) + '</p><p class="digest-body">' + esc(d.body) + '</p>' +
        '<div class="digest-stats">' + ['academics', 'opportunities', 'personal', 'other'].map(function (k) {
          return '<span style="--c:' + SECTIONS[k].color + '"><b>' + ((d.counts || {})[k] || 0) + '</b>' + esc(SECTIONS[k].short) + '</span>';
        }).join('') + '<span><b>' + (d.unread || 0) + '</b>Unread</span></div>' +
        ((d.deadlines || []).length ? '<h3>Deadlines in the next 3 days</h3><ul class="digest-list">' + d.deadlines.map(function (x) {
          return '<li><a href="#/mail/' + esc(x.id) + '">' + esc(x.subject) + '</a><span class="chip ' + timeLeft(x.deadline).cls + '">' + esc(timeLeft(x.deadline).text) + '</span></li>';
        }).join('') + '</ul>' : '') +
        ((d.latest || []).length ? '<h3>Important today</h3><ul class="digest-list">' + d.latest.map(function (x) {
          return '<li><a href="#/mail/' + esc(x.id) + '">' + esc(x.subject) + '</a><span class="tag">' + esc((SECTIONS[x.section] || SECTIONS.other).short) + '</span></li>';
        }).join('') + '</ul>' : '');
    }
    return '<div class="page"><section class="panel set-card digest">' +
      '<h2>' + icon('moon') + (d ? 'Latest digest' : 'Daily digest') + '</h2>' + body +
      (api && !api.google ? '<div class="actions"><button class="btn" type="button" data-setting="digest-preview">Preview today so far</button></div>' : '') +
      '</section></div>';
  }

  function viewHelp() {
    function q(title, text) { return '<details class="faq"><summary>' + title + '</summary><div>' + text + '</div></details>'; }
    return '<div class="page help">' +
      '<section class="panel set-card"><h2>' + icon('help') + 'How to use Smart Mail</h2>' +
      '<p>Smart Mail reads your college Gmail and sorts every new email into a section, about a minute after it arrives.</p>' +
      q('The sections', '<ul><li><strong>Exams & Academics</strong>: exams, timetables, classes, results, official notices.</li><li><strong>Opportunities</strong>: hackathons, internships, events. Each gets a smart card with date, deadline, venue, cost, prizes and a countdown.</li><li><strong>OTPs & Codes</strong>: the newest code shows big on Home with a Copy button and hides after 10 minutes.</li><li><strong>Other</strong>: anything the sorter is not sure about. Nothing important is ever hidden.</li><li><strong>Junk</strong>: only obvious promotions. They are archived in Gmail, never deleted.</li></ul>') +
      q('Fixing a wrong section (changing the rules)', '<p>Open the email, scroll to <strong>Wrong section?</strong> and tap the right one. Smart Mail moves it in Gmail too, and <strong>remembers</strong>: mail from that sender always goes there from now on.</p><p>Your fixes are saved in the <strong>Corrections</strong> tab of the Google Sheet "Smart Mail - Data" in your Drive. You can add a row there by hand: a sender (like <code>news@company.com</code> or <code>@company.com</code>) and the section name.</p>') +
      q('Notifications and the 8 PM digest', '<p>Go to <a href="#/settings">Settings</a> and tap <strong>Turn on notifications</strong> on each device. Choose which sections notify you. At 8 PM you get a short summary of the day; it is also on the <a href="#/digest">Digest</a> page.</p><p>On iPhone and iPad, install the app to your Home Screen first (Settings shows how).</p><p>For your privacy, a notification never contains an OTP code, only "New OTP from …".</p>') +
      q('Pausing', '<p>Settings → <strong>Pause sorting</strong>. Nothing is sorted or labelled until you tap <strong>Resume sorting</strong>. Your mail in Gmail stays as it is.</p>') +
      q('The 3D Galaxy', '<p>Each section is a planet and every email is a card orbiting it. Drag to spin, scroll or pinch to zoom, tap a planet or card to fly to it. New mail arrives as a shooting star.</p>') +
      q('How much does it cost?', '<p><strong>₹0. It is free.</strong> It runs on Google Apps Script in your own college account (free) and the app is a free static website. No paid AI and no subscriptions.</p>') +
      q('Privacy and safety', '<ul><li>Your password is never asked for or stored. You allowed access with Google\'s own "Allow" screen.</li><li>Smart Mail reads your mail, and only changes it when you tap something: a star, read or unread, moving mail to a section (a Gmail label), or Send. It never sends by itself.</li><li>Your mail stays in your Google account. A copy of your mail list is kept only on this device so the app opens fast. No server stores your mail.</li><li>The members list keeps only your name, email, when you joined and when you were last active. Admins never see your mail.</li><li>When you ask the AI assistant something, the text of the few emails that match is sent to the AI service to answer it. OTP mail is never sent.</li><li>OTP codes are never saved or sent anywhere; they are read live and hidden after 10 minutes.</li><li>Nothing is ever deleted. Junk is only archived.</li></ul>') +
      q('Turning it off completely', '<p>Settings → <strong>Pause sorting</strong>, then <strong>Disconnect this device</strong> on each device. To remove access fully, open <strong>myaccount.google.com/permissions</strong> with your college account and remove "Smart Mail".</p>') +
      '</section></div>';
  }

  // ---------- Render ----------
  var loaded = false;
  var PAGE_TITLES = { home: 'Home', activity: 'Activity log', more: 'More', settings: 'Settings', digest: 'Daily digest', help: 'Help' };

  // ---------- 3D Galaxy ----------
  var space = null, spaceLoading = false;
  var bridge = {
    getMail: function () { return mail; },
    sections: SECTIONS,
    timeAgo: timeAgo,
    timeLeft: timeLeft
  };
  function open3d() {
    document.title = 'Mail Galaxy · Smart Mail';
    document.documentElement.classList.add('in-space');
    if (space) { space.update(); return; }
    if (spaceLoading) return;
    spaceLoading = true;
    var host = document.createElement('div');
    host.className = 'space';
    host.id = 'space';
    host.innerHTML = '<div class="space-loading"><span></span>Building your galaxy…</div>';
    document.body.appendChild(host);
    import('./space.js').then(function (mod) {
      spaceLoading = false;
      if (parseRoute().name !== '3d') { host.remove(); return; }
      space = mod;
      mod.start(host, bridge);
    }).catch(function (err) {
      spaceLoading = false;
      console.error('3D view failed', err);
      host.remove();
      toast('The 3D view could not load.');
      location.hash = '#/';
    });
  }
  function close3d() {
    document.documentElement.classList.remove('in-space');
    if (space) { space.stop(); space = null; }
    var host = $('#space');
    if (host) host.remove();
  }

  var forceMail = false;
  function render() {
    var route = parseRoute();
    if (route.name === '3d') { renderNav(route); open3d(); return; }
    close3d();
    var query = $('#search').value.trim();
    renderNav(route);
    var main = $('#main');
    var title;

    if (!loaded) {
      title = route.name === 'section' && SECTIONS[route.id] ? SECTIONS[route.id].name : (PAGE_TITLES[route.name] || 'Smart Mail');
      main.innerHTML = skeleton(route.name === 'home' ? 'home' : 'list');
    } else if (query && route.name !== 'mail') {
      var res = viewSection('search', query);
      title = res.title; main.innerHTML = res.html;
    } else if (route.name === 'section') {
      var v = viewSection(route.id);
      title = v.title || 'Smart Mail'; main.innerHTML = v.html || v;
    } else if (route.name === 'mail') {
      title = 'Mail';
      // Already reading this email (a background refresh): keep the page, so a reply being written isn't lost.
      var cur = main.querySelector('.reader-page');
      if (!cur || cur.getAttribute('data-id') !== route.id || forceMail) {
        main.innerHTML = viewMail(route.id);
        var mm = mail.find(function (x) { return x.id === route.id; });
        if (mm) loadReader(mm);
      }
      forceMail = false;
      renderNav(route);
    } else if (route.name === 'activity') {
      title = PAGE_TITLES.activity; main.innerHTML = viewActivity();
    } else if (route.name === 'more') {
      title = PAGE_TITLES.more; main.innerHTML = viewMore();
    } else if (route.name === 'settings') {
      title = PAGE_TITLES.settings; main.innerHTML = viewSettings(); refreshPushStatus();
    } else if (route.name === 'digest') {
      title = PAGE_TITLES.digest; main.innerHTML = viewDigest();
    } else if (route.name === 'help') {
      title = PAGE_TITLES.help; main.innerHTML = viewHelp();
    } else if (route.name === 'members') {
      title = 'Members'; main.innerHTML = viewMembers(); loadMembers();
    } else {
      title = 'Home'; main.innerHTML = viewHome();
    }
    $('#page-title').textContent = title;
    document.title = title + ' · Smart Mail';
  }

  // ---------- Members (admins only) ----------
  var members = null;
  var membersInfo = { owner: '', announcement: null };
  var memberQuery = '';
  function loadMembers(tries) {
    if (!api || !serverState.admin) return;
    tries = tries || 0;
    callApi({ action: 'members' }).then(function (r) {
      members = r.members || [];
      membersInfo = { owner: r.owner || '', announcement: r.announcement || null, signIns: r.signIns || [] };
      if (parseRoute().name === 'members') $('#main').innerHTML = viewMembers();
    }).catch(function (err) {
      // A network blip: try again by itself (3 times) before showing an error.
      if (tries < 3 && err && err.message !== 'Admin only') { setTimeout(function () { loadMembers(tries + 1); }, 1200); return; }
      members = 'error';
      if (parseRoute().name === 'members') $('#main').innerHTML = viewMembers();
      toast(err.message);
    });
  }
  function memberRows() {
    var STATUS = { active: ['Active', 'ok'], blocked: ['Blocked', 'warn'], removed: ['Removed', 'bad'] };
    var q = memberQuery.toLowerCase();
    var list = members.filter(function (m) { return !q || (String(m.name) + ' ' + String(m.email)).toLowerCase().indexOf(q) !== -1; });
    if (!list.length) return '<li class="member"><span></span><span class="hint">No one matches "' + esc(memberQuery) + '".</span></li>';
    var rank = { owner: 0, admin: 1, member: 2 };
    return list.slice().sort(function (a, b) {
      return (rank[a.role] - rank[b.role]) || String(b.lastSeen).localeCompare(String(a.lastSeen));
    }).map(function (m) {
      var st = STATUS[m.status] || ['?', ''];
      var id = esc(m.member);
      var btn = function (cls, attr, label) { return '<button class="btn' + cls + '" type="button" data-member="' + id + '" ' + attr + '>' + label + '</button>'; };
      var btns = '';
      if (m.role === 'owner') btns = '<span class="hint">The main admin can\'t be changed.</span>';
      else if (m.status === 'active') {
        btns = (m.role === 'admin' ? btn('', 'data-role="member"', 'Remove admin') : btn(' primary', 'data-role="admin"', icon('shield') + ' Make admin')) +
          btn('', 'data-status="blocked"', 'Block') + btn(' danger', 'data-status="removed"', 'Remove');
      } else {
        btns = btn(' primary', 'data-status="active"', m.status === 'blocked' ? 'Unblock' : 'Add back') +
          (m.status === 'blocked' ? btn(' danger', 'data-status="removed"', 'Remove') : '') +
          btn('', 'data-status="forget"', 'Delete from list');
      }
      var roleChip = m.role === 'owner' ? '<span class="chip role">Main admin</span>' : m.role === 'admin' ? '<span class="chip role">Admin</span>' : '';
      return '<li class="member' + (m.status !== 'active' ? ' off' : '') + '">' +
        '<span class="avatar" aria-hidden="true">' + esc(String(m.name || m.email || '?').charAt(0).toUpperCase()) + '</span>' +
        '<span class="member-info"><strong>' + esc(m.name) + '</strong><span class="mail-snippet">' + esc(m.email) + '</span>' +
        '<span class="mail-snippet">Member since ' + (m.joined ? esc(fullDate(m.joined)) : '?') + ' · Last active ' + (m.lastSeen ? esc(timeAgo(m.lastSeen)) + ' ago' : 'never') +
          (m.devices > 1 ? ' · ' + m.devices + ' devices' : '') + '</span></span>' +
        '<span class="member-chips">' + roleChip + '<span class="chip ' + st[1] + '">' + st[0] + '</span></span>' +
        '<span class="member-actions">' + btns + '</span></li>';
    }).join('');
  }
  // Every sign-in, newest first. "Joined" only for the very first one.
  function signInHistory() {
    var list = membersInfo.signIns || [];
    var rows = list.slice(0, 100).map(function (x) {
      return '<li><time datetime="' + esc(x.at) + '" title="' + esc(fullDate(x.at)) + '">' + esc(timeAgo(x.at)) + ' ago</time><span>' +
        '<strong>' + esc(x.name || x.email) + '</strong> ' + (x.first ? '<span class="chip ok">Joined</span>' : 'signed in') +
        (x.device ? ' <span class="hint">on ' + esc(x.device) + '</span>' : '') + '</span></li>';
    }).join('');
    return '<div class="panel set-card"><h2>' + icon('list') + ' Sign-in history</h2>' +
      '<p class="hint">Every time someone signs in. Signing in again never changes their "Member since" date.</p>' +
      '<ul class="log">' + (rows || '<li>No sign-ins recorded yet. New sign-ins show here from now on.</li>') + '</ul></div>';
  }
  function viewMembers() {
    if (!serverState.admin) return '<div class="page settings"><div class="panel set-card"><p class="hint">Only admins can see this page.</p></div></div>';
    if (members === 'error') return '<div class="page settings"><div class="panel set-card"><p class="hint">Could not load the member list.</p>' +
      '<div class="actions"><button class="btn primary" type="button" data-setting="members-refresh">Try again</button></div></div></div>';
    if (!members) return skeleton('list');
    var count = function (f) { return members.filter(f).length; };
    var week = Date.now() - 7 * 864e5;
    var stats = [
      ['Members', members.length], ['Active', count(function (m) { return m.status === 'active'; })],
      ['Used this week', count(function (m) { return m.lastSeen && new Date(m.lastSeen) > week; })],
      ['Admins', count(function (m) { return m.role === 'admin' || m.role === 'owner'; })],
      ['Blocked', count(function (m) { return m.status === 'blocked'; })], ['Removed', count(function (m) { return m.status === 'removed'; })]
    ].map(function (x) { return '<div class="mstat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var ann = membersInfo.announcement;
    var me = api && api.google && GM ? String(GM.email() || '').toLowerCase() : '';
    var isOwner = serverState.role === 'owner' || (!!me && me === String(membersInfo.owner || '').toLowerCase());
    return '<div class="page settings"><div class="panel set-card">' +
      '<h2>' + icon('shield') + (isOwner ? ' You are the main admin' : ' You are an admin') + '</h2>' +
      '<div class="mstats">' + stats + '</div>' +
      '<p class="hint">You see people\'s name, email and last active time, never their mail. <strong>Block</strong> pauses someone (Unblock brings them back). ' +
      '<strong>Remove</strong> cuts them off, and they can\'t rejoin with that email until you tap <strong>Add back</strong>. <strong>Make admin</strong> gives someone every admin power. ' +
      'Nobody can change the main admin' + (membersInfo.owner ? ' (' + esc(membersInfo.owner) + ')' : '') + '.</p>' +
      '<div class="actions"><button class="btn" type="button" data-setting="members-refresh">Refresh</button>' +
      '<button class="btn" type="button" data-setting="copy-app-link">Copy invite link</button></div></div>' +
      '<div class="panel set-card"><h2>' + icon('bell') + ' Announcement</h2>' +
      '<p class="hint">A short message everyone sees at the top of their Home page.' + (ann ? ' Now showing: <strong>' + esc(ann.text) + '</strong>' : '') + '</p>' +
      '<textarea id="ann-text" class="ann-input" maxlength="300" rows="2" placeholder="For example: New feature! Tap 3D Galaxy to fly through your inbox.">' + (ann ? esc(ann.text) : '') + '</textarea>' +
      '<div class="actions"><button class="btn primary" type="button" data-setting="ann-post">Post</button>' +
      (ann ? '<button class="btn" type="button" data-setting="ann-clear">Remove</button>' : '') + '</div></div>' +
      '<div class="panel"><div class="member-search"><input id="member-search" type="search" placeholder="Search members by name or email" value="' + esc(memberQuery) + '" aria-label="Search members"></div>' +
      (members.length ? '<ul class="member-list stagger" id="member-list">' + memberRows() + '</ul>'
        : '<p class="hint" style="padding:18px">No one yet. Send them ' + esc(location.origin) + ' and they tap "Sign in with Google".</p>') +
      '</div>' + signInHistory() + '</div>';
  }
  $('#main').addEventListener('input', function (e) {
    if (e.target.id !== 'member-search') return;
    memberQuery = e.target.value;
    var ul = $('#member-list');
    if (ul) ul.innerHTML = memberRows();
  });
  $('#main').addEventListener('click', function (e) {
    var b = e.target.closest('[data-member]');
    if (!b) return;
    var m = (members || []).filter(function (x) { return x.member === b.dataset.member; })[0];
    if (!m) return;
    var status = b.dataset.status, role = b.dataset.role;
    var ask = role === 'admin' ? 'Make ' + m.name + ' an admin? They get every admin power: block, remove, make admins and post announcements. They can\'t change the main admin.'
      : role === 'member' ? 'Remove admin from ' + m.name + '? They stay a normal member.'
      : status === 'forget' ? 'Delete ' + m.name + ' from the list? They could join again later.'
      : status === 'removed' ? 'Remove ' + m.name + '? Their Smart Mail stops working and they can\'t rejoin with ' + m.email + ' until you add them back.'
      : status === 'blocked' ? 'Block ' + m.name + '? Their Smart Mail stops until you unblock them.' : 'Let ' + m.name + ' use Smart Mail again?';
    if (!confirm(ask)) return;
    b.disabled = true;
    var req = role ? { action: 'setRole', member: m.member, role: role } : { action: 'setMember', member: m.member, status: status };
    callApi(req).then(function () {
      if (status === 'forget') { members = members.filter(function (x) { return x !== m; }); toast(m.name + ' deleted from the list'); }
      else if (role) { m.role = role; toast(role === 'admin' ? m.name + ' is now an admin' : m.name + ' is no longer an admin'); }
      else {
        m.status = status;
        if (status !== 'active' && m.role === 'admin') m.role = 'member';
        toast(status === 'active' ? m.name + ' can use Smart Mail again' : status === 'blocked' ? m.name + ' is blocked' : m.name + ' is removed');
      }
      $('#main').innerHTML = viewMembers();
    }).catch(function (err) { toast(err.message); b.disabled = false; });
  });

  // ---------- Sign in / blocked ----------
  function authScreen(mode, status) {
    var brand = '<div class="auth-brand"><img src="icons/icon-192.png" alt="" width="56" height="56"><div><h1>Smart Mail</h1><p>Your college mail, sorted by itself.</p></div></div>';
    if (mode === 'blocked') {
      return brand + '<div class="auth-card"><h2>' + (status === 'removed' ? 'Your access was removed' : 'Your access is paused') + '</h2>' +
        '<p class="hint">The Smart Mail admin turned off your access' + (status === 'removed' ? '.' : ' for now. It comes back by itself if they allow you again.') +
        ' Your emails are safe in your Gmail; nothing was deleted.</p>' +
        '<div class="actions"><button class="btn" type="button" data-auth="retry">Try again</button><button class="btn danger" type="button" data-auth="signout">Sign out</button></div></div>';
    }
    if (mode === 'allow') {
      return brand + '<div class="auth-card"><h2>Press Allow to continue</h2>' +
        '<p class="hint">Smart Mail needs your permission to read and sort your college mail. Press the button, pick your account, then press <b>Allow</b>. ' +
        'If Google says "unverified", press <b>Advanced</b> → <b>Go to Smart Mail</b>. <b>You must press Allow</b>, or Smart Mail cannot sort your mail.</p>' +
        '<div class="actions"><a class="btn primary" href="' + esc(api ? api.url : '#') + '" target="_blank" rel="noopener">Allow access</a>' +
        '<button class="btn" type="button" data-auth="retry">I pressed Allow</button></div>' +
        '<p class="auth-foot">Your password is typed only on Google\'s own page. Smart Mail never sees it.</p></div>';
    }
    var note = '';
    if (status === 'expired') note = '<p class="auth-err">You were signed out on this device. Sign in again.</p>';
    if (status === 'denied') note = '<p class="auth-err">You need to press <b>Allow</b> on Google\'s page, or Smart Mail cannot sort your mail. Try again.</p>';
    if (status === 'need-signin') note = '<p class="auth-err">Please sign in again.</p>';
    return brand + '<div class="auth-card"><h2>Welcome 👋</h2>' +
      '<p class="hint">Smart Mail sorts your college Gmail into Exams, Opportunities, OTPs and more, and reminds you about deadlines.</p>' + note +
      '<div class="actions"><button class="btn primary google-btn" type="button" data-auth="google">' + icon('key') + ' Sign in with Google</button></div>' +
      '<p class="hint">Use your <b>SRM account</b> (…@srmap.edu.in), then press <b>Allow</b>. That\'s it.</p>' +
      '<div class="auth-choices"><button class="auth-choice" type="button" data-auth="demo">' + icon('orbit') + '<span><strong>Try the demo</strong><small>Look around with sample mail</small></span></button></div>' +
      '<p class="auth-foot">' + icon('shield') + ' Your password is typed only on Google\'s page. Never deletes mail.</p></div>';
  }
  function showAuth(mode, status) {
    var el = document.getElementById('auth');
    if (!el) {
      el = document.createElement('div');
      el.id = 'auth';
      el.className = 'auth';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Sign in to Smart Mail');
      document.body.appendChild(el);
      el.addEventListener('click', onAuthClick);
    }
    el.innerHTML = '<div class="auth-inner">' + authScreen(mode, status) + '</div>';
    document.body.classList.add('auth-open');
    var input = el.querySelector('textarea');
    if (input) input.focus();
  }
  function hideAuth() {
    var el = document.getElementById('auth');
    if (el) el.remove();
    document.body.classList.remove('auth-open');
  }
  function onAuthClick(e) {
    var b = e.target.closest('[data-auth]');
    if (!b) return;
    var what = b.dataset.auth;
    if (what === 'welcome' || what === 'signin' || what === 'create') { showAuth('welcome'); return; }
    if (what === 'google') { b.disabled = true; GM.signIn(false); return; }
    if (what === 'demo') { store.set('sm-demo', true); hideAuth(); return; }
    if (what === 'retry') { location.reload(); return; }
    if (what === 'signout') {
      if (GM) GM.signOut();
      ['sm-api', 'sm-cache', 'sm-state', 'sm-activity', 'sm-flags', 'sm-demo'].forEach(function (k) { localStorage.removeItem(k); });
      idbClear().then(function () { location.replace(location.pathname + '#/'); location.reload(); });
      return;
    }
  }

  // ---------- Events ----------
  window.addEventListener('hashchange', function () {
    filterState = 'all';
    if ($('#search').value && parseRoute().name !== 'mail') { $('#search').value = ''; }
    render();
    window.scrollTo({ top: 0 });
  });

  var searchTimer;
  $('#search').addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(render, 120);
  });

  $('#main').addEventListener('change', function (e) {
    var sw = e.target.closest('[data-notify]');
    if (!sw || !api) return;
    var params = { action: 'notify' };
    params[sw.dataset.notify] = String(sw.checked);
    sw.disabled = true;
    callApi(params).then(function (r) { serverState.notify = r.notify; saveState(); toast('Saved'); })
      .catch(function (err) { sw.checked = !sw.checked; toast(err.message); })
      .then(function () { sw.disabled = false; });
  });

  // A notification was tapped while the app was open: go to that email.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.refresh) { refresh(); return; }
      if (e.data && typeof e.data.open === 'string' && /^#\/[\w\/-]*$/.test(e.data.open)) { location.hash = e.data.open; checkNow(); }
    });
  }

  $('#theme-btn').addEventListener('click', cycleTheme);
  $('#theme-btn-mobile').addEventListener('click', cycleTheme);

  $('#main').addEventListener('click', function (e) {
    if (e.target.closest('[data-copy-otp]') && otpData) {
      navigator.clipboard.writeText(otpData.code).then(function () { toast('Code copied'); }, function () { toast('Could not copy. Long-press the code.'); });
      return;
    }
    var f = e.target.closest('[data-filter]');
    if (f) { filterState = f.dataset.filter; render(); return; }
    var sc = e.target.closest('[data-scroll]');
    if (sc) { var tgt = document.getElementById(sc.dataset.scroll); if (tgt) tgt.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    var gr = e.target.closest('[data-group]');
    if (gr) { groupState.group = gr.dataset.group; render(); return; }
    var dl = e.target.closest('[data-dl]');
    if (dl) { dlFilter = dl.dataset.dl; render(); return; }
    var dn = e.target.closest('[data-done]');
    if (dn) { doneMap[dn.dataset.done] = Date.now(); store.set('sm-done', doneMap); toast('Marked done'); render(); return; }
    var sz = e.target.closest('[data-snooze]');
    if (sz) { snoozeMap[sz.dataset.snooze] = Date.now() + 864e5; store.set('sm-snooze', snoozeMap); toast('Snoozed for a day'); render(); return; }
    var go = e.target.closest('[data-going]');
    if (go) {
      var gid = go.dataset.going;
      if (goingMap[gid]) delete goingMap[gid]; else goingMap[gid] = 1;
      store.set('sm-going', goingMap); toast(goingMap[gid] ? 'Added to Going' : 'Removed from Going'); render(); return;
    }
    if (e.target.closest('[data-restore]')) { doneMap = {}; snoozeMap = {}; store.set('sm-done', {}); store.set('sm-snooze', {}); render(); return; }
    var st = e.target.closest('[data-setting]');
    if (st) {
      if (st.dataset.setting === 'digest-preview') {
        st.disabled = true;
        callApi({ action: 'digest' }).then(function (r) { serverState.digest = r.preview; saveState(); render(); })
          .catch(function (err) { toast(err.message); st.disabled = false; });
        return;
      }
      handleSetting(st.dataset.setting, st);
      return;
    }

    var route = parseRoute();
    if (route.name !== 'mail') return;
    var m = mail.find(function (x) { return x.id === route.id; });
    if (!m) return;

    var act = e.target.closest('[data-act]');
    if (act) {
      var a = act.dataset.act;
      if (a === 'star') { m.starred = !m.starred; syncFlag(m, 'starred'); toast(m.starred ? 'Starred' : 'Star removed'); act.innerHTML = icon('star', m.starred ? 'star-on' : ''); act.setAttribute('aria-pressed', m.starred); }
      if (a === 'pin') { m.pinned = !m.pinned; syncFlag(m, 'pinned'); toast(m.pinned ? 'Pinned to top' : 'Unpinned'); act.innerHTML = icon('pin', m.pinned ? 'pin-on' : ''); act.setAttribute('aria-pressed', m.pinned); }
      if (a === 'unread') {
        m.read = false; saveFlags(m); syncFlag(m, 'read'); toast('Marked as unread');
        location.hash = '#/s/' + m.section;
        return;
      }
      saveFlags(m);
      renderNav(route);
      return;
    }
    if (e.target.closest('[data-reply]')) { openComposer(m, 'reply'); return; }
    if (e.target.closest('[data-replyall]')) { openComposer(m, 'replyall'); return; }
    if (e.target.closest('[data-forward]')) { openComposer(m, 'forward'); return; }
    if (e.target.closest('[data-comp-close]')) {
      if (pendingSend) { clearTimeout(pendingSend.t); pendingSend = null; }
      $('#composer').innerHTML = ''; return;
    }
    if (e.target.closest('[data-comp-ai]')) {
      var notes = (document.querySelector('.composer textarea') || {}).value || '';
      if (window.SMChat) window.SMChat.open(notes.trim() ? 'Write my reply to this email. What I want to say: ' + notes.trim() : 'Help me reply to this email');
      return;
    }
    var att = e.target.closest('[data-att]');
    if (att) { var box = $('#reader'); var file = box && box._files && box._files[Number(att.dataset.att)]; if (file) openAttachment(m, file); return; }
    var im = e.target.closest('[data-images]');
    if (im) {
      if (im.dataset.images === 'always') { imagesOk[m.from] = 1; store.set('sm-img-ok', imagesOk); }
      var r = readerCache[m.id], fr = $('#reader iframe'), bar = $('.img-bar');
      if (bar) bar.remove();
      if (r && fr) fr.srcdoc = htmlDoc(r.html, r.attachments, true);
      return;
    }
    if (e.target.closest('[data-reader-retry]')) { delete readerCache[m.id]; loadReader(m); return; }

    var mv = e.target.closest('[data-move]');
    if (mv) {
      var from = SECTIONS[m.section].name;
      var to = mv.dataset.move;
      corrections[m.from] = to;
      store.set('sm-corrections', corrections);
      mail.forEach(function (x) {
        if (x.from === m.from) {
          x.section = to;
          x.reason = 'You moved mail from ' + m.from + ' here';
          saveFlags(x);
        }
      });
      if (api) {
        callApi({ action: 'move', id: m.id, section: to }).then(refresh)
          .catch(function () { toast('Could not move it. Check your internet.'); });
      }
      log('You moved "' + m.subject + '" from ' + from + ' to ' + SECTIONS[to].name + '. Mail from ' + m.from + ' will go there from now on.');
      toast('Moved to ' + SECTIONS[to].name + '. I will remember this.');
      forceMail = true;
      render();
    }
  });

  // ---------- Start ----------
  var lastData = '';
  function apply(list) {
    list = keepPending(list || []);
    var sig = JSON.stringify(list) + JSON.stringify(otpData);
    var newCount = loaded ? list.filter(function (m) { return !mail.some(function (x) { return x.id === m.id; }); }).length : 0;
    mail = list;
    var first = !loaded;
    loaded = true;
    if (!api) seedLog();
    // Re-draw only when something changed, so the page doesn't jump while you read.
    if (sig !== lastData || first) { lastData = sig; render(); }
    if (newCount) toast(newCount === 1 ? '1 new email' : newCount + ' new emails');
  }

  function refresh() {
    return loadMail().then(apply).catch(function (err) {
      console.warn('Could not load mail:', err.message);
      if (!loaded) { loaded = true; render(); }
      if (err.message !== 'Signed out' && err.message !== 'Your access was turned off.') toast('Offline. Showing saved mail.');
    });
  }

  // Ask Google to check Gmail right now, then reload if anything new came in.
  var checking = false;
  function checkNow() {
    if (!api || checking) return Promise.resolve();
    checking = true;
    return callApi({ action: 'sortNow' }).then(function (r) {
      return refresh();
    }).catch(function () {}).then(function () { checking = false; });
  }

  applyTheme();
  if (!api && !store.get('sm-demo', false)) showAuth('welcome', GM && GM.result);
  var cache = api && store.get('sm-cache', null);
  if (cache) { mail = cache.mail; activity = cache.log || []; loaded = true; lastData = JSON.stringify(mail) + 'null'; }
  render();
  // Live updates: while the app is open it keeps asking "anything new?" (a tiny check, back to back).
  // New mail, stars and read/unread from any device show up within a few seconds.
  var liveHid = '', looping = false;
  function quickOnce() {
    return callApi({ action: 'quick', hid: liveHid }).then(function (r) {
      if (r.hid) liveHid = r.hid;
      if (r.changed && r.mail) apply(useData(r));
    });
  }
  function liveLoop() {
    if (looping) return;
    looping = true;
    (function tick() {
      if (!api || document.hidden) { looping = false; return; }
      quickOnce().catch(function () {}).then(function () { setTimeout(tick, api && api.google ? 250 : 300); });
    })();
  }
  refresh().then(liveLoop).then(syncPush);
  document.addEventListener('visibilitychange', function () { if (api && !document.hidden) liveLoop(); });

  // Live countdowns (deadlines, OTP expiry) tick every second without redrawing the page.
  setInterval(function () {
    document.querySelectorAll('[data-countdown]').forEach(function (el) {
      var left = timeLeft(el.dataset.countdown);
      el.textContent = el.textContent.split(':')[0] + ': ' + left.text;
      el.className = 'chip ' + left.cls;
    });
    var otpEl = document.querySelector('[data-otp-expires]');
    if (otpEl) {
      var ms = new Date(otpEl.dataset.otpExpires) - Date.now();
      if (ms <= 0) { otpData = null; render(); return; }
      otpEl.textContent = 'Hides in ' + Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    }
  }, 1000);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) { console.error('Service worker failed', err); });
    });
  }
})();
