// Smart Mail - the app
// BUILT FILE: do not edit. It is made from src/app/*.js by tools/build-app.js (npm run build).
(function () {
  'use strict';

  // ---------- Sections ----------
  var SECTIONS = {
    academics:     { name: 'Courses',           short: 'Courses', color: 'var(--c-courses)',       icon: 'book' },
    opportunities: { name: 'Opportunities',     short: 'Opps',    color: 'var(--c-opportunities)', icon: 'star' },
    personal:      { name: 'People',            short: 'People',  color: 'var(--c-people)',        icon: 'person' },
    otp:           { name: 'OTPs & passwords',  short: 'OTPs',    color: 'var(--c-otp)',           icon: 'lock' },
    other:         { name: 'Everything else',   short: 'Else',    color: 'var(--c-else)',          icon: 'inbox' },
    junk:          { name: 'Junk',              short: 'Junk',    color: 'var(--c-else)',          icon: 'archive' },
    scam:          { name: 'Possible scams',    short: 'Scams',   color: 'var(--c-scam)',          icon: 'alert' }
  };
  // What you see: six categories. Every email is in exactly one (Junk is shown inside Everything else).
  var CATS = {
    courses:       { name: 'Courses',          icon: 'book',   secs: ['academics'],     move: 'academics',     color: 'var(--c-courses)' },
    opportunities: { name: 'Opportunities',    icon: 'star',   secs: ['opportunities'], move: 'opportunities', color: 'var(--c-opportunities)' },
    people:        { name: 'People',           icon: 'person', secs: ['personal'],      move: 'personal',      color: 'var(--c-people)' },
    otp:           { name: 'OTPs & passwords', icon: 'lock',   secs: ['otp'],           move: 'otp',           color: 'var(--c-otp)' },
    scam:          { name: 'Possible scams',   icon: 'alert',  secs: ['scam'],          move: 'scam',          color: 'var(--c-scam)' },
    'else':        { name: 'Everything else',  icon: 'inbox',  secs: ['other', 'junk'], move: 'other',         color: 'var(--c-else)' }
  };
  var CAT_ORDER = ['courses', 'opportunities', 'people', 'otp', 'scam', 'else'];
  var SEC2CAT = { academics: 'courses', opportunities: 'opportunities', personal: 'people', otp: 'otp', other: 'else', junk: 'else', scam: 'scam' };
  function catOf(m) { return SEC2CAT[m.section] || 'else'; }
  var SECTION_NOTES = {
    'else': 'Newsletters, notices, orders, apps and anything the sorter was not sure about. Junk is archived in Gmail, never deleted.',
    scam: 'Mail that asks you to pay, or for bank details, for a job, internship or prize. Never pay for an internship. It stays in your Gmail inbox and is never deleted. A real one? Open it and tap Not a scam.',
    people: 'Mail written by real people: friends, classmates and teachers.',
    otp: 'One-time codes hide themselves after 10 minutes. Account security mail (recovery codes, sign-in alerts, password resets) stays here.',
    courses: 'Classroom posts and mail from your teachers and college about your courses.',
    opportunities: 'Internships, hackathons, contests, scholarships and registrations.'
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
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    arrowUR: '<path d="M7 17 17 7M8 7h9v9"/>',
    flag: '<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    minus: '<path d="M5 12h14"/>',
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    textA: '<path d="M4 20 9.5 5h1L16 20M6.5 14h7M17 20l2.5-6 2.5 6M18 18h3"/>',
    bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
    italic: '<path d="M14 5h-4M14 19h-4M14 5l-4 14"/>',
    underline: '<path d="M7 5v6a5 5 0 0 0 10 0V5M5 20h14"/>',
    bullets: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    cube: '<path d="M12 3 3.5 7.5v9L12 21l8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    move: '<path d="M4 12h12M12 6l6 6-6 6"/><path d="M4 5v14"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
    stop: '<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  // ---------- Helpers ----------
  // Formatting helpers live in app/format.js (a module of its own, with its own tests).
  var F = window.SMFormat;
  var esc = F.esc, timeAgo = F.timeAgo, ago = F.ago, timeLeft = F.timeLeft, fullDate = F.fullDate, dayStart = F.dayStart,
    cleanDay = F.cleanDay, clockTime = F.clockTime, whenText = F.whenText, inDays = F.inDays, fileSize = F.fileSize;
  function $(sel) { return document.querySelector(sel); }

  var toastTimer;
  function emails(n) { return n + (n === 1 ? ' email' : ' emails'); }
  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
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

  // What a copy of the script made before C4 answers to a request with the key in the body.
  var OLD_COPY = /^(Not the admin server|Sign in again|Busy, try again later)$/;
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
    // The key goes in the body, so it never shows in a web address (C4). A copy of the script made before
    // this answers with an OLD_COPY error: then this device asks the old way (key in the address) for a day,
    // and then tries the new way again, in case the copy was updated.
    var body = { token: api.token };
    Object.keys(params).forEach(function (k) { body[k] = String(params[k]); });
    var parse = function (r) {
      return r.text().then(function (t) {
        try { return JSON.parse(t); } catch (e) {
          // Google sent a web page instead of data: this account has not pressed Allow yet.
          if (!loaded || !mail.length) showAuth('allow');
          throw new Error('Smart Mail needs your permission (press Allow).');
        }
      });
    };
    var oldWay = function () {
      var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
      return fetch(api.url + '?token=' + encodeURIComponent(api.token) + '&' + q, { redirect: 'follow' }).then(parse);
    };
    var url = api.url, until = (store.get('sm-api-get', {}) || {})[url] || 0;
    return (until > Date.now() ? oldWay() : fetch(url, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' }).then(parse).then(function (data) {
      if (!data.ok && OLD_COPY.test(data.error || '')) { var g = {}; g[url] = Date.now() + 864e5; store.set('sm-api-get', g); return oldWay(); }
      return data;
    }))
      .then(function (data) {
        if (!data.ok && data.error === 'Wrong or missing key') {
          // The key was changed on another device ("Sign out all other devices", say after losing a phone)
          // or this link is old: this device is signed out and forgets everything, then asks to sign in again.
          forgetDevice();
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
  // A reply without a mail list (say, from a server on another version during an update) keeps the mail
  // on screen and saves no broken copy: a broken copy used to stop the app at every start.
  function useData(data) {
    var list = Array.isArray(data.mail) ? data.mail : mail;
    if (data.light) { // a quick live update: only the mail list (and a new OTP) changed
      if (data.otp !== undefined) otpData = data.otp || null;
      store.set('sm-cache', { mail: list, log: activity, at: Date.now() });
      return list;
    }
    activity = data.log || [];
    otpData = data.otp || null;
    if (data.me && /^[^@\s]+@[^@\s]+$/.test(String(data.me))) store.set('sm-me', String(data.me).toLowerCase());
    serverState = { paused: !!data.paused, notify: data.notify || null, devices: data.devices || 0, digest: data.digest || serverState.digest, admin: !!data.admin,
      role: data.role || (data.admin ? 'owner' : 'member'), announcement: data.announcement || null,
      announcements: data.announcements || (data.announcement ? [data.announcement] : []), moveNeeded: !!data.moveNeeded, loading: !!data.loading, aiOff: !!data.aiOff };
    if (authMode === 'blocked') hideAuth(); // let in again
    saveState();
    store.set('sm-cache', { mail: list, log: activity, at: Date.now() });
    return list;
  }

  function sampleMail() {
    // Not connected yet: sample mail.
    return new Promise(function (resolve) {
      setTimeout(function () {
        var flags = store.get('sm-flags', {});
        var list = (window.SAMPLE_MAIL || []).map(function (m) {
          var copy = Object.assign({}, m, flags[m.id] || {});
          var fix = corrections[m.from];
          // A sender's rule; an email moved by itself (saved with its flags) stays where it was put.
          if (fix && fix !== m.section && !(flags[m.id] && flags[m.id].section)) {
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
      .catch(function (e) { delete pendingFlags[key]; toast(e && e.expired ? 'Not saved in Gmail: your Google sign-in has expired. Tap “Session expired” at the top.' : 'Could not save. Check your internet.'); });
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
      activity.unshift({ at: m.date, text: 'Sorted "' + m.subject + '" into ' + CATS[catOf(m)].name + '. Why: ' + m.reason });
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
  var doneMap = store.get('sm-done', {}), snoozeMap = store.get('sm-snooze', {});
  function itemKind(m) {
    var label = m.deadlineLabel || '', t = label + ' ' + m.subject;
    // The label says what the date is: "Pay by" on an "Exam fee" email is a payment deadline, not an exam.
    if (/clos|due|deadline|last date|submit|pay|fee|apply|sign-?up|register/i.test(label)) return 'deadline';
    if (/\b(exams?|examination|quiz|test|viva|mid-?sem|end-?sem|assessment|hall ticket)\b/i.test(t)) return 'exam';
    return 'event';
  }
  var ACTION_RE = /\b(register|registration|submit|submission|apply|fill (in|out|the)|form|pay|payment|fees?|reply|respond|confirm|rsvp|attendance|due|last date|complete|upload|sign[- ]?up|deadline|action required|mandatory|compulsory)\b/i;
  function needsAction(m) {
    if (doneMap[m.id] || m.section === 'junk' || m.section === 'scam' || m.section === 'otp') return false;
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
  function courseOf(m) {
    var r = /\b([A-Z]{2,4})[\s-]?(\d{3,4}[A-Z]?)\b/.exec(m.subject || '');
    if (!r || /^(19|20)\d\d$/.test(r[2])) return '';
    return r[1] + r[2];
  }
  // ---------- Today: what needs you, done, skipped, reminders ----------
  // Definitions used on every screen:
  //   total     = every email you can see (expired one-time codes are hidden everywhere).
  //   unread    = total emails not opened yet.
  //   needs you = dated items still ahead (events, deadlines, your own calendar items in the
  //               next 7 days) plus undated mail that asks you to act. Done and skipped items leave it.
  var skipMap = store.get('sm-skip', {});
  var remindMap = store.get('sm-remind', {});
  function visibleMail() { return mail.filter(visibleOtp); }
  function kindOf(m) { return itemKind(m) === 'deadline' ? 'deadline' : 'event'; }
  function isSkipped(id) { return !!skipMap[id]; }
  function isDone(id) { return !!doneMap[id]; }
  // Plain words for what the date means: "Registration closes Fri 25 Dec, 9:00 AM".
  function dateMeaning(m) {
    var info = mergeInfo();
    if (info.cancelled[m.id]) return 'Cancelled in a newer email';
    if (info.hidden[m.id]) return 'Old date ' + whenText(m.deadline) + ', changed in a newer email';
    var ch = info.changed[m.id], moved = ch ? ' (' + (CHANGE_WORD[ch.kind] || 'moved') + ' from ' + cleanDay(ch.from) + ')' : '';
    var label = String(m.deadlineLabel || '').trim();
    if (kindOf(m) === 'deadline') {
      if (!label || /^deadline$/i.test(label)) return 'Due ' + whenText(m.deadline) + moved;
      return label.charAt(0).toUpperCase() + label.slice(1) + ' ' + whenText(m.deadline) + moved;
    }
    return 'Starts ' + whenText(m.deadline) + moved;
  }
  function venueOf(m) {
    var c = parseCard(m);
    if (c && c.venue && c.venue !== NM) return c.venue;
    if (/\b(online|zoom|google meet|meet\.google|(?:microsoft|ms|on|via) teams|teams (?:meeting|link|call)|teams\.microsoft)\b/i.test(m.subject + ' ' + m.snippet)) return 'Online';
    return '';
  }
  // One item per deadline: an older email whose date a newer one extended, moved or cancelled is left out
  // (app/deadlines.js). Worked out again only when the mail or its dates change.
  var mergeKey = null, mergeOut = { hidden: {}, changed: {}, cancelled: {} };
  function mergeInfo() {
    if (!window.SMDeadlines) return mergeOut;
    var key = mail.map(function (m) { return m.id + m.section + m.deadline; }).join('|');
    if (key !== mergeKey) {
      mergeKey = key;
      try { mergeOut = window.SMDeadlines.merge(mail, { findChange: window.SMRules && window.SMRules.findChange }); } catch (e) { mergeOut = { hidden: {}, changed: {}, cancelled: {} }; }
    }
    return mergeOut;
  }
  function replaced(m) { return !!mergeInfo().hidden[m.id]; }
  // Confirmed or "Check this date". A date the student confirmed or changed is confirmed. Per sender: after
  // "Looks right" their dates are confirmed; after a change their dates ask to be checked. Mail without the
  // reading (the private link) shows no note. Saved on this device only.
  var dateFix = store.get('sm-datefix', {}), senderTrust = store.get('sm-trust', {});
  function applyFixes(list) {
    list.forEach(function (m) {
      var f = dateFix[m.id];
      if (!f) return;
      if (f.at !== undefined) { m.deadline = f.at; if (!f.at) m.deadlineLabel = ''; else if (!m.deadlineLabel) m.deadlineLabel = 'Due'; }
      m.deadlineSure = true;
    });
    return list;
  }
  function isSure(m) {
    if (dateFix[m.id]) return true;
    var t = senderTrust[m.from] || 0;
    return t < 0 ? false : t > 0 ? true : m.deadlineSure !== false;
  }
  function dateBox(m) {
    if (replaced(m) || m.section === 'otp' || m.section === 'scam' || m.section === 'junk' && !m.deadline) return '';
    if (!m.deadline) {
      return '<section class="rd-date none" aria-label="Date"><p class="hint">No deadline or event date found in this email.</p>' +
        '<div class="rd-date-acts"><button class="btn bare" type="button" data-date-miss="missing">' + icon('calendar') + 'A date is missing</button></div></section>';
    }
    var sure = isSure(m);
    return '<section class="rd-date' + (sure ? '' : ' unsure') + '" aria-label="Date">' +
      '<p><strong>' + (sure ? 'Date' : 'Check this date') + ':</strong> ' + esc(dateMeaning(m)) + '</p>' +
      (m.deadlineQuote ? '<p class="hint">From the email: \u201c' + esc(m.deadlineQuote) + '\u201d</p>' : '') +
      '<div class="rd-date-acts">' + (sure ? '' : '<button class="btn" type="button" data-date-ok>' + icon('check') + 'Looks right</button>') +
      (!sure && !serverState.aiOff && window.SMAI && SMAI.checkDate && m.section !== 'otp' ? '<button class="btn" type="button" data-date-ai title="Sends this email\u2019s sender, subject and first part to the AI">' + icon('spark') + 'Ask AI</button>' : '') +
      '<button class="btn' + (sure ? ' bare' : '') + '" type="button" data-date-fix>' + icon('calendar') + 'Change date</button>' +
      '<button class="btn bare" type="button" data-date-miss="wrong">' + icon('flag') + 'Wrong date</button>' +
      (window.SMIcs ? '<button class="btn bare" type="button" data-date-ics title="A file for Google, Apple or Outlook Calendar">' + icon('download') + 'Add to calendar</button>' : '') + '</div></section>';
  }
  // The open email's date box and date chip, after Looks right or Change date (the reader is not drawn again).
  function redrawDate(m) {
    var el = document.querySelector('.rd-date'), tmp = document.createElement('div');
    tmp.innerHTML = dateBox(m);
    if (el) { if (tmp.firstChild) el.replaceWith(tmp.firstChild); else el.remove(); }
    var w = document.querySelector('.rd-meta .type-chip .when');
    if (w) w.textContent = m.deadline ? '/ ' + dateMeaning(m) : '';
  }
  // "Add to calendar": an .ics file made on this device (app/ics.js). Nothing is sent anywhere.
  // "Ask AI": the AI reads the date as a second opinion. Its date is offered only if that day is in the email.
  function askAiDate(m, btn) {
    btn.disabled = true; btn.textContent = 'Asking…';
    var sent = new Date(m.date), text = mailSourceText(m);
    SMAI.checkDate({ fromName: m.fromName, from: m.from, subject: m.subject, text: text, section: m.section }, SMRules.AI_DATE_QUESTION).then(function (r) {
      var found = SMRules.aiDate(r.text, { subject: m.subject, body: text, date: sent });
      var box = document.querySelector('.rd-date');
      if (!box) return;
      var old = box.querySelector('.rd-date-ai'); if (old) old.remove();
      var p = document.createElement('div'); p.className = 'rd-date-ai';
      if (found && new Date(found.iso).getTime() !== new Date(m.deadline).getTime()) {
        p.innerHTML = '<p><strong>AI reads:</strong> ' + esc(whenText(found.iso)) + ' <small>(' + esc(SMAI.label(r.via)) + ')</small></p>' +
          (found.quote ? '<p class="hint">From the email: \u201c' + esc(found.quote) + '\u201d</p>' : '') +
          '<button class="btn ink" type="button" data-date-ai-use="' + esc(found.iso) + '">Use this date</button>';
      } else if (found) p.innerHTML = '<p><strong>AI reads the same date.</strong> Tap Looks right if it matches the email.</p>';
      else p.innerHTML = '<p>The AI could not find a clear date in this email either. Check the email and change the date if needed.</p>';
      box.appendChild(p);
    }).catch(function () { toast(SMAI.sorry() + ' Check the date in the email.'); }).then(function () { btn.disabled = false; btn.innerHTML = icon('spark') + 'Ask AI'; });
  }
  function downloadIcs(m) {
    var kind = kindOf(m), title = (kind === 'deadline' ? (m.deadlineLabel || 'Deadline') + ': ' : '') + shortTitle(m.subject);
    var file = SMIcs.make({ uid: m.id, title: title, start: m.deadline, kind: kind, details: 'From: ' + (m.fromName || m.from) + '\n' + location.origin + '/#/mail/' + m.id });
    var url = URL.createObjectURL(new Blob([file], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = SMIcs.fileName(shortTitle(m.subject));
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast('Calendar file saved. Open it to add the date to your calendar.');
  }
  // One tap: tells the server only "a date was wrong" or "a date was missing", never which email. It is counted once per
  // email. Then the date box opens, so it can be put right here too.
  function reportDate(m, kind) {
    var sent = store.get('sm-datemiss', {});
    if (api && api.google && !sent[m.id]) {
      sent[m.id] = kind; store.set('sm-datemiss', sent);
      callApi({ action: 'dateMiss', kind: kind }).then(function () { toast('Thank you. Only the count was sent, nothing from this email.', 4000); }, function () { delete sent[m.id]; store.set('sm-datemiss', sent); });
    }
    dateFixDialog(m);
  }
  function dateFixDialog(m) {
    var val = m.deadline ? localInput(m.deadline) : '', head = m.deadline ? 'Change the date' : 'Add the date', pastOk = '';
    var box = openDialog('<h2>' + head + '</h2><p class="hint">' + esc(shortTitle(m.subject)) + '</p>' +
      '<label class="field">Date and time<input type="datetime-local" id="fix-at" value="' + esc(val) + '" autofocus></label>' +
      '<p class="hint">New dates from ' + esc(m.fromName || m.from) + ' will ask you to check them.</p>' +
      '<p class="fix-past" role="alert" data-fix-past hidden></p>' +
      '<div class="dlg-acts"><button class="btn" type="button" data-fix-none>No date in this email</button><span class="spacer"></span>' +
      '<button class="btn" type="button" data-dlg-close>Cancel</button><button class="btn ink" type="button" data-fix-save>Save</button></div>', { label: head });
    function done(at, msg) {
      dateFix[m.id] = { at: at, was: m.deadline };
      senderTrust[m.from] = Math.min(0, senderTrust[m.from] || 0) - 1;
      store.set('sm-datefix', dateFix); store.set('sm-trust', senderTrust);
      if (window.SMStats) SMStats.bump('fixed');
      applyFixes([m]); mergeKey = null; closeDialog(); render(); redrawDate(m); toast(msg);
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-dlg-close]')) closeDialog();
      else if (b.matches('[data-fix-none]')) done('', 'Date removed from this email.');
      else if (b.matches('[data-fix-save]')) {
        var v = box.querySelector('#fix-at').value, t = v ? new Date(v) : null;
        if (!t || isNaN(t)) { toast('Pick a date and time.'); return; }
        if (t.getTime() < Date.now() && pastOk !== v) { // a slip of the year is easy to make: ask once
          var warn = box.querySelector('[data-fix-past]');
          pastOk = v; warn.hidden = false;
          warn.textContent = whenText(t.toISOString()) + ' has already passed. Is the year right? Change it, or tap Save again to keep it.';
          return;
        }
        done(t.toISOString(), 'Date changed to ' + whenText(t.toISOString()) + '.');
      }
    });
  }
  var CHANGE_WORD = { extended: 'extended', postponed: 'postponed', preponed: 'brought forward', rescheduled: 'moved', repeat: 'moved', changed: 'moved' };
  function needItems() {
    var now = Date.now(), list = [];
    visibleMail().forEach(function (m) {
      if (isDone(m.id) || isSkipped(m.id) || snoozeMap[m.id] > now) return;
      if (m.deadline && replaced(m)) return;
      if (m.section === 'junk' || m.section === 'scam' || m.section === 'otp') return;
      if (m.deadline && new Date(m.deadline).getTime() > now) list.push({ kind: kindOf(m), at: m.deadline, m: m, id: m.id });
      else if (needsAction(m)) list.push({ kind: 'todo', at: '', m: m, id: m.id });
    });
    calItems().forEach(function (c) {
      if (c.mailId) return;
      // Its next date this week that is not done or skipped: a repeating item comes back each time.
      var at = SMRemind.times(c, now - 12 * 3600e3, dayStart(now) + 7 * 864e5).filter(function (t) { return !SMRemind.doneAt(c, t) && !calSkipped(c, t); })[0];
      if (at != null) list.push({ kind: c.type, at: new Date(at).toISOString(), c: c, id: c.id });
    });
    return list.sort(function (a, b) {
      if (!a.at !== !b.at) return a.at ? -1 : 1;
      return a.at ? new Date(a.at) - new Date(b.at) : byNewest(a.m, b.m);
    });
  }
  function doneToday() {
    var t0 = dayStart(Date.now()), n = 0;
    Object.keys(doneMap).forEach(function (k) { if (doneMap[k] >= t0) n++; });
    calItems().forEach(function (c) {
      if (c.done && c.doneAt >= t0) n++;
      Object.keys(c.doneOn || {}).forEach(function (k) { if (c.doneOn[k] >= t0) n++; });
    });
    return n;
  }
  // Skip, per date for a repeating item (key "id@date"). An older skip of a repeating item was for its first date.
  function skipKey(c, at) { return c && SMRemind.repeats(c) && at != null ? c.id + '@' + new Date(at).toISOString() : (c ? c.id : ''); }
  function calSkipped(c, t) { return !!skipMap[skipKey(c, t)] || (!!skipMap[c.id] && (!SMRemind.repeats(c) || t === new Date(c.start).getTime())); }
  function skippedList() {
    return Object.keys(skipMap).map(function (key) {
      var cut = key.indexOf('@'), id = cut > 0 ? key.slice(0, cut) : key, on = cut > 0 ? key.slice(cut + 1) : '';
      var m = !on && mail.find(function (x) { return x.id === id; });
      var c = !m && calItems().find(function (x) { return x.id === id; });
      return m ? { id: key, title: m.subject } : c ? { id: key, title: c.title + (on ? ' · ' + cleanDay(on) : '') } : null;
    }).filter(Boolean);
  }

  // ---------- Calendar items you add (saved on this device) ----------
  // { id, title, type: reminder|task|event|deadline, allDay, start, end, notes, repeat: none|daily|weekly|monthly, remind (minutes before), done, doneAt, mailId }
  var calStore = store.get('sm-cal', []);
  function saveCal() { store.set('sm-cal', calStore); }
  function calItems() { return calStore; }
  var TYPE_LABEL = { reminder: 'Reminder', task: 'Task', event: 'Event', deadline: 'Deadline', todo: 'To do' };
  var TYPE_ICON = { reminder: 'bell', task: 'check', event: 'clock', deadline: 'flag', todo: 'reply' };
  function typeMark(kind) { return 'var(--t-' + (kind === 'todo' ? 'event' : kind) + ')'; }
  // Every dated thing (mail and your own items, repeats expanded) between two times.
  function occurrences(from, to) {
    var out = [];
    visibleMail().forEach(function (m) {
      if (!m.deadline || m.section === 'junk' || m.section === 'scam' || replaced(m)) return;
      var t = new Date(m.deadline).getTime();
      if (t >= from && t < to) out.push({ id: m.id, title: shortTitle(m.subject), at: m.deadline, kind: kindOf(m), m: m, done: isDone(m.id) });
    });
    calItems().forEach(function (c) {
      SMRemind.times(c, from, to).forEach(function (at) {
        out.push({ id: c.id, title: c.title, at: new Date(at).toISOString(), kind: c.type, c: c, done: SMRemind.doneAt(c, at), allDay: c.allDay });
      });
    });
    return out.sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
  }
  function shortTitle(s) { var x = (window.SMText ? SMText.splitSubject(s).rest : s) || s || '(no subject)'; return x.length > 60 ? x.slice(0, 58) + '…' : x; }
  function unscheduled() {
    return visibleMail().filter(function (m) {
      return !m.deadline && m.section !== 'junk' && m.section !== 'scam' && m.section !== 'otp' && needsAction(m) && !isDone(m.id) && !isSkipped(m.id) &&
        !calItems().some(function (c) { return c.mailId === m.id; });
    }).sort(byNewest);
  }
  // Fires reminders that are due (see remind.js). Runs on start, every 30 seconds and when you come back
  // to the app, so reminders pop up only while Smart Mail is open on this device.
  // The morning summary (app/digest.js): opt-in, once a day after 7 AM, while Smart Mail is open.
  function checkDigest() {
    if (!loaded || !window.SMDigest || localStorage.getItem('sm-digest-am') !== '1' || !SMDigest.due(localStorage.getItem('sm-digest-day'), Date.now())) return;
    localStorage.setItem('sm-digest-day', SMDigest.dayKey(Date.now()));
    var d = SMDigest.build(needItems().filter(function (i) { return i.at; }).map(function (i) { return { title: i.m ? shortTitle(i.m.subject) : i.c.title, at: i.at }; }), Date.now());
    if (!d) return;
    systemNotice(d.text, '#/today', 'sm-digest');
    toast('Good morning. ' + d.text, 12000);
  }
  function checkReminders() {
    checkDigest();
    if (!window.SMRemind) return;
    var fired = SMRemind.due(remindMap, calItems(), Date.now());
    if (!fired.length) return;
    store.set('sm-remind', remindMap); saveCal();
    if (window.SMStats) SMStats.bump('reminded', fired.length);
    var lines = fired.map(function (f) {
      var m = mail.find(function (x) { return x.id === f.id; });
      var title = f.title || (m && shortTitle(m.subject)) || 'Reminder';
      var line = f.kind === 'cal' ? SMRemind.label(TYPE_LABEL[f.type] || 'Reminder', title) + ' · ' + whenText(f.at)
        : title + (f.late ? ' (was due ' + whenText(f.at) + ')' : '');
      systemNotice(line, m ? '#/mail/' + m.id : '#/calendar', 'sm-remind-' + f.id + '-' + f.at);
      return line;
    });
    toast(lines.length > 1 ? lines.length + ' reminders: ' + lines.join(' · ') : fired[0].kind === 'cal' ? lines[0] : SMRemind.label('Reminder', lines[0]), 10000);
  }
  // A phone or computer notification too, if you allowed them. Phones only show one through the service worker.
  function systemNotice(text, hash, tag) {
    if (!window.Notification || Notification.permission !== 'granted') return;
    var opts = { body: text, icon: 'icons/icon-192.png', tag: tag, data: { url: hash } };
    var reg = 'serviceWorker' in navigator && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration() : Promise.resolve(null);
    reg.then(function (r) {
      if (r && r.showNotification) return r.showNotification('Smart Mail reminder', opts);
      new Notification('Smart Mail reminder', opts);
    }).catch(function () { /* the reminder still shows in the app */ });
  }
  function askToNotify() {
    if (window.Notification && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (er) { /* fine */ } }
  }

  // ---------- Google Calendar sync (app/gcal.js; Settings > Google Calendar) ----------
  // Off until you turn it on. Then your deadlines and your own items go into a "Smart Mail" calendar in your
  // Google Calendar a few seconds after anything changes, while Smart Mail is open. Google sign-in only.
  // sm-gcal: { on, calId, synced: { key: { id, h, end } }, last, count, error }
  var gcal = store.get('sm-gcal', { on: false, calId: '', synced: {}, last: 0, count: 0, error: '' });
  var gcalTimer = null, gcalBusy = false;
  function saveGcal() { store.set('sm-gcal', gcal); }
  function gcalCan() { return !!(api && api.google && window.SMGcal && window.GM && GM.calendar); }
  function gcalWanted() {
    var mailDates = visibleMail().filter(function (m) {
      return m.deadline && m.section !== 'junk' && m.section !== 'scam' && m.section !== 'otp' && !replaced(m) && !isDone(m.id) && !isSkipped(m.id);
    }).map(function (m) {
      return { id: m.id, title: shortTitle(m.subject), start: m.deadline, kind: kindOf(m), sure: isSure(m), from: m.fromName || m.from };
    });
    var tz = 'UTC';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { /* older browser */ }
    return { list: SMGcal.want({ mail: mailDates, items: calItems(), origin: location.origin, tz: tz }), tz: tz };
  }
  // Called on every redraw: runs a sync a few seconds later, at most one waiting at a time.
  function gcalSoon(ms) {
    if (!gcal.on || !loaded || !gcalCan() || gcalTimer) return;
    gcalTimer = setTimeout(function () { gcalTimer = null; gcalRun(); }, ms == null ? 3000 : ms);
  }
  function gcalRun(byHand) {
    if (!gcal.on || !gcalCan() || gcalBusy) return Promise.resolve();
    if (!GM.hasCalendar()) {
      gcal.error = 'Google has not given Smart Mail the Calendar permission yet.'; saveGcal(); gcalShow();
      return Promise.resolve();
    }
    gcalBusy = true;
    var w = gcalWanted();
    return SMGcal.sync(gcal, w.list, GM.calendar, Date.now(), w.tz).then(function (r) {
      gcal.calId = r.state.calId; gcal.synced = r.state.synced; gcal.error = r.error; gcal.count = Object.keys(r.state.synced).length;
      if (!r.error) gcal.last = Date.now();
      saveGcal();
      if (r.more) gcalSoon(1500);
      if (byHand) toast(r.error ? r.error : 'Google Calendar is up to date');
    }, function (e) {
      gcal.error = e && (e.expired || e.redirecting) ? 'Your Google sign-in ran out. It syncs again once you continue.' : (e && e.message) || 'Could not reach Google Calendar.';
      saveGcal();
      if (byHand) toast(gcal.error);
    }).then(function () { gcalBusy = false; gcalShow(); });
  }
  // The status line in Settings, updated in place.
  function gcalStatus() {
    if (!gcal.on) return '<p class="status-line" data-gcal-status>Off.' + (gcal.calId ? ' The “Smart Mail” calendar is still in your Google Calendar, as it was.' : '') + '</p>';
    if (gcal.error) return '<p class="status-line warn" data-gcal-status role="status">On, but not syncing: ' + esc(gcal.error) + '</p>';
    if (!gcal.last) return '<p class="status-line" data-gcal-status role="status">On. Syncing…</p>';
    return '<p class="status-line ok" data-gcal-status role="status">● On. ' + gcal.count + ' event' + (gcal.count === 1 ? '' : 's') + ' in your “Smart Mail” calendar. Synced ' + gcalAgo(gcal.last) + '.</p>';
  }
  function gcalAgo(t) {
    var s = (Date.now() - t) / 1000;
    if (s < 45) return 'just now';
    if (s < 3600) { var m = Math.max(1, Math.round(s / 60)); return m + ' minute' + (m === 1 ? '' : 's') + ' ago'; }
    if (s < 86400) { var h = Math.round(s / 3600); return h + ' hour' + (h === 1 ? '' : 's') + ' ago'; }
    return 'on ' + fullDate(new Date(t).toISOString());
  }
  // Redraws the card in place. If you were using one of its controls, the switch keeps the focus.
  function gcalShow() {
    var box = document.querySelector('[data-gcal-card]');
    if (!box) return;
    var had = box.contains(document.activeElement);
    box.outerHTML = gcalCard();
    var sw = had && document.querySelector('[data-gcal-pref]');
    if (sw) sw.focus();
  }
  function gcalCard() {
    var can = gcalCan();
    return '<section class="card set-sec" aria-labelledby="h-gcal" data-gcal-card><h3 class="set-title" id="h-gcal">Google Calendar</h3>' +
      (can ? '<label class="switch-row"><span><strong>Add my dates to Google Calendar</strong><small>Deadlines from your mail and the items you add go into a calendar called “Smart Mail” in your Google Calendar, with reminders, so your phone reminds you even when Smart Mail is closed. Smart Mail can only see and change that one calendar, never your other calendars. It syncs while Smart Mail is open.</small></span>' +
        '<input type="checkbox" role="switch" data-gcal-pref' + (gcal.on ? ' checked' : '') + '><i aria-hidden="true"></i></label>' + gcalStatus() +
        '<div class="actions">' + (gcal.on ? '<button class="btn" type="button" data-gcal-now>Sync now</button>' : '') +
          (gcal.on && gcal.error && !GM.hasCalendar() ? '<button class="btn primary" type="button" data-gcal-allow>Give permission</button>' : '') +
          (!gcal.on && gcal.calId ? '<button class="btn danger" type="button" data-gcal-remove>Remove the Smart Mail calendar</button>' : '') + '</div>' +
        '<p class="hint">Marked done, deleted or a date removed: the event goes too, if it is still to come. Past events stay as a record. Dates Smart Mail is not sure about say “Check date”.</p>'
        : '<p class="hint">Works when you sign in with Google. With a private link, use <strong>Add to calendar</strong> on a date to get a calendar file instead.</p>') +
      '</section>';
  }
  function gcalToggle(on) {
    gcal.on = on; gcal.error = ''; saveGcal();
    if (!on) { clearTimeout(gcalTimer); gcalTimer = null; gcalShow(); toast('Google Calendar sync is off. The Smart Mail calendar stays as it is.'); return; }
    if (!GM.hasCalendar()) { gcalShow(); GM.askCalendar().then(function () { gcalRun(); }); return; }
    gcalShow(); gcalRun();
  }
  function gcalRemove() {
    if (!window.confirm('Remove the “Smart Mail” calendar from your Google Calendar? Only that calendar and its events go. Your mail and your items in Smart Mail stay.')) return;
    var req = GM.calendar;
    var go = GM.hasCalendar() ? SMGcal.removeCalendar(gcal, req) : Promise.reject(new Error('Turn sync on once to give permission, then remove it.'));
    go.then(function (s) { gcal.calId = s.calId; gcal.synced = s.synced; gcal.count = 0; gcal.last = 0; saveGcal(); toast('The Smart Mail calendar was removed'); },
      function (e) { toast((e && e.message) || 'Could not remove it'); }).then(gcalShow);
  }
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('[data-gcal-pref]')) gcalToggle(e.target.checked);
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-gcal-now],[data-gcal-allow],[data-gcal-remove]');
    if (!t) return;
    if (t.matches('[data-gcal-now]')) gcalRun(true);
    else if (t.matches('[data-gcal-allow]')) GM.askCalendar().then(function () { gcalRun(true); });
    else gcalRemove();
  });
  // ---------- Courses (found from course codes in your mail) ----------
  var courseEdits = store.get('sm-courses', { added: [], removed: [], map: {} });
  // One name for a course code, however it is typed: "ECE 201", "ece-201" and "ece201" are all ECE201.
  function courseName(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var c = /^([a-z]{2,4})[\s-]?(\d{3,4}[a-z]?)$/i.exec(t);
    return c ? (c[1] + c[2]).toUpperCase() : t;
  }
  courseEdits.added = courseEdits.added.map(courseName).filter(function (c, i, all) { return all.findIndex(function (x) { return x.toLowerCase() === c.toLowerCase(); }) === i; });
  function saveCourses() { store.set('sm-courses', courseEdits); }
  function courseFor(m) {
    if (courseEdits.map[m.id]) return courseEdits.removed.indexOf(courseEdits.map[m.id]) >= 0 ? '' : courseEdits.map[m.id];
    var c = courseOf(m);
    return c && courseEdits.removed.indexOf(c) < 0 ? c : '';
  }
  function courseList() {
    var by = {};
    visibleMail().forEach(function (m) {
      var c = courseFor(m);
      if (!c) return;
      if (!by[c]) by[c] = { name: c, mails: [] };
      by[c].mails.push(m);
    });
    courseEdits.added.forEach(function (c) { if (courseEdits.removed.indexOf(c) < 0 && !by[c]) by[c] = { name: c, mails: [] }; });
    return Object.keys(by).map(function (k) { by[k].mails.sort(byNewest); return by[k]; })
      .sort(function (a, b) { return (b.mails[0] ? new Date(b.mails[0].date) : 0) - (a.mails[0] ? new Date(a.mails[0].date) : 0) || a.name.localeCompare(b.name); });
  }
  function syncCourse(name) {
    var words = name.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
    var n = 0;
    visibleMail().forEach(function (m) {
      if (courseEdits.map[m.id]) return;
      var t = (m.subject + ' ' + m.snippet).toLowerCase();
      var code = /^([A-Z]{2,4})(\d{3,4}[A-Z]?)$/.exec(name);
      if (t.indexOf(name.toLowerCase()) >= 0 || (code && new RegExp('\\b' + code[1] + '[\\s-]?' + code[2] + '\\b', 'i').test(t)) || (words.length > 1 && words.every(function (w) { return t.indexOf(w) >= 0; }))) { courseEdits.map[m.id] = name; n++; }
    });
    saveCourses();
    return n;
  }

  // ---------- Theme ----------
  var THEMES = ['paper', 'slate', 'quiet'];
  var THEME_NAME = { paper: 'Warm Paper', slate: 'Slate Light', quiet: 'Quiet Dark', auto: 'Auto' };
  var themeMode = (function (t) { return t === 'light' ? 'paper' : t === 'dark' ? 'quiet' : t === 'system' ? 'auto' : t; })(localStorage.getItem('sm-theme') || 'paper');
  if (!THEME_NAME[themeMode]) themeMode = 'paper';
  var darkQuery = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    var palette = themeMode === 'auto' ? (darkQuery.matches ? 'quiet' : 'paper') : themeMode;
    document.documentElement.dataset.palette = palette;
    document.documentElement.dataset.theme = palette === 'quiet' ? 'dark' : 'light';
    var bg = { paper: '#F8F5F0', slate: '#F2F4F7', quiet: '#141312' }[palette];
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) { meta.setAttribute('content', bg); });
  }
  function setTheme(mode) {
    if (!THEME_NAME[mode]) return;
    themeMode = mode;
    localStorage.setItem('sm-theme', mode);
    var root = document.documentElement;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('theme-fade'); setTimeout(function () { root.classList.remove('theme-fade'); }, 300); }
    applyTheme();
    renderFoot();
  }
  // Mail list density (review 7): Comfortable (default) or Compact. Kept on this device, like the theme.
  var density = localStorage.getItem('sm-density') === 'compact' ? 'compact' : 'comfortable';
  function applyDensity() { document.documentElement.dataset.density = density; }
  applyDensity();
  darkQuery.addEventListener('change', applyTheme);

  // ---------- Sidebar ----------
  var NAV = {
    galaxy:        { label: 'Galaxy',           icon: 'cube',     href: '#/3d' },
    today:         { label: 'Today',            icon: 'today',    href: '#/' },
    calendar:      { label: 'Calendar',         icon: 'calendar', href: '#/calendar' },
    all:           { label: 'All mail',         icon: 'mail',     href: '#/all' },
    pinned:        { label: 'Pinned',           icon: 'pin',      href: '#/pinned' },
    courses:       { label: 'Courses',          icon: 'book',     href: '#/c/courses' },
    opportunities: { label: 'Opportunities',    icon: 'star',     href: '#/c/opportunities' },
    people:        { label: 'People',           icon: 'person',   href: '#/c/people' },
    otp:           { label: 'OTPs & passwords', icon: 'lock',     href: '#/c/otp', locked: true },
    scam:          { label: 'Possible scams',   icon: 'alert',    href: '#/c/scam' },
    'else':        { label: 'Everything else',  icon: 'inbox',    href: '#/c/else' }
  };
  var NAV_DEFAULT = ['galaxy', 'today', 'calendar', 'all', 'pinned', 'courses', 'opportunities', 'people', 'otp', 'scam', 'else'];
  var sideCfg = store.get('sm-sidebar', null);
  function navOrder() {
    var order = (sideCfg && sideCfg.order || []).filter(function (k) { return NAV[k]; });
    // An order saved before an item existed: the item goes after the one that is before it here (Galaxy goes first).
    NAV_DEFAULT.forEach(function (k, i) { if (order.indexOf(k) < 0) order.splice(i ? order.indexOf(NAV_DEFAULT[i - 1]) + 1 : 0, 0, k); });
    return order;
  }
  function navHidden(k) { return !NAV[k].locked && !!(sideCfg && sideCfg.hidden && sideCfg.hidden[k]); }
  function counts() {
    var c = { unread: {}, total: {}, all: 0, allUnread: 0, pinned: 0 };
    CAT_ORDER.forEach(function (k) { c.unread[k] = 0; c.total[k] = 0; });
    visibleMail().forEach(function (m) {
      var k = catOf(m);
      c.total[k]++; c.all++;
      if (m.pinned) c.pinned++;
      if (!m.read) { c.unread[k]++; c.allUnread++; }
    });
    c.needs = needItems().length;
    var now = Date.now();
    c.calendar = occurrences(now, dayStart(now) + 14 * 864e5).filter(function (o) { return !o.done; }).length;
    return c;
  }
  function navCount(k, c) {
    if (k === 'today') return c.needs;
    if (k === 'calendar') return c.calendar;
    if (k === 'all') return c.all;
    if (k === 'pinned') return c.pinned;
    if (k === 'galaxy') return 0;
    return c.total[k];
  }
  function currentKey(route) {
    if (route.name === 'today') return 'today';
    if (route.name === 'calendar') return 'calendar';
    if (route.name === 'all') return route.filter === 'pinned' ? 'pinned' : 'all';
    if (route.name === '3d') return 'galaxy';
    if (route.name === 'cat') return route.id;
    if (route.name === 'mail') return mailFrom ? currentKey(parseRoute(mailFrom.hash)) : 'all';
    if (route.name === 'ask') return 'today';
    return route.name;
  }
  function renderNav(route) {
    var c = counts(), cur = currentKey(route);
    var html = '<button class="nav-item nav-compose" type="button" data-compose>' + icon('pencil') + '<span>Compose</span></button>';
    navOrder().forEach(function (k) {
      if (navHidden(k)) return;
      var n = navCount(k, c);
      html += '<a class="nav-item" href="' + NAV[k].href + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + icon(NAV[k].icon) +
        '<span>' + NAV[k].label + '</span>' + (n ? '<span class="count" aria-label="' + n + (k === 'today' ? ' need you' : k === 'calendar' ? ' coming up' : n === 1 ? ' email' : ' emails') + '">' + n + '</span>' : '') + '</a>';
    });
    $('#side-nav').innerHTML = html;
    renderFoot(route);
    function tab(href, keys, label, ic, count) {
      var on = keys.indexOf(cur) !== -1;
      return '<a class="tab" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(ic) +
        '<span>' + label + '</span>' + (count ? '<span class="dot" aria-label="' + count + '">' + count + '</span>' : '') + '</a>';
    }
    $('#tab-nav').innerHTML = tab('#/', ['today'], 'Today', 'today', c.needs) + tab('#/calendar', ['calendar'], 'Calendar', 'calendar') +
      tab('#/3d', ['galaxy'], 'Galaxy', 'cube') +
      tab('#/all', ['all'], 'All mail', 'mail') +
      tab('#/more', ['more', 'pinned', 'courses', 'opportunities', 'people', 'otp', 'scam', 'else', 'settings', 'activity', 'members', 'help', 'digest'], 'More', 'more');
  }
  var lastRoute = null;
  function renderFoot(route) {
    route = route || lastRoute || parseRoute();
    lastRoute = route;
    var p = profile();
    var sw = THEMES.map(function (t) {
      return '<button class="swatch" type="button" data-theme-pick="' + t + '" aria-pressed="' + (themeMode === t) + '" aria-label="' + THEME_NAME[t] + ' theme" title="' + THEME_NAME[t] + '"></button>';
    }).join('') + '<button class="swatch auto" type="button" data-theme-pick="auto" aria-pressed="' + (themeMode === 'auto') + '" title="Follow the system">Auto</button>';
    var me = SMme();
    $('#side-foot').innerHTML =
      '<div class="swatches" role="group" aria-label="Theme"><span>Theme</span>' + sw + '</div>' +
      '<button class="foot-link" type="button" data-customize>Customize sidebar…</button>' +
      (serverState.admin ? '<a class="foot-link" href="#/members"' + (route.name === 'members' ? ' aria-current="page"' : '') + '>Admin</a>' : '') +
      '<a class="foot-link" href="#/settings"' + (route.name === 'settings' ? ' aria-current="page"' : '') + '>Settings</a>' +
      '<button class="foot-link" type="button" data-invite>Invite a classmate</button>' +
      '<div class="me">' + (p.name || me ? '<div class="me-name">' + esc(p.name || me.split('@')[0]) + '</div>' : '<div class="me-name">Sample mail</div>') +
        '<div class="me-sub">' + esc(me || 'Not signed in') + (yearShown() ? ' · ' + esc(yearShown().label) : '') + '</div></div>';
  }
  function SMme() { return String((GM && GM.email && GM.email()) || store.get('sm-me', '') || ''); }
  // Year of study: what is shown under the name, and what Smart Mail guessed (see year.js).
  var yearCache = { key: '', value: null };
  function yearGuess() {
    if (!api || !window.SMYear) return null; // sample mail is not about anyone
    var me = SMme(), key = me + '|' + mail.length + '|' + (mail[0] ? mail[0].id : '') + '|' + new Date().toDateString();
    if (yearCache.key !== key) yearCache = { key: key, value: SMYear.detect({ email: me, mail: mail }) };
    return yearCache.value;
  }
  function yearShown() { return window.SMYear ? SMYear.shown(store.get('sm-profile', {}), yearGuess()) : null; }
  function yearSettings() {
    var p = store.get('sm-profile', {}), g = yearGuess(), sug = window.SMYear ? SMYear.suggestion(p, g) : null, sh = yearShown();
    var html = '';
    if (sug) {
      var auto = sug.confidence === 'high';
      html += '<div class="year-guess span2" role="group" aria-label="Detected year">' +
        '<p style="margin:0"><strong>Smart Mail thinks you are in your ' + esc(sug.label.toLowerCase()) + '.</strong> ' + esc(sug.why) + '</p>' +
        '<p class="hint" style="margin:4px 0 0">' + (auto ? 'It is shown under your name now. ' : 'It is only a guess, so it is not shown under your name unless you use it. ') +
        'This comes from your email address and mail on this device. Nothing is sent anywhere.</p>' +
        '<div class="row" style="margin-top:10px"><button class="btn" type="button" data-setting="year-use">Use this year</button>' +
        '<button class="btn" type="button" data-setting="year-no">Not right</button></div></div>';
    } else if (sh && sh.source === 'accepted') {
      html += '<p class="hint span2" style="margin:0">Set from what Smart Mail found. It moves up by itself on 1 July.</p>';
    }
    return html;
  }
  function profile() {
    var p = store.get('sm-profile', {});
    if (!p.name) { var n = localStorage.getItem('sm-ai-name'); if (n) p.name = n; }
    return p;
  }

  // ---------- Addresses ----------
  // #/ Today · #/calendar · #/all · #/c/<category>[/<course>] · #/mail/<id> · #/ask/<question>[/<filters>]
  // Old links (#/s/<section>) still work.
  // Where the open email was opened from: { hash, q, filter, limit, ids }. ids: the emails that were listed, when it was a
  // search, a filter, a course or Ask, so next and previous stay inside it. Kept with the page's place in the browser's
  // history, so it survives a reload and the browser's own Back button.
  var mailFrom = null;
  function openedFrom(hash) {
    var r = parseRoute(hash), list = null;
    if (r.name === 'ask') { var res = askResults(r.q, r.f); list = res && res.list.slice(0, ASK_SHOW).map(function (x) { return x.m; }); }
    else if ((r.name === 'all' || r.name === 'cat') && (r.course || r.filter || listState.filter || listState.q.trim())) list = listFor(r);
    return { hash: hash || '#/', q: listState.q, filter: listState.filter, limit: listState.limit, ids: list && list.map(function (m) { return m.id; }) };
  }
  function backTo() {
    var r = mailFrom ? parseRoute(mailFrom.hash) : { name: 'all' };
    var label = r.course || (r.name === 'cat' ? CATS[r.id].name : r.filter === 'pinned' ? 'Pinned' : r.filter === 'starred' ? 'Starred' : r.name === 'ask' ? 'Ask results' : r.name === '3d' ? 'Galaxy' : PAGE_TITLES[r.name] || 'All mail');
    return { href: mailFrom ? mailFrom.hash : '#/all', label: label };
  }
  // The screen an address stands for (the current address when none is given).
  function parseRoute(hash) {
    var parts = (hash === undefined ? location.hash : hash).replace(/^#\/?/, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var p = parts[0];
    if (p === 's' && parts[1]) {
      if (parts[1] === 'starred') return { name: 'all', filter: 'starred' };
      return SEC2CAT[parts[1]] ? { name: 'cat', id: SEC2CAT[parts[1]] } : { name: 'all' };
    }
    if (p === 'c' && CATS[parts[1]]) return { name: 'cat', id: parts[1], course: parts[2] || '' };
    if (p === 'pinned') return { name: 'all', filter: 'pinned' };
    if (p === 'mail' && parts[1]) return { name: 'mail', id: parts[1] };
    if (p === 'ask') return { name: 'ask', q: parts[1] || '', f: (parts[2] || '').split(',').filter(Boolean) };
    if (['calendar', 'all', 'activity', '3d', 'more', 'settings', 'digest', 'help', 'members'].indexOf(p) >= 0) return { name: p };
    return { name: 'today' };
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
    // opt.signal (an AbortController's) cancels the request, for Stop in the Mail Assistant.
    post: function (body, opt) {
      if (api && api.google) return GM.post(body, opt);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      body.token = api.token;
      return fetch(api.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: opt && opt.signal })
        .then(function (r) { return r.json(); });
    },
    bodies: function (ids) { return api && api.google && GM.bodies ? GM.bodies(ids) : Promise.resolve([]); },
    // An action the assistant suggests (a calendar item or a reminder): opens the filled-in form; nothing is
    // saved until you tap Save.
    propose: function (preset) {
      var p = preset || {}, t = new Date(p.start);
      if (isNaN(t)) return;
      newDialog({ title: String(p.title || '').slice(0, 120), type: TYPE_LABEL[p.type] ? p.type : 'reminder', start: t.toISOString(),
        end: p.end && !isNaN(new Date(p.end)) ? new Date(p.end).toISOString() : '', remind: p.remind == null ? (p.type === 'reminder' ? 0 : '') : p.remind,
        notes: String(p.notes || '').slice(0, 1000), mailId: p.mailId && mail.some(function (x) { return x.id === p.mailId; }) ? p.mailId : '' });
    },
    // Sends an email from your own account. Only called after you tap Send and confirm.
    send: function (mailOut) {
      // A reply written by the assistant on an email page stays in that conversation.
      var rt = parseRoute(), rc = rt.name === 'mail' && readerCache[rt.id];
      if (rc && !mailOut.threadId && /^re:/i.test(mailOut.subject || '') && rc.headers) {
        mailOut.threadId = rc.threadId; mailOut.inReplyTo = rc.headers.messageId; mailOut.references = rc.headers.references;
      }
      if (api && api.google) return GM.send(mailOut);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      return window.SM.post({ action: 'send', to: mailOut.to, cc: mailOut.cc || '', bcc: mailOut.bcc || '', subject: mailOut.subject, body: mailOut.body,
        html: mailOut.html || '', attachments: mailOut.attachments || [],
        threadId: mailOut.threadId || '', inReplyTo: mailOut.inReplyTo || '', references: mailOut.references || '' })
        .then(function (r) { if (!r.ok) throw new Error(r.error || 'failed'); return r; });
    }
  };

  // ---------- Views ----------
  var listState = { q: '', limit: 60, quietOpen: false, filter: '' };
  var stripDay = null; // the day picked in the 14-day strip (start-of-day ms), or null
  var askFilters = [];
  var ASK_CHIPS = [['deadline', 'Has deadline'], ['faculty', 'From faculty'], ['week', 'This week'], ['reply', 'Needs reply']];

  function monogram(m) {
    var n = String(m.fromName || m.from || '?').replace(/["']/g, '').trim();
    var parts = n.split(/\s+/).filter(function (w) { return /^[A-Za-z]/.test(w) && !/^(dr|prof|mr|ms|mrs)\.?$/i.test(w); });
    return ((parts[0] || n).charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
  }
  function catPill(m) {
    var k = catOf(m);
    return '<span class="cat-pill" style="--c:' + CATS[k].color + '">' + icon(CATS[k].icon) + esc(CATS[k].name) + '</span>';
  }
  // Mail that stays in its category but looks odd: the sorting rules start its reason with "Be careful" (Rules.js).
  function isCareful(m) { return m.section !== 'scam' && /^Be careful/.test(String(m.reason)); }
  // A forwarded mail's preview starts with "---- Forwarded message ---- From: … Date: … To: …".
  // Show the forwarded message itself instead.
  function previewText(t) {
    var x = String(t || '').replace(/^\s*-{2,}\s*(Forwarded message|Original Message)\s*-{2,}\s*/i, '');
    if (x === t || !/^(From|Date|Sent|Subject|To|Cc)\s*:/i.test(x)) return t;
    var parts = x.split(/\s*\b(From|Date|Sent|Subject|To|Cc)\s*:\s*/i);
    var key = parts[parts.length - 2] || '', last = parts[parts.length - 1] || '', body = '';
    if (/^(From|To|Cc)$/i.test(key)) {
      var k = last.lastIndexOf('>');
      body = k >= 0 ? last.slice(k + 1) : last.replace(/^([^\s@]+@[^\s,;]+[,;]?\s*)+/, '');
    }
    return body.trim() || 'Forwarded message';
  }
  function mailRow(m, opts) {
    opts = opts || {};
    var hasAtt = m.hasAttachment || m.attachments && m.attachments.length;
    var snip = m.section === 'otp' && isCodeMail(m) ? 'Code hidden. Open to see it.' : (m.snippet || '');
    snip = previewText(snip);
    return '<li><a class="mrow' + (m.read ? '' : ' unread') + '" href="#/mail/' + esc(m.id) + '">' +
      '<span class="av" aria-hidden="true" style="--av:' + SMLook.avatarColor(m.from || m.fromName) + '">' + esc(SMLook.initials(m.fromName, m.from)) + '</span>' +
      '<span class="mrow-top"><span class="mrow-from">' + esc(m.fromName || m.from) + '</span></span>' +
      '<span class="mrow-subj">' + (m.read ? '' : '<span class="sr-only">Unread. </span>') + (isCareful(m) ? '<span class="careful">Be careful</span> ' : '') + esc(m.subject || '(no subject)') + '</span>' +
      (snip ? '<span class="mrow-snip">' + esc(snip) + '</span>' : '') +
      '<span class="mrow-side"><time datetime="' + esc(m.date) + '" title="' + esc(new Date(m.date).toLocaleString()) + '">' + timeAgo(m.date) + '</time>' +
        (opts && opts.noPill ? '' : catPill(m)) +
        '<span class="mrow-flags">' + (hasAtt ? icon('clip') : '') + (m.pinned ? '<span class="on" role="img" aria-label="Pinned">' + icon('pin') + '</span>' : '') + (m.starred ? '<span class="on" aria-label="Starred">' + icon('star') + '</span>' : '') + '</span></span>' +
      '<span class="mrow-hover">' +
        '<button class="icon-btn" type="button" data-row-done="' + esc(m.id) + '" title="Mark done" aria-label="Mark done">' + icon('check') + '</button>' +
        '<button class="icon-btn" type="button" data-row-remind="' + esc(m.id) + '" title="Remind me" aria-label="Remind me">' + icon('bell') + '</button>' +
        '<button class="icon-btn" type="button" data-row-move="' + esc(m.id) + '" title="Move to…" aria-label="Move to another category">' + icon('move') + '</button>' +
      '</span></a></li>';
  }
  function skeleton(kind) {
    var rows = '';
    if (kind === 'today') return '<div class="sk sk-line" style="width:180px"></div><div class="sk sk-title"></div><div class="sk sk-title" style="width:45%"></div>' +
      '<div class="sk sk-card" style="height:110px;margin-top:24px"></div><div class="sk sk-card" style="height:120px"></div><div class="sk sk-card"></div><div class="sk sk-card"></div>';
    // Shaped like a mail row (avatar and three lines), so the page does not jump when the mail arrives (Part E).
    for (var i = 0; i < 7; i++) rows += '<div class="sk-mrow"><span class="sk sk-av"></span><span class="sk-lines"><span class="sk sk-l" style="width:' + [34, 42, 28, 38][i % 4] + '%"></span>' +
      '<span class="sk sk-l" style="width:' + [78, 66, 84, 70][i % 4] + '%"></span><span class="sk sk-l" style="width:' + [58, 72, 50, 64][i % 4] + '%"></span></span></div>';
    return '<div class="sk sk-title" style="width:240px"></div>' + rows;
  }
  // An empty page: a small drawing, what is going on, and one useful thing to do (Part E).
  function emptyState(text, action) {
    return '<div class="card empty-state"><svg class="empty-art" viewBox="0 0 96 72" aria-hidden="true" focusable="false">' +
      '<rect class="ea-box" x="10" y="20" width="68" height="44" rx="8"/><path class="ea-flap" d="M12 24l32 22 32-22"/>' +
      '<circle class="ea-dot" cx="76" cy="20" r="10"/><path class="ea-tick" d="M71.5 20.5l3 3 6-7"/></svg>' +
      '<p>' + text + '</p>' + (action || '') + '</div>';
  }

  // Messages from the admins, pinned first. Each person can hide a message on their own device.
  function hiddenAnn() { var h = store.get('sm-ann-hidden', []); return Array.isArray(h) ? h : (h ? [h] : []); }
  function annItems() {
    var l = serverState.announcements;
    if (!l || !l.length) l = serverState.announcement ? [serverState.announcement] : [];
    return l.filter(function (a) { return a && a.text; });
  }
  function announceBanner() {
    var hidden = hiddenAnn();
    return annItems().filter(function (a) { return hidden.indexOf(a.id) === -1; }).map(function (a) {
      return '<div class="announce" role="status">' + icon('bell') + '<p><strong>From the admin:</strong> ' + esc(a.text) + '</p>' +
        '<button class="icon-btn bare" type="button" data-setting="ann-hide" data-ann-id="' + esc(a.id) + '" aria-label="Hide this message">' + icon('x') + '</button></div>';
    }).join('');
  }
  // The first mail comes in a few rounds (Google's limits). Until it is all here the page says so.
  function loadingNote() {
    return api && serverState.loading ? '<p class="hint loading-note" role="status">' + icon('clock') + ' Still loading your mail. Keep Smart Mail open, older mail comes in by itself.</p>' : '';
  }
  function dateBlock() {
    var d = new Date();
    return '<div class="pg-date"><div class="d">' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + '</div>' +
      '<div class="w">' + d.toLocaleDateString(undefined, { weekday: 'long' }) + '</div></div>';
  }
  function numWord(n) { return n === 1 ? 'thing needs' : 'things need'; }

  // What the coloured dots mean (Part E). To do uses the event colour.
  function typeLegend() {
    return '<span class="legend"><span class="sr-only">Dot colours: </span>' + [['deadline', 'Deadline'], ['event', 'Event or to do'], ['reminder', 'Reminder'], ['task', 'Task']].map(function (x) {
      return '<span><i style="--mk:' + typeMark(x[0]) + '"></i>' + x[1] + '</span>';
    }).join('') + '</span>';
  }
  function stripHtml(from) {
    var t0 = dayStart(Date.now()), days = '', end = t0 + 14 * 864e5;
    var occ = occurrences(t0, end);
    for (var i = 0; i < 14; i++) {
      var d = new Date(t0 + i * 864e5), ds = dayStart(d);
      var items = occ.filter(function (o) { return dayStart(o.at) === ds && !o.done; });
      days += '<button class="day" type="button" data-strip-day="' + ds + '"' + (i === 0 ? ' aria-current="date"' : '') + ' aria-pressed="' + (stripDay === ds) + '">' +
        // A screen reader says the full date; the short "Sa 26" is for the eye only.
        '<span class="sr-only">' + d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (items.length ? ', ' + items.length + ' item' + (items.length > 1 ? 's' : '') : '') + '</span>' +
        '<span class="dw" aria-hidden="true">' + d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2) + '</span><span class="dn" aria-hidden="true">' + d.getDate() + '</span>' +
        '<span class="dots">' + items.slice(0, 3).map(function (o) { return '<i style="--mk:' + typeMark(o.kind) + '"></i>'; }).join('') + '</span></button>';
    }
    var shown = occ.filter(function (o) { return !o.done && (stripDay === null || dayStart(o.at) === stripDay); });
    // Review 6: on a phone only the next 3 show (CSS hides .xtra), then a link to Calendar; a chosen day shows all of its items.
    var cap = stripDay === null && shown.length > 3;
    var list = shown.map(function (o, i) {
      var xtra = cap && i >= 3 ? ' class="xtra"' : '';
      var label = '<span class="mk" style="--mk:' + typeMark(o.kind) + '"></span>' + icon(TYPE_ICON[o.kind] || 'clock') +
        '<span class="dd">' + new Date(o.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + '</span>' + esc(o.title);
      return o.m ? '<a' + xtra + ' href="#/mail/' + esc(o.m.id) + '">' + label + '</a>' : '<button' + xtra + ' type="button" data-cal-open="' + esc(o.id) + '">' + label + '</button>';
    }).join('') + (cap ? '<a class="strip-all" href="#/calendar" data-cal-all>See all ' + shown.length + ' in Calendar' + icon('right') + '</a>' : '');
    var fmt = function (t) { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
    return '<section class="card strip" aria-label="Next 14 days"><div class="strip-head"><strong>Next 14 days</strong>' + typeLegend() + '<span class="strip-range">' + fmt(t0) + ' — ' + fmt(end - 864e5) + '</span></div>' +
      '<div class="days">' + days + '</div>' +
      '<div class="strip-list">' + (list || '<span class="muted">' + (stripDay === null ? 'Nothing dated in the next two weeks.' : 'Nothing on this day.') + '</span>') + '</div></section>';
  }

  function needCard(it) {
    var m = it.m, c = it.c, kind = it.kind;
    var title = m ? shortTitle(m.subject) : c.title;
    var when = it.at ? (m ? dateMeaning(m) : (kind === 'deadline' ? 'Due ' : kind === 'event' ? 'Starts ' : '') + (c.allDay ? cleanDay(it.at) : whenText(it.at))) : '';
    var onDate = c ? ' data-need-at="' + esc(it.at) + '"' : ''; // a repeating item: Done and Skip are for this date
    var meta;
    if (m) {
      var v = venueOf(m);
      // A venue matters for events; a Courses or People deadline ("Pay by", "Due") says who it is from.
      if (it.at && (v || m.section === 'opportunities')) meta = 'Venue: ' + (v ? esc(v) : 'Not mentioned in the mail');
      else meta = it.at ? 'From ' + esc(m.fromName || m.from) : esc(actionWhy(m)) + ' · from ' + esc(m.fromName || m.from);
    } else meta = c.notes ? esc(c.notes) : 'Added by you';
    var card = m && parseCard(m), form = card && /^https?:\/\//.test(card.form_link || '') ? card.form_link : '';
    var primary = m ? (form ? '<a class="btn" href="' + esc(form) + '" target="_blank" rel="noopener noreferrer">Register' + icon('arrowUR') + '</a>'
      : actionWhy(m) === 'Reply' ? '<button class="btn" type="button" data-need-reply="' + esc(m.id) + '">' + icon('reply') + 'Reply</button>'
      : '<a class="btn ghost" href="#/mail/' + esc(m.id) + '">Open mail' + icon('right') + '</a>') : '';
    var u = it.at ? SMLook.urgency(it.at) : ''; // Overdue, Today, Tomorrow, This week, Later: a word and a colour (Part E)
    return '<article class="card need' + (u ? ' u-' + u : '') + '" data-need="' + esc(it.id) + '">' +
      '<div class="need-top">' + (u ? '<span class="urg urg-' + u + '">' + SMLook.LABEL[u] + '</span>' : '') + '<span class="type-chip" style="--mk:' + typeMark(kind) + '"><span class="mk"></span>' + icon(TYPE_ICON[kind] || 'clock') + TYPE_LABEL[kind] +
        (it.at ? '<span class="when">· ' + esc(inDays(it.at).replace(/^./, function (x) { return x.toUpperCase(); })) + '</span>' : '') + '</span>' +
        (when ? '<span class="need-when">' + esc(when) + (m && it.at && !isSure(m) ? ' <span class="chk-date">Check this date</span>' : '') + '</span>' : '') + '</div>' +
      '<h3>' + (m ? '<a href="#/mail/' + esc(m.id) + '">' + esc(title) + '</a>' : esc(title)) + '</h3>' +
      '<p class="need-meta">' + meta + '</p>' +
      '<div class="need-actions">' +
        '<button class="btn ink" type="button" data-need-done="' + esc(it.id) + '"' + onDate + '>' + icon('check') + 'Mark done</button>' +
        '<button class="btn" type="button" data-need-skip="' + esc(it.id) + '"' + onDate + '>Skip</button>' +
        '<button class="btn" type="button" data-remind="' + esc(it.id) + '">' + icon('bell') + 'Remind me…</button>' + primary +
      '</div></article>';
  }
  function coursePanel() {
    var list = courseList().slice(0, 8);
    var rows = list.map(function (c) {
      var top = c.mails[0];
      return '<a class="course-row" href="#/c/courses/' + encodeURIComponent(c.name) + '"><strong>' + esc(c.name) + '</strong><span>' +
        (top ? esc(shortTitle(top.subject)) + ' · ' + c.mails.length + ' mail' + (c.mails.length > 1 ? 's' : '') : 'No mail yet') + '</span></a>';
    }).join('');
    return '<aside aria-labelledby="h-course"><h2 class="sec-title" id="h-course">By course</h2><div class="panel-tools">' +
      '<button class="icon-btn bare more-btn" type="button" data-edit-courses aria-label="Edit courses" title="Edit courses">' + icon('more') + '</button>' +
      '<div class="card side-panel">' + (rows || '<div class="empty-note">No courses found in your mail yet.<br><button class="btn" type="button" data-edit-courses style="margin-top:12px">Add a course</button></div>') + '</div></div></aside>';
  }
  function horizon() {
    var now = Date.now(), soonEnd = dayStart(now) + 14 * 864e5;
    var next = occurrences(soonEnd, now + 400 * 864e5).filter(function (o) { return !o.done; })[0];
    if (!next) return '<section class="card horizon"><p class="pg-kicker">On the horizon</p><h3>Nothing dated yet</h3><p>When an email mentions a date, it shows up in your <a href="#/calendar">Calendar →</a></p></section>';
    var days = Math.round((dayStart(next.at) - dayStart(now)) / 864e5);
    return '<section class="card horizon"><p class="pg-kicker">On the horizon</p><h3>' + esc(next.title) + ' — ' + days + ' days</h3>' +
      '<p>' + (next.m ? 'From ' + esc(next.m.fromName || next.m.from) + '. ' : '') + '<a href="#/calendar">Open Calendar →</a></p></section>';
  }
  // The Ask box with its filter chips: on Today, and above the results.
  function askForm(q) {
    return '<form class="card ask" data-ask-form role="search"><div class="ask-row">' + icon('search') +
      '<label class="sr-only" for="ask-in">Ask about your mail</label><input id="ask-in" name="q" autocomplete="off" maxlength="200" value="' + esc(q) + '" placeholder="' + esc(askPlaceholder()) + '">' +
      '<button class="btn accent" type="submit">Ask</button></div><div class="ask-chips" role="group" aria-label="Filters">' +
      ASK_CHIPS.map(function (f) { return '<button class="chip-f" type="button" data-ask-chip="' + f[0] + '" aria-pressed="' + (askFilters.indexOf(f[0]) >= 0) + '">' + f[1] + '</button>'; }).join('') +
      '</div></form>';
  }
  function viewToday() {
    var c = counts(), items = needItems();
    var mailNeeds = items.filter(function (i) { return i.m; }).length;
    var wait = Math.max(0, c.all - mailNeeds), done = doneToday(), skipped = skippedList().length;
    var head = '<header class="pg-head today-head"><div><div class="m-brand">' + icon('mail') + 'Smart Mail</div>' +
      '<h1 class="pg-title">' + (items.length ? items.length + ' ' + numWord(items.length) + ' you.' : api && serverState.loading ? 'Loading your mail…' : 'All clear.') + '</h1>' +
      (wait ? '<p class="pg-sub">The other ' + wait + ' can wait.</p>' : '') +
      (items.length ? '<div class="pg-progress"><strong>' + done + '</strong> of ' + (items.length + done) + ' done' + (skipped ? ' · <button type="button" data-show-skipped>Skipped (' + skipped + ')</button>' : '') + '</div>' : '') +
      '</div>' + dateBlock() + '</header>';
    var galaxy = '<a class="galaxy-cta" href="#/3d"><span><strong>Mail Galaxy</strong><small>Fly through your ' + c.all + ' emails in 3D</small></span><span class="galaxy-go" aria-hidden="true">Open</span></a>';
    var ask = askForm('');
    if (!items.length) {
      return '<div class="page page-in">' + galaxy + announceBanner() + surveyCard() + head + loadingNote() + horizon() +
        (skipped ? '<button class="btn ink" type="button" data-show-skipped>Show skipped (' + skipped + ')</button>' : '') +
        '<div style="margin-top:28px">' + ask + stripHtml() + '</div></div>';
    }
    // Review 6: what needs you comes first; the 14 days follow it.
    return '<div class="page page-in">' + galaxy + announceBanner() + surveyCard() + head + loadingNote() + ask +
      '<div class="today-grid"><section aria-labelledby="h-need"><h2 class="sec-title" id="h-need">Needs you</h2><div class="stagger">' + items.map(needCard).join('') + '</div></section>' +
      coursePanel() + '</div>' + stripHtml() + '</div>';
  }
  // Phase 6: two questions, once, a week after you started (app/stats.js decides when).
  function surveyCard() {
    if (!api || !window.SMStats || !SMStats.surveyNow()) return '';
    return '<section class="card survey" aria-labelledby="h-survey"><h2 class="sec-title" id="h-survey">Two quick questions</h2>' +
      '<fieldset class="survey-q"><legend>Did Smart Mail save you from missing something?</legend><div class="row">' +
      [['yes', 'Yes'], ['no', 'No'], ['notyet', 'Not sure yet']].map(function (o) { return '<button class="chip-f" type="button" data-survey-pick="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>'; }).join('') +
      '</div></fieldset>' +
      '<label class="field">What went wrong? (optional, please leave out names and email text)<textarea data-survey-text maxlength="500" rows="2"></textarea></label>' +
      '<div class="row"><button class="btn ink" type="button" data-survey-send>Send</button><button class="btn" type="button" data-survey-later>Not now</button></div>' +
      '<p class="hint">Your answers are saved without your name or email.</p></section>';
  }
  function sendSurvey(box) {
    var pick = box.querySelector('[data-survey-pick][aria-pressed="true"]'), text = box.querySelector('[data-survey-text]').value.trim();
    if (!pick && !text) { toast('Pick an answer or write a line first.'); return; }
    store.set('sm-survey', { done: true, at: Date.now() });
    render();
    window.SM.post({ action: 'survey', saved: pick ? pick.dataset.surveyPick : '', wrong: text.slice(0, 500) }).then(function (r) {
      toast(r && r.ok ? 'Thank you. That helps a lot.' : 'Thanks. It could not be sent, but you will not be asked again.');
    }, function () { toast('Thanks. It could not be sent, but you will not be asked again.'); });
  }
  function askPlaceholder() {
    var m = needItems().filter(function (i) { return i.m && i.at; })[0];
    return m ? 'Ask about your mail, like "When does ' + shortTitle(m.m.subject).split(/\s+/).slice(0, 4).join(' ') + ' close?"' : 'Ask about your mail, like "Which deadlines are coming up?"';
  }

  // The Ask box example is long: where it would be cut mid-word (phones, tablets), show the short hint (D2).
  function fitAsk() {
    var inp = document.getElementById('ask-in');
    if (!inp) return;
    var full = inp.getAttribute('data-ph') || inp.placeholder;
    inp.setAttribute('data-ph', full);
    var s = getComputedStyle(inp), c = fitAsk.c || (fitAsk.c = document.createElement('canvas').getContext('2d'));
    c.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
    var room = inp.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    inp.placeholder = c.measureText(full).width <= room ? full : 'Ask about your mail';
  }
  window.addEventListener('resize', fitAsk);

  // All mail and the six categories.
  var QUIET_RE = /newsletter|digest|weekly|notice|announcement|circular|update/i;
  function isQuiet(m) {
    if (!m.read && m.section === 'personal') return false;
    if (m.deadline && new Date(m.deadline).getTime() > Date.now()) return false;
    if (needsAction(m)) return false;
    return m.section === 'other' || m.section === 'junk' || m.section === 'scam' || m.read || QUIET_RE.test(m.subject + ' ' + m.reason);
  }
  // The emails a list shows, with its course, filter and search, newest first.
  function listFor(route) {
    var cat = route.name === 'cat' ? route.id : '';
    var list = visibleMail().filter(function (m) { return !cat || catOf(m) === cat; });
    if (route.course) list = list.filter(function (m) { return courseFor(m) === route.course; });
    var filter = route.filter || listState.filter;
    if (filter === 'pinned') list = list.filter(function (m) { return m.pinned; });
    if (filter === 'starred') list = list.filter(function (m) { return m.starred || m.pinned; });
    if (filter === 'unread') list = list.filter(function (m) { return !m.read; });
    var q = listState.q.trim().toLowerCase();
    if (q) {
      // "cse 101" also finds CSE101 and CSE-101, and the names of attached files count.
      var code = /^([a-z]{2,4})[\s-]?(\d{3,4}[a-z]?)$/.exec(q), codeRe = code && new RegExp('\\b' + code[1] + '[\\s-]?' + code[2]);
      list = list.filter(function (m) {
        var t = (m.subject + ' ' + m.snippet + ' ' + m.fromName + ' ' + m.from + ' ' + SMSearch.fileNames(m)).toLowerCase();
        return t.indexOf(q) !== -1 || !!(codeRe && codeRe.test(t));
      });
    }
    return list.sort(byNewest);
  }
  function viewList(route) {
    var cat = route.name === 'cat' ? route.id : '', filter = route.filter || listState.filter, q = listState.q.trim();
    var list = listFor(route);
    var title = route.course ? route.course : cat ? CATS[cat].name : route.filter === 'pinned' ? 'Pinned' : filter === 'starred' ? 'Starred' : 'All mail';
    var hiddenOtps = cat === 'otp' ? mail.filter(function (m) { return m.section === 'otp' && !visibleOtp(m); }).length : 0;
    var note = route.course ? 'Mail matched to this course. Wrong match? Open an email and use Move to… or edit courses on Today.' : cat ? SECTION_NOTES[cat] : route.filter === 'pinned' ? 'Emails you pinned, kept together until you unpin them. Pins are saved in this browser only.' : '';
    if (hiddenOtps) note += ' ' + hiddenOtps + ' older code' + (hiddenOtps === 1 ? ' is' : 's are') + ' hidden.';
    var main = list, quiet = [];
    if (!cat && !q && !filter) { main = list.filter(function (m) { return !isQuiet(m); }); quiet = list.filter(isQuiet); }
    var shown = main.slice(0, listState.limit);
    var tools = '<div class="list-tools"><label class="list-search">' + icon('search') + '<span class="sr-only">Search</span><input type="search" data-list-search value="' + esc(listState.q) + '" placeholder="Search ' + esc(title.toLowerCase()) + '" autocomplete="off"></label>' +
      (route.filter === 'pinned' ? '' : '<div class="row" role="group" aria-label="Filter">' + [['', 'All'], ['unread', 'Unread'], ['starred', 'Starred']].map(function (f) {
        return '<button class="chip-f" type="button" data-list-filter="' + f[0] + '" aria-pressed="' + ((filter || '') === f[0]) + '">' + f[1] + '</button>';
      }).join('') + '</div>') + '</div>';
    var body = shown.length ? '<ul class="mlist stagger">' + shown.map(function (m) { return mailRow(m, { noPill: !!cat }); }).join('') + '</ul>'
      : q ? emptyState('No emails match "' + esc(listState.q) + '".', '<button class="btn" type="button" data-empty-clear>Clear search</button>')
      : route.filter === 'pinned' ? emptyState('Nothing pinned yet. Open an email, tap the ⋯ menu and choose Pin, or pin it from its card in the Galaxy.', '<a class="btn" href="#/3d">Open the Galaxy</a>')
      : filter ? emptyState(filter === 'unread' ? 'No unread mail here. You are all caught up.' : 'No starred mail here yet.', '<button class="btn" type="button" data-list-filter="">Show all</button>')
      : emptyState(api && serverState.loading ? 'Still loading your mail…' : 'Nothing here yet.', api ? '<button class="btn" type="button" data-setting="check">Check mail now</button>' : '<a class="btn" href="#/today">Back to Today</a>');
    if (main.length > shown.length) body += '<div class="load-more"><button class="btn" type="button" data-load-more>Load more (' + (main.length - shown.length) + ')</button></div>';
    if (quiet.length) {
      body += '<button class="quiet-head" type="button" data-quiet aria-expanded="' + listState.quietOpen + '" aria-controls="quiet-list">Quiet inbox <span class="n">· ' + quiet.length + ' non-urgent mail' + (quiet.length > 1 ? 's' : '') + '</span>' + icon('chevR') + '</button>' +
        '<p class="quiet-note">Already read, newsletters, notices and announcements. Nothing here needs you.</p>' +
        (listState.quietOpen ? '<ul class="mlist" id="quiet-list">' + quiet.slice(0, listState.limit).map(function (m) { return mailRow(m, { noPill: !!cat }); }).join('') + '</ul>' : '');
    }
    return { title: title, html: '<div class="page page-in">' + (route.course ? '<a class="back-link" href="#/c/courses">' + icon('left') + 'Courses</a>' : '<a class="back-link" href="#/">' + icon('left') + 'Back to Today</a>') +
      '<header class="pg-head"><div><h1 class="pg-title">' + esc(title) + '</h1>' + (note ? '<p class="hint" style="margin:8px 0 0;max-width:640px">' + note + '</p>' : '') + '</div></header>' +
      (cat === 'otp' ? otpHero() : '') + tools + body + '</div>' };
  }

  // ---------- Ask Smart Mail: one search for the typed words and the chips (the rules are in search.js) ----------
  // It searches the mail on this device. With Smart search on (Settings → Privacy) only the typed words go to the
  // AI, which says what they mean. If the AI is off, slow, busy or unsure, the same words are read here instead.
  var askPlans = {}; // typed words (normalised) → { wait: true } while the AI is asked, then { ai: plan or null }
  var askAiOff = 0; // until when not to ask: the AI is not set up, switched off or used up, so asking only makes you wait
  var ASK_WAIT = 8000, ASK_SHOW = 30;
  // For developers only: localStorage 'sm-debug' = '1' logs what each search was read as. Off unless set by hand.
  function askDebug(info) { try { if (localStorage.getItem('sm-debug') === '1') console.debug('[Ask search]', info); } catch (e) { /* no storage */ } }
  function askAiReady() { return !!api && Date.now() > askAiOff && !serverState.aiOff && SMAI.searchOn(); }
  function askPlanFor(q) {
    var key = SMSearch.norm(q);
    if (!key || !askAiReady()) return { ai: null };
    if (!askPlans[key]) askStart(q, key);
    return askPlans[key];
  }
  // Asks the server once per search words: repeated renders, the same search twice or a fast double tap send nothing
  // more, and an answer that comes after you moved on, or after the wait, changes nothing on screen.
  function askStart(q, key) {
    var slot = askPlans[key] = { wait: true, ai: null }, settled = false;
    var timer = setTimeout(function () { finish(null, 'slow'); }, ASK_WAIT);
    function finish(ai, why) {
      if (settled) return;
      settled = true; clearTimeout(timer);
      slot.wait = false; slot.ai = ai;
      askDebug({ text: q, read: ai ? 'by the AI' : 'here (' + why + ')', plan: ai });
      var r = parseRoute();
      if (r.name === 'ask' && SMSearch.norm(r.q) === key) render();
    }
    var sent;
    try { sent = window.SM.post({ action: 'searchPlan', text: q.slice(0, 200) }); } catch (e) { sent = Promise.reject(e); }
    sent.then(function (res) {
      if (res && /^(?:not_configured|ai_off|limit|used_up)$/.test(res.error)) askAiOff = Date.now() + 30 * 60e3;
      var ai = res && res.ok ? SMSearch.fromAi(res.plan, q) : null;
      finish(ai, res && res.ok ? 'no usable plan' : (res && res.error) || 'no answer');
    }, function (err) { finish(null, err && err.expired ? 'signed out' : 'not reachable'); });
  }
  function askLabels(f) { return ASK_CHIPS.filter(function (c) { return f.indexOf(c[0]) >= 0; }).map(function (c) { return c[1]; }); }
  // The results for a route, or null while the AI is still being asked.
  function askResults(q, f) {
    var slot = q ? askPlanFor(q) : { ai: null };
    if (slot.wait) return null;
    var res = SMSearch.choose(slot.ai, q, f, visibleMail(), { card: parseCard, needsReply: function (m) { return m.section === 'personal' && needsAction(m); }, replaced: replaced });
    res.list = newerFirst(res.list);
    return res;
  }
  // An email whose date a newer email changed goes just after that newer email, when both were found.
  function newerFirst(list) {
    var newer = mergeInfo().hidden, here = {}, after = {}, out = [];
    list.forEach(function (x) { here[x.m.id] = 1; });
    function moves(x) { return newer[x.m.id] && here[newer[x.m.id]]; }
    list.forEach(function (x) { if (moves(x)) (after[newer[x.m.id]] = after[newer[x.m.id]] || []).push(x); });
    list.forEach(function (x) { if (!moves(x)) out.push.apply(out, [x].concat(after[x.m.id] || [])); });
    return out;
  }
  function askWhen(x) {
    if (mergeInfo().cancelled[x.m.id]) return 'Cancelled in a newer email';
    if (x.m.deadline && replaced(x.m)) return 'Old date, changed in a newer email';
    var t = x.at != null ? x.at : x.m.deadline && new Date(x.m.deadline).getTime() > Date.now() ? new Date(x.m.deadline).getTime() : null;
    if (t == null) return ago(x.m.date);
    return (kindOf(x.m) === 'deadline' ? 'Due ' : 'On ') + cleanDay(t);
  }
  function viewAsk(route) {
    var q = route.q, f = route.f, labels = askLabels(f);
    askFilters = f.slice(); // the chips below show the filters of this page
    var head = '<div class="page page-in"><a class="back-link" href="#/">' + icon('left') + 'Back to Today</a>' +
      '<p class="pg-kicker">Ask Smart Mail</p><h1 class="ask-q">' + esc(q || labels.join(' · ') || 'Your mail') + '</h1>' +
      (q && labels.length ? '<p class="hint ask-filters">Filters: ' + esc(labels.join(' · ')) + '</p>' : '') + askForm(q);
    var res;
    try { res = askResults(q, f); } catch (e) {
      askDebug({ text: q, failed: String(e && e.message || e) });
      return head + '<section class="card found" aria-labelledby="h-found"><h2 id="h-found">What I found</h2>' +
        '<p class="lead" role="alert">Something went wrong with this search.</p><button class="btn" type="button" data-ask-retry>Try again</button></section></div>';
    }
    if (!res) {
      return head + '<section class="card found" aria-labelledby="h-found" aria-busy="true"><h2 id="h-found">What I found</h2>' +
        '<p class="lead" role="status">Looking through your mail…</p><p class="src-label">Source mail</p>' +
        '<ul class="mlist ask-wait" aria-hidden="true"><li class="sk"></li><li class="sk"></li><li class="sk"></li><li class="sk"></li></ul></section></div>';
    }
    var list = res.list, shown = list.slice(0, ASK_SHOW);
    if (!q) askDebug({ chips: f, plan: res.plan, found: list.length });
    else if (!askPlans[SMSearch.norm(q)]) askDebug({ text: q, read: 'here (Smart search off or not available)', plan: res.plan, found: list.length });
    var sendable = shown.filter(function (x) { return x.m.section !== 'otp' && x.m.section !== 'junk' && x.m.section !== 'scam'; }).length;
    return head + '<section class="card found" aria-labelledby="h-found"><h2 id="h-found">What I found</h2>' +
      '<p class="lead">' + esc(SMSearch.summary({ text: q, chips: labels, count: list.length, shown: shown.length, sort: res.sort, empty: !SMSearch.usable(res.plan) })) + '</p>' +
      (!list.length ? '<p class="hint ask-empty">' + (q ? 'Try fewer or other words, or check the spelling' : 'Try fewer filters') + (q && labels.length ? ', or remove a filter' : '') +
        '. Ask looks through the newest emails kept on this device.</p><a class="btn" href="#/all">Open All mail</a>' : '') +
      (q && list.length && api && serverState.aiOff && SMAI.summaryOn() ? '<p class="hint">AI summaries are switched off for now. The list below does not need the AI.</p>' : q && list.length && api && SMAI.summaryOn() ? '<div class="ai-sum" id="ai-sum"><button class="btn" type="button" data-ask-ai>' + icon('sparkle') + 'Write an AI summary</button>' +
        '<span class="hint">Sends the first part of up to ' + Math.min(6, sendable) + ' of these emails to the AI. Codes are hidden.</span></div>' : '') +
      (shown.length ? '<p class="src-label">Source mail</p><ul class="mlist">' + shown.map(function (x) {
        var m = x.m;
        return '<li><a class="simple-row src-row" href="#/mail/' + esc(m.id) + '"><span class="src-main"><b>' + esc(shortTitle(m.subject)) + '</b>' +
          '<small>' + esc(m.fromName || m.from || '') + ' · ' + esc(askWhen(x)) + '</small></span>' + catPill(m) + icon('arrowUR') + '</a></li>';
      }).join('') + '</ul>' : '') +
      '</section></div>';
  }

  // ---------- Smart cards ----------
  var NM = 'Not mentioned';
  function parseCard(m) {
    if (!m.card) return null;
    try { var c = JSON.parse(m.card); return c.failed ? null : c; } catch (e) { return null; }
  }

  function otpHero() {
    if (!otpData || new Date(otpData.expiresAt) <= Date.now()) return '';
    return '<section class="otp-hero" aria-label="Latest code">' +
      '<div class="otp-from">' + icon('key') + ' Latest code from <strong>' + esc(otpData.fromName) + '</strong></div>' +
      '<div class="otp-code" id="otp-code">' + esc(otpData.code) + '</div>' +
      '<div class="otp-row"><button class="btn primary" type="button" data-copy-otp>' + icon('copy') + 'Copy</button>' +
      '<span class="otp-left" data-otp-expires="' + esc(otpData.expiresAt) + '"></span></div></section>';
  }

  // ---------- Reading view ----------
  function originList(m) {
    var r = mailFrom ? parseRoute(mailFrom.hash) : { name: 'all' }, all = visibleMail();
    var list = mailFrom && mailFrom.ids ? mailFrom.ids.map(function (id) { return all.find(function (x) { return x.id === id; }); }).filter(Boolean)
      : all.filter(function (x) { return r.name !== 'cat' || catOf(x) === r.id; }).sort(byNewest);
    if (list.indexOf(m) < 0) list = visibleMail().filter(function (x) { return catOf(x) === catOf(m); }).sort(byNewest);
    return list;
  }
  function subjectHtml(s) {
    var p = SMText.splitSubject(s || '(no subject)');
    return (p.pre ? '<span class="pre">' + esc(p.pre) + '</span> ' : '') + esc(p.rest);
  }
  function viewMail(id) {
    var m = mail.find(function (x) { return x.id === id; }), back = backTo();
    if (!m) return '<div class="page"><a class="back-link" href="' + esc(back.href) + '">' + icon('left') + esc(back.label) + '</a><div class="card empty-note">That email was not found. It may have been moved or deleted in Gmail.</div></div>';
    if (!m.read) { m.read = true; saveFlags(m); syncFlag(m, 'read'); }
    var list = originList(m), idx = list.indexOf(m), n = list.length;
    var prev = list[idx - 1], next = list[idx + 1];
    var near = list.slice(Math.max(0, Math.min(idx - 3, n - 8)), Math.max(0, Math.min(idx - 3, n - 8)) + 8);
    var dated = m.deadline ? '<span class="type-chip" style="--mk:' + typeMark(kindOf(m)) + '"><span class="mk"></span>' + icon(TYPE_ICON[kindOf(m)]) + TYPE_LABEL[kindOf(m)] + ' <span class="when">/ ' + esc(dateMeaning(m)) + '</span></span>' : '';
    return '<article class="page page-in reader-page" data-id="' + esc(m.id) + '">' +
      '<div class="rd-top"><a class="back-link" href="' + esc(back.href) + '">' + icon('left') + esc(back.label) + '</a><span class="spacer"></span>' +
        (n > 1 ? '<span class="rd-pos">' + (idx + 1) + ' of ' + n + '</span>' +
        (prev ? '<a class="icon-btn" href="#/mail/' + esc(prev.id) + '" aria-label="Previous email" title="Previous (k)">' + icon('chevL') + '</a>' : '<span class="icon-btn" aria-hidden="true" style="opacity:.4">' + icon('chevL') + '</span>') +
        (next ? '<a class="icon-btn" href="#/mail/' + esc(next.id) + '" aria-label="Next email" title="Next (j)">' + icon('chevR') + '</a>' : '<span class="icon-btn" aria-hidden="true" style="opacity:.4">' + icon('chevR') + '</span>') : '') +
      '</div><div class="rd-grid"><div class="rd-main">' +
        '<div class="rd-meta">' + catPill(m) + dated + '<div class="rd-tools">' +
          '<button class="icon-btn bare" type="button" data-act="star" aria-label="Star" title="Star" aria-pressed="' + !!m.starred + '">' + icon('star') + '</button>' +
          '<button class="icon-btn bare" type="button" data-act="pin" aria-label="Pin" title="Pin" aria-pressed="' + !!m.pinned + '">' + icon('pin') + '</button>' +
          '<button class="icon-btn bare" type="button" data-remind="' + esc(m.id) + '" aria-label="Remind me" title="Remind me">' + icon('bell') + '</button>' +
          '<button class="icon-btn bare" type="button" data-row-move="' + esc(m.id) + '" aria-label="Move to…" title="Move to…">' + icon('archive') + '</button>' +
          '<button class="icon-btn bare" type="button" data-mail-more aria-label="More actions" title="More" aria-haspopup="menu">' + icon('more') + '</button>' +
        '</div></div>' +
        '<h1 class="rd-subject" id="rd-subject">' + subjectHtml(m.subject) + '</h1>' + scamBox(m) + dateBox(m) +
        '<section class="card rd-card">' +
          '<div class="sender" id="rd-sender">' + senderHtml({ name: m.fromName, email: m.from }, m.date, null) + '</div>' +
          '<div class="rd-body" id="reader"><div class="sk sk-line" style="width:92%"></div><div class="sk sk-line" style="width:84%"></div><div class="sk sk-line" style="width:60%"></div></div>' +
        '</section>' +
        '<div class="rd-actions">' +
          '<button class="btn" type="button" data-reply>' + icon('reply') + 'Reply' + draftTag('reply', m.id) + '</button>' +
          (m.section !== 'otp' ? '<button class="btn ink" type="button" data-reply-ai>' + icon('sparkle') + 'Reply with AI</button>' : '') +
          '<button class="btn" type="button" data-replyall>' + icon('replyAll') + 'Reply all' + draftTag('replyall', m.id) + '</button>' +
          '<button class="btn" type="button" data-forward>' + icon('forward') + 'Forward' + draftTag('forward', m.id) + '</button>' +
        '</div>' +
        '<details class="rd-why"><summary>Why it is in ' + esc(CATS[catOf(m)].name) + '</summary><p>' + esc(m.reason || '') + '</p><button class="btn" type="button" data-row-move="' + esc(m.id) + '">' + icon('move') + 'Move to…</button></details>' +
      '</div>' +
      '<aside class="inbox-side" aria-labelledby="h-inbox"><h2 id="h-inbox">In this inbox <small>' + n + ' message' + (n === 1 ? '' : 's') + '</small></h2><div class="card"><ul class="inbox-list">' +
        near.map(function (x) {
          return '<li><a href="#/mail/' + esc(x.id) + '"' + (x === m ? ' aria-current="true"' : '') + '><small><span>' + esc(x.fromName || x.from) + '</span>' + (x.hasAttachment ? icon('clip') : '') + '</small><strong>' + esc(shortTitle(x.subject)) + '</strong></a></li>';
        }).join('') + '</ul></div></aside></div></article>';
  }
  // The warning above a possible scam, or above mail that only looks odd.
  function scamBox(m) {
    var scam = m.section === 'scam';
    if (!scam && !isCareful(m)) return '';
    var why = scam ? (/^You /.test(String(m.reason)) ? 'You marked it as one.' : m.reason) : 'It' + String(m.reason).replace(/^Be careful: it/, '').replace(/ Opportunity words:.*$/, '');
    return '<div class="scam-box' + (scam ? '' : ' mild') + '" role="note">' + icon('alert') + '<div><strong>' + (scam ? 'This may be a scam' : 'Be careful with this one') + '</strong><p>' + esc(why) +
      ' Do not send money, Aadhaar, PAN, bank details or codes.</p></div>' + (scam ? '<button class="btn" type="button" data-row-move="' + esc(m.id) + '">Not a scam</button>' : '') + '</div>';
  }
  // A short date for beside the sender on a phone (review 8): the time today, the day this year, else the day and year.
  function shortWhen(date) {
    var d = new Date(date), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
    return d.toLocaleDateString(undefined, d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function senderHtml(who, date, r, unsub, forwardedBy) {
    var name = who.name || who.email || 'Unknown sender';
    var h = (r && r.headers) || {};
    var me = myAddr(), toList = SMText ? String(h.to || '') : '';
    var toMe = me && toList.toLowerCase().indexOf(me) >= 0;
    var toText = forwardedBy ? 'forwarded by ' + forwardedBy : h.to ? 'to ' + (toMe ? 'me' + (addrOnly(h.to).length > 1 ? ' and ' + (addrOnly(h.to).length - 1) + ' more' : '') : addrOnly(h.to)[0] || h.to) + (h.cc ? ', cc ' + addrOnly(h.cc).length : '') : 'to me';
    return '<span class="mono has-av" aria-hidden="true" style="--av:' + SMLook.avatarColor(who.email || who.name) + '">' + esc(monogram({ fromName: who.name, from: who.email })) + '</span>' +
      '<div class="sender-main"><div class="sender-name">' + esc(name) + '</div>' + (who.email && who.name ? '<div class="sender-addr">' + esc(who.email) + '</div>' : '') +
        '<button class="to-btn" type="button" data-hdr-pop aria-haspopup="dialog"><span>' + esc(toText) + '</span>' + icon('chevD') + '</button></div>' +
      '<div class="sender-side"><time datetime="' + esc(date || '') + '" title="' + esc(date ? new Date(date).toLocaleString() : '') + '">' + (date && !isNaN(new Date(date)) ?
        '<span class="t-full">' + esc(new Date(date).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })) + '</span><span class="t-short">' + esc(shortWhen(date)) + '</span>' : esc(date || '')) + '</time>' +
        '<div class="row">' + (unsub ? unsubBtn(unsub, { from: who.email }) : '') +
        '<button class="icon-btn bare" type="button" data-reply aria-label="Reply" title="Reply">' + icon('reply') + '</button></div></div>';
  }

  var readerCache = {};
  var imagesOk = store.get('sm-img-ok', {});
  var readerState = {}; // per email: { original: bool, images: bool, unsub, fwd }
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
      headers: Object.assign({ from: (m.fromName || '') + ' <' + m.from + '>', to: 'you@example.com', subject: m.subject, date: m.date }, m.headers || {}) });
    return p.then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || 'Could not open this email');
      readerCache[m.id] = r;
      return r;
    });
  }
  function textBody(t) { return SMText.render(t).html; }

  // DOMPurify settings: no scripts, forms, frames or event handlers. Links open in a new tab.
  var PURIFY = { FORBID_TAGS: ['form', 'input', 'button', 'textarea', 'select', 'option', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'meta', 'link', 'script', 'noscript', 'svg', 'math'],
    FORBID_ATTR: ['srcset', 'ping', 'formaction', 'action', 'background'], ALLOW_DATA_ATTR: false, WHOLE_DOCUMENT: true };
  if (window.DOMPurify && DOMPurify.addHook) {
    DOMPurify.addHook('afterSanitizeAttributes', function (node) {
      if (node.tagName === 'A') {
        var href = node.getAttribute('href') || '';
        if (href && !SMText.safeUrl(href) && !/^#/.test(href)) node.removeAttribute('href');
        node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer');
      }
    });
  }
  function cleanHtml(html, atts) {
    var byCid = {};
    (atts || []).forEach(function (a) { if (a.cid && a.data) byCid[a.cid] = 'data:' + (/^image\/(png|jpe?g|gif|webp)$/i.test(a.type) ? a.type : 'image/png') + ';base64,' + a.data.replace(/\s/g, ''); });
    var src = String(html || '').replace(/(["'(])cid:([^"')\s]+)/gi, function (x, q, id) { return byCid[id] ? q + byCid[id] : q + 'about:blank'; });
    if (window.DOMPurify) return DOMPurify.sanitize(src, PURIFY);
    // Fallback if the library failed to load: strip everything risky with patterns (the frame has no scripts anyway).
    return src.replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }
  function htmlToText(html) {
    var d = new DOMParser().parseFromString(cleanHtml(html), 'text/html');
    d.querySelectorAll('style,head,title').forEach(function (x) { x.remove(); });
    d.querySelectorAll('br').forEach(function (x) { x.replaceWith('\n'); });
    d.querySelectorAll('p,div,tr,li,h1,h2,h3,h4,h5,h6,blockquote,table').forEach(function (x) { x.append('\n'); });
    d.querySelectorAll('li').forEach(function (x) { x.prepend('- '); });
    d.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); if (/^https?:/i.test(h) && a.textContent.indexOf(h) < 0 && !/^https?:/i.test(a.textContent.trim())) a.append(' ' + h); });
    return (d.body ? d.body.textContent : '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function htmlLinks(html) {
    var d = new DOMParser().parseFromString(cleanHtml(html), 'text/html');
    return Array.prototype.map.call(d.querySelectorAll('a[href]'), function (a) { return { href: a.getAttribute('href'), text: a.textContent }; });
  }
  // A "designed" email (newsletter layout, coloured blocks, many pictures) keeps its own look on a light card.
  function isDesigned(html) {
    var h = String(html || '');
    var colours = (h.match(/bgcolor\s*=|background(-color)?\s*:\s*(#(?!fff\b|ffffff\b|fefefe)|rgb)/gi) || []).length;
    var imgs = (h.match(/<img\b/gi) || []).length, tables = (h.match(/<table\b/gi) || []).length;
    return colours >= 3 || imgs >= 3 || tables >= 4;
  }
  function themeColours() {
    var cs = getComputedStyle(document.documentElement);
    function v(n) { return cs.getPropertyValue(n).trim(); }
    return { text: v('--text'), text2: v('--text-2'), link: v('--accent-ink'), border: v('--border') };
  }
  function htmlDoc(html, atts, allowImages, mode) {
    var clean = cleanHtml(html, atts).replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '');
    var styleBlocks = (String(cleanHtml(html, atts)).match(/<style[\s\S]*?<\/style>/gi) || []).join('');
    var csp = "default-src 'none'; form-action 'none'; style-src 'unsafe-inline'" + (allowImages ? ' https:' : '') + "; font-src 'self' data:" + (allowImages ? ' https:' : '') +
      '; img-src data:' + (allowImages ? ' https: http:' : '') + ';';
    var t = themeColours(), font = location.origin + '/fonts/inter.woff2';
    var base = '@font-face{font-family:Inter;src:url(' + font + ') format("woff2");font-weight:100 900;font-display:swap}' +
      'html,body{margin:0}body{padding:2px 0 6px;font:15px/1.65 Inter,"Segoe UI",system-ui,sans-serif;overflow-wrap:anywhere}' +
      'img{max-width:100%!important;height:auto!important}table{max-width:100%!important}pre{white-space:pre-wrap}' +
      'blockquote{margin:0 0 0 6px;padding-left:12px;border-left:2px solid ' + t.border + '}';
    var theme = mode === 'themed'
      ? 'html,body{background:transparent!important;color:' + t.text + '}*{background-color:transparent!important;background-image:none!important;color:inherit!important;font-family:Inter,"Segoe UI",system-ui,sans-serif!important;border-color:' + t.border + '!important}a,a *{color:' + t.link + '!important}font{font-size:inherit!important}'
      : 'html,body{background:#fff;color:#1A1918}body{padding:16px 18px}a{color:#B5401E}';
    return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '">' +
      '<base target="_blank"><meta name="viewport" content="width=device-width">' + (mode === 'themed' ? '' : styleBlocks) +
      '<style>' + base + theme + '</style></head><body>' + clean + '</body></html>';
  }
  function fitFrame(f) {
    try {
      var d = f.contentDocument;
      if (!d || !d.documentElement) return;
      var h = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0);
      f.style.height = Math.min(Math.max(h + 4, 60), 20000) + 'px';
    } catch (e) { f.style.height = '70vh'; }
  }
  function mountFrame(box, html) {
    var f = box.querySelector('iframe');
    if (!f) return;
    f.addEventListener('load', function () {
      fitFrame(f);
      try {
        var d = f.contentDocument;
        if (window.ResizeObserver && d.body) new ResizeObserver(function () { fitFrame(f); }).observe(d.body);
        Array.prototype.forEach.call(d.images, function (img) { img.addEventListener('load', function () { fitFrame(f); }); });
      } catch (e) { /* fine */ }
    });
    f.srcdoc = html;
  }
  function attCards(m, files) {
    return files.map(function (a, i) {
      var ext = (/\.([a-z0-9]{2,5})$/i.exec(a.name) || [, ''])[1].toLowerCase();
      var kind = /pdf/.test(a.type) || ext === 'pdf' ? 'PDF' : /^image\//.test(a.type) ? 'Image' : ext === 'docx' ? 'Word document' : ext === 'xlsx' ? 'Excel sheet' : ext === 'pptx' ? 'PowerPoint' : /^text\//.test(a.type) || /^(txt|csv|md|log)$/.test(ext) ? 'Text' : (ext ? ext.toUpperCase() + ' file' : 'File');
      var canPreview = /^(PDF|Image|Word document|Text)$/.test(kind) && (!/^image\//.test(a.type) || /^image\/(png|jpe?g|gif|webp|bmp|avif)$/i.test(a.type));
      return '<div class="att-card"><span class="att-ic">' + icon(kind === 'Image' ? 'image' : 'file') + '</span>' +
        '<div class="att-info"><strong title="' + esc(a.name) + '">' + esc(a.name) + '</strong><span>' + esc(kind) + ' · ' + fileSize(a.size) + '</span></div>' +
        '<div class="row">' + (canPreview ? '<button class="btn" type="button" data-att-preview="' + i + '">' + icon('eye') + 'Preview</button>' : '') +
        '<button class="btn" type="button" data-att="' + i + '">' + icon('download') + 'Download</button>' +
        (kind === 'PDF' && window.SMPdf ? '<button class="btn" type="button" data-att-dates="' + i + '" title="Reads the PDF on this device">' + icon('calendar') + 'Find dates</button>' : '') +
        '</div></div>' +
        '<div class="preview-host" data-pv="' + i + '"></div>';
    }).join('');
  }
  // The sender's own List-Unsubscribe header is the most reliable source. It wins over a link found in the text.
  function headerUnsub(found, r) {
    var h = r && r.headers || {};
    var hu = SMText.parseListUnsubscribe(h.listUnsubscribe, h.listUnsubscribePost);
    var name = (found && found.list) || SMText.listIdName(h.listId);
    if (!hu) return found ? Object.assign({}, found, { list: name }) : null;
    return { url: hu.oneClick ? hu.https : (hu.https || hu.http || hu.mailto), list: name, header: hu, oneClick: hu.oneClick };
  }
  function loadReader(m) {
    var box = document.getElementById('reader');
    if (!box) return;
    fetchMessage(m).then(function (r) {
      box = document.getElementById('reader');
      if (!box || parseRoute().id !== m.id) return;
      var st = readerState[m.id] = readerState[m.id] || { original: false, images: false };
      var files = (r.attachments || []).filter(function (a) { return !(a.cid && /^image\//.test(a.type) && r.html && r.html.indexOf('cid:' + a.cid) >= 0); });
      var trusted = imagesOk[m.from] || st.images;
      var designed = r.html && isDesigned(r.html);
      var source = r.text && r.text.trim() ? r.text : r.html ? htmlToText(r.html) : (m.snippet || '');
      var fwd = SMText.parseForwarded(source);
      var useText = !r.html || (!designed && !st.original);
      var html = '', unsub = null, who = { name: m.fromName, email: m.from }, date = m.date, fwdBy = '';
      if (useText) {
        if (fwd && !fwd.before) {
          var inner = SMText.splitAddress(fwd.headers.from);
          who = { name: inner.name, email: inner.email }; date = fwd.headers.date || m.date; fwdBy = m.fromName || m.from;
          var rr = SMText.render(fwd.inner);
          html = rr.html; unsub = rr.unsub;
          var subj = document.getElementById('rd-subject');
          if (subj && fwd.headers.subject) subj.innerHTML = subjectHtml(fwd.headers.subject) + '<span class="rd-fwd-tag">Forwarded</span>';
        } else if (fwd) {
          var outer = SMText.render(fwd.before), in2 = SMText.render(fwd.inner), fh = fwd.headers;
          html = outer.html + '<details class="fwd-card" open><summary>' + icon('chevR') + 'Forwarded message</summary><div class="fwd-hdr">' +
            ['from', 'date', 'subject', 'to'].filter(function (k) { return fh[k]; }).map(function (k) { return '<div><strong>' + k.charAt(0).toUpperCase() + k.slice(1) + ':</strong> ' + esc(fh[k]) + '</div>'; }).join('') +
            '</div><div class="fwd-body rd-body">' + in2.html + '</div></details>';
          unsub = in2.unsub || outer.unsub;
        } else {
          var r3 = SMText.render(source);
          html = r3.html || '<p class="muted">(No text in this email)</p>'; unsub = r3.unsub;
        }
        if (r.html && !unsub) unsub = SMText.findUnsubscribe(source, htmlLinks(r.html));
        unsub = headerUnsub(unsub, r);
        if (unsub) html += '<div class="list-row"><span>Mailing list' + (unsub.list ? ': <strong>' + esc(unsub.list) + '</strong>' : '') + '</span>' + unsubBtn(unsub, m) + '</div>';
        if (r.html) html = '<div class="html-tools"><button class="btn ghost" type="button" data-view-original>View original</button></div>' + html;
      } else {
        unsub = headerUnsub(SMText.findUnsubscribe(source, htmlLinks(r.html)), r);
        var remote = /<img[^>]+src\s*=\s*["']?https?:/i.test(r.html) || /url\(\s*["']?https?:/i.test(r.html);
        if (remote && !trusted) html += '<div class="img-bar">' + icon('image') + '<span>Pictures are hidden so the sender cannot see you opened this.</span>' +
          '<button class="btn" type="button" data-images="once">Show images</button><button class="btn ghost" type="button" data-images="always">Always for this sender</button></div>';
        html += '<div class="html-tools">' + (!designed || st.original ? '<button class="btn ghost" type="button" data-view-original>' + (st.original ? 'Readable view' : 'View original') + '</button>' : '') + '</div>' +
          '<div class="' + (designed || st.original ? 'mail-html light-card' : 'mail-html') + '"><iframe class="mail-frame" title="Email content" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" style="width:100%;border:0;display:block;background:transparent"></iframe></div>';
      }
      st.unsub = unsub;
      if (files.length) html += attCards(m, files);
      box.innerHTML = html;
      box._files = files; box._msg = r;
      var sender = document.getElementById('rd-sender');
      if (sender) sender.innerHTML = senderHtml(who, date, r, unsub, fwdBy);
      if (!useText) mountFrame(box, htmlDoc(r.html, r.attachments, !!trusted, designed || st.original ? 'light' : 'themed'));
    }).catch(function (err) {
      box = document.getElementById('reader');
      if (!box) return;
      box.innerHTML = textBody(m.snippet || '') + '<p class="hint">Couldn\'t load the full email (' + esc(err.message) + '). ' +
        '<button class="btn" type="button" data-reader-retry>Try again</button> or <a href="' + esc(gmailLink(m)) + '" target="_blank" rel="noopener noreferrer">open it in Gmail</a>.</p>';
    });
  }
  function headerPopover(btn, m) {
    var r = readerCache[m.id] || { headers: {} }, h = r.headers || {};
    var rows = [['From', h.from || (m.fromName + ' <' + m.from + '>')], ['To', h.to], ['Cc', h.cc], ['Reply-To', h.replyTo], ['Date', h.date || new Date(m.date).toString()], ['Subject', h.subject || m.subject]];
    openDialog('<h2>Details <button class="icon-btn bare" type="button" data-dlg-close aria-label="Close">' + icon('x') + '</button></h2><dl class="hdr-dl" style="display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0;font-size:13.5px">' +
      rows.filter(function (x) { return x[1]; }).map(function (x) { return '<dt class="muted">' + x[0] + '</dt><dd style="margin:0;overflow-wrap:anywhere">' + esc(x[1]) + '</dd>'; }).join('') + '</dl>', { anchor: btn, label: 'Email details' });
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

  // ---------- Dialogs, popovers and bottom sheets ----------
  var dlg = null;
  function openDialog(html, opts) {
    opts = opts || {};
    closeDialog(true);
    var back = document.activeElement;
    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    var box = document.createElement('div');
    box.className = 'dialog' + (opts.anchor && innerWidth > 760 ? ' pop' : '');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', opts.label || 'Dialog');
    box.innerHTML = html;
    document.body.appendChild(scrim); document.body.appendChild(box);
    if (opts.anchor && innerWidth > 760) {
      var r = opts.anchor.getBoundingClientRect(), w = box.offsetWidth, hgt = box.offsetHeight;
      box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px';
      box.style.top = (r.bottom + hgt + 12 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - hgt - 8)) + 'px';
      scrim.style.background = 'transparent';
    }
    dlg = { scrim: scrim, box: box, back: back, onClose: opts.onClose };
    scrim.addEventListener('click', function () { closeDialog(); });
    var f = box.querySelector('[autofocus]') || box.querySelector('input,select,textarea,button:not([data-dlg-close]),a[href]') || box.querySelector('button');
    if (f) setTimeout(function () { f.focus(); }, 30);
    return box;
  }
  function closeDialog(instant) {
    if (!dlg) return;
    var d = dlg; dlg = null;
    if (d.onClose) d.onClose();
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { d.scrim.remove(); d.box.remove(); }
    else { d.scrim.classList.add('out'); d.box.classList.add('out'); setTimeout(function () { d.scrim.remove(); d.box.remove(); }, 180); }
    if (d.back && d.back.focus && document.contains(d.back)) d.back.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (!dlg) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      var f = dlg.box.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (!dlg.box.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); } // Tab before the dialog took the focus
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('click', function (e) { if (dlg && dlg.box.contains(e.target) && e.target.closest('[data-dlg-close]')) closeDialog(); });
  function closeBtn() { return '<button class="icon-btn bare" type="button" data-dlg-close aria-label="Close">' + icon('x') + '</button>'; }

  // Toast with an Undo button.
  var undoFn = null;
  function toastUndo(msg, undo) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span><button type="button" data-undo>Undo</button>';
    el.classList.add('show');
    undoFn = undo;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); undoFn = null; }, 5000);
  }
  $('#toast').addEventListener('click', function (e) {
    if (!e.target.closest('[data-undo]') || !undoFn) return;
    var f = undoFn; undoFn = null; f();
    $('#toast').classList.remove('show');
  });

  // ---------- Done, skip, remind ----------
  function findItem(id) {
    var m = mail.find(function (x) { return x.id === id; });
    if (m) return { m: m };
    var c = calItems().find(function (x) { return x.id === id; });
    return c ? { c: c } : null;
  }
  // `at`: the date of a calendar item (a repeating item is done or skipped for that date only).
  function markDone(id, card, at) {
    var it = findItem(id);
    if (!it) return;
    var t = it.c ? new Date(at || it.c.start).getTime() : 0;
    if (it.m) { doneMap[id] = Date.now(); store.set('sm-done', doneMap); }
    else { SMRemind.setDoneAt(it.c, t, true, Date.now()); saveCal(); }
    leave(card, function () {
      render();
      toastUndo('Marked done', function () {
        if (it.m) { delete doneMap[id]; store.set('sm-done', doneMap); } else { SMRemind.setDoneAt(it.c, t, false, Date.now()); saveCal(); }
        render();
      });
    }, true);
  }
  function skip(id, card, at) {
    var it = findItem(id), key = it && it.c ? skipKey(it.c, at) : id;
    skipMap[key] = Date.now(); store.set('sm-skip', skipMap);
    leave(card, function () {
      render();
      toastUndo('Skipped. Find it in Skipped.', function () { delete skipMap[key]; store.set('sm-skip', skipMap); render(); });
    });
  }
  // A card goes away; Mark done first shows a check and strikes the title through (Part E). No motion if you asked for less.
  function leave(card, then, done) {
    if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches) { then(); return; }
    if (done) card.classList.add('is-done');
    setTimeout(function () { card.classList.add('leaving'); setTimeout(then, 180); }, done ? 380 : 0);
  }
  function showSkipped() {
    var list = skippedList();
    var box = openDialog('<h2>Skipped ' + closeBtn() + '</h2><p class="dlg-sub">Restore a message to Today.</p><div class="dlg-list">' +
      (list.length ? list.map(function (x) { return '<div class="dlg-item"><span class="grow">' + esc(x.title) + '</span><button class="btn" type="button" data-restore-skip="' + esc(x.id) + '">Restore</button></div>'; }).join('')
        : '<p class="hint">Nothing skipped.</p>') +
      '</div><div class="dlg-foot"><button class="btn ink full" type="button" data-dlg-close>Done</button></div>', { label: 'Skipped' });
    box.addEventListener('click', function (e) {
      var r = e.target.closest('[data-restore-skip]');
      if (!r) return;
      delete skipMap[r.dataset.restoreSkip]; store.set('sm-skip', skipMap);
      r.closest('.dlg-item').remove(); toast('Restored to Today'); render();
    });
  }

  // Remind me: you pick any date and time. Quick fills only fill the fields.
  function remindDialog(id) {
    var it = findItem(id);
    if (!it) return;
    var title = it.m ? shortTitle(it.m.subject) : it.c.title;
    var limit = it.m && it.m.deadline ? new Date(it.m.deadline) : it.c && it.c.type !== 'reminder' ? new Date(it.c.start) : null;
    if (limit && limit.getTime() < Date.now()) limit = null;
    var existing = remindMap[id] ? new Date(remindMap[id].at) : null;
    var pick = existing || new Date(Date.now() + 864e5);
    if (limit && pick > limit) pick = new Date(Math.max(Date.now() + 3600e3, limit.getTime() - 864e5));
    var state = { day: dayStart(pick), h: existing ? pick.getHours() : 10, min: existing ? pick.getMinutes() - pick.getMinutes() % 5 : 0 };
    function draw() {
      var t0 = dayStart(Date.now()), cells = '';
      var last = limit ? dayStart(limit) : t0 + 20 * 864e5;
      for (var i = 0; i < 21; i++) {
        var ds = t0 + i * 864e5, d = new Date(ds);
        cells += '<button type="button" data-rm-day="' + ds + '" aria-pressed="' + (state.day === ds) + '"' + (limit && ds > last ? ' disabled' : '') +
          ' aria-label="' + d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + '">' + (d.getDate() === 1 ? d.getDate() + ' ' + d.toLocaleDateString(undefined, { month: 'short' }) : d.getDate()) + '</button>';
      }
      var at = new Date(state.day); at.setHours(state.h, state.min, 0, 0);
      var bad = at.getTime() <= Date.now() ? 'Pick a time in the future.' : limit && at > limit ? 'That is after the ' + (it.m && kindOf(it.m) === 'event' ? 'event starts' : 'deadline') + ' (' + whenText(limit.toISOString()) + '). Pick an earlier time.' : '';
      var first = new Date(t0), lastD = new Date(t0 + 20 * 864e5);
      return '<h2>Remind me ' + closeBtn() + '</h2><p class="dlg-sub">' + esc(title) + '</p>' +
        '<div class="row" style="justify-content:space-between;margin-bottom:8px"><strong style="font-size:13px">Date</strong><span class="hint">' + new Date(state.day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) + '</span></div>' +
        '<div class="mini-cal"><div class="mh">' + first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) + (lastD.getMonth() !== first.getMonth() ? ' / ' + lastD.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '') + '</div>' + cells + '</div>' +
        '<div class="row" style="margin:16px 0 8px"><strong style="font-size:13px">Time · 24-hour</strong></div>' +
        '<div class="row"><div class="stepper" role="group" aria-label="Hour"><button type="button" data-rm-step="h:-1" aria-label="Earlier hour">−</button><output aria-live="polite">' + String(state.h).padStart(2, '0') + '</output><button type="button" data-rm-step="h:1" aria-label="Later hour">+</button></div>' +
        '<div class="stepper" role="group" aria-label="Minutes"><button type="button" data-rm-step="m:-5" aria-label="5 minutes earlier">−</button><output aria-live="polite">' + String(state.min).padStart(2, '0') + '</output><button type="button" data-rm-step="m:5" aria-label="5 minutes later">+</button></div></div>' +
        (limit ? '<div class="quick-fills"><button class="chip-f" type="button" data-rm-fill="daybefore">1 day before</button><button class="chip-f" type="button" data-rm-fill="morning">Morning of</button><button class="chip-f" type="button" data-rm-fill="hour">1 hour before</button></div>' : '') +
        (bad ? '<p class="err-text" role="alert">' + esc(bad) + '</p>' : '') +
        '<p class="hint">Reminders pop up while Smart Mail is open on this device.</p>' +
        '<div class="dlg-foot">' + (remindMap[id] ? '<button class="btn" type="button" data-rm-clear>Remove reminder</button>' : '') +
        '<button class="btn accent full" type="button" data-rm-save' + (bad ? ' disabled' : '') + '>Save reminder</button></div>';
    }
    var box = openDialog(draw(), { label: 'Remind me' });
    box.addEventListener('click', function (e) {
      var d = e.target.closest('[data-rm-day]'), s = e.target.closest('[data-rm-step]'), f = e.target.closest('[data-rm-fill]');
      if (d) state.day = Number(d.dataset.rmDay);
      else if (s) {
        var p = s.dataset.rmStep.split(':'), v = Number(p[1]);
        if (p[0] === 'h') state.h = (state.h + v + 24) % 24; else state.min = (state.min + v + 60) % 60;
      } else if (f && limit) {
        var t = new Date(limit);
        if (f.dataset.rmFill === 'daybefore') t = new Date(limit.getTime() - 864e5);
        if (f.dataset.rmFill === 'morning') t.setHours(8, 0, 0, 0);
        if (f.dataset.rmFill === 'hour') t = new Date(limit.getTime() - 3600e3);
        state.day = dayStart(t); state.h = t.getHours(); state.min = t.getMinutes() - t.getMinutes() % 5;
      } else if (e.target.closest('[data-rm-save]')) {
        var at = new Date(state.day); at.setHours(state.h, state.min, 0, 0);
        remindMap[id] = { at: at.toISOString(), title: title };
        store.set('sm-remind', remindMap);
        askToNotify();
        closeDialog(); toast('Reminder set for ' + whenText(at.toISOString())); render();
        return;
      } else if (e.target.closest('[data-rm-clear]')) {
        delete remindMap[id]; store.set('sm-remind', remindMap); closeDialog(); toast('Reminder removed'); return;
      } else return;
      var keep = document.activeElement && document.activeElement.getAttribute('data-rm-step');
      box.innerHTML = draw();
      if (keep) { var b = box.querySelector('[data-rm-step="' + keep + '"]'); if (b) b.focus(); }
    });
  }

  // Move to…: fixes a sorting mistake, for this email only (the choice already made) or for all mail
  // from its sender, which new mail from them follows too. With a category given ("Move to Everything
  // else") it asks the same, then moves there.
  function moveDialog(id, preset) {
    var m = mail.find(function (x) { return x.id === id; });
    if (!m) return;
    var cur = catOf(m), n = mail.filter(function (x) { return x.from === m.from; }).length;
    var scope = '<fieldset class="move-scope"><legend>Which mail?</legend>' +
      '<label class="check"><input type="radio" name="move-scope" value="one" checked><span>This email only</span></label>' +
      '<label class="check"><input type="radio" name="move-scope" value="sender"><span>All mail from ' + esc(m.fromName || m.from) + (n > 1 ? ' (' + n + ')' : '') +
      '<small>New mail from them will go there too.</small></span></label></fieldset>';
    var box = preset
      ? openDialog('<h2>Move to ' + esc(CATS[preset].name) + '? ' + closeBtn() + '</h2>' + scope +
        '<div class="dlg-foot"><button class="btn" type="button" data-dlg-close>Cancel</button><button class="btn ink" type="button" data-move-to="' + preset + '">Move</button></div>',
        { label: 'Move to ' + CATS[preset].name })
      : openDialog('<h2>Move to… ' + closeBtn() + '</h2>' + scope + '<div class="dlg-list">' +
        CAT_ORDER.filter(function (k) { return k !== cur; }).map(function (k) {
          return '<button class="dlg-item" type="button" data-move-to="' + k + '" style="background:var(--surface);width:100%;text-align:left">' +
            '<span class="grow row" style="gap:10px">' + icon(CATS[k].icon) + esc(CATS[k].name) + '</span>' + icon('chevR') + '</button>';
        }).join('') + '</div>', { label: 'Move to another category' });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-move-to]');
      if (!b) return;
      var pick = box.querySelector('input[name="move-scope"]:checked');
      closeDialog(); moveMail(m, b.dataset.moveTo, pick ? pick.value : 'one');
    });
  }
  // The app shows the move at once. Gmail's labels change with it; an email Gmail would not change goes
  // back where it was (the server says how many). Undo puts each email back where it was.
  function moveMail(m, catKey, scope) {
    if (window.SMStats) SMStats.bump('fixed');
    var to = CATS[catKey].move, name = CATS[catKey].name, from = CATS[catOf(m)].name, all = scope === 'sender';
    var why = all ? 'You moved mail from ' + m.from + ' here' : 'You moved this email here';
    var had = Object.prototype.hasOwnProperty.call(corrections, m.from), rule = corrections[m.from];
    var was = [], now = [];
    mail.forEach(function (x) {
      if ((all ? x.from !== m.from : x.id !== m.id) || x.section === to) return;
      was.push({ id: x.id, section: x.section, reason: x.reason });
      now.push({ id: x.id, section: to, reason: why });
    });
    place(now);
    if (all) { corrections[m.from] = to; store.set('sm-corrections', corrections); }
    var n = now.length, undone = false;
    var done = api ? callApi({ action: 'move', id: m.id, section: to, scope: all ? 'sender' : 'one' }).then(function (r) {
      if (!r || r.ok === false) throw new Error((r && r.error) || 'Not moved');
      return r;
    }) : Promise.resolve({ ok: true, moved: n, failed: 0 });
    if (!api) log('You moved "' + m.subject + '" from ' + from + ' to ' + name + (all ? ', with all mail from ' + m.from + '. New mail from them will go there too.' : ' (this email only).'));
    function undo() {
      undone = true;
      letGo(now);
      place(was);
      if (all) { if (had) corrections[m.from] = rule; else delete corrections[m.from]; store.set('sm-corrections', corrections); }
      done.then(function (r) {
        if (!api) { log('You undid the move' + (all ? ' of mail from ' + m.from : '') + '.'); return { ok: true }; }
        return r.undo ? callApi({ action: 'moveBack', undo: r.undo }) : { ok: false };
      }, function () { return null; }) // the move itself did not go through: its own note says so
        .then(function (b) {
          letGo(was);
          if (b === null) return;
          if (api) refresh();
          toast(!b || b.ok === false ? 'Could not undo it. Use Move to… to put it back.' : b.failed ? b.failed + ' could not be put back in Gmail. Use Move to… for ' + (b.failed === 1 ? 'it.' : 'them.') : 'Moved back.');
        }, function () { letGo(was); refresh(); toast('Could not undo it. Check your internet.'); });
    }
    toastUndo(all ? 'Moved ' + (n === 1 ? '1 email' : n + ' emails') + ' to ' + name + '. New mail from this sender goes there too.' : 'Moved to ' + name + '.', undo);
    done.then(function (r) {
      if (undone) return;
      letGo(now);
      refresh();
      if (!r.failed) return;
      var note = r.moved ? r.failed + ' of ' + (r.moved + r.failed) + ' could not be moved in Gmail, so they stayed where they were.' : 'Gmail did not move ' + (r.failed === 1 ? 'it' : 'them') + ', so nothing moved. Try again in a moment.';
      if (r.moved) toastUndo(note, undo); else toast(note);
    }, function (e) {
      if (undone) return;
      letGo(now);
      refresh();
      toast(e && e.expired ? 'Not moved: your Google sign-in has expired. Tap “Session expired” at the top.' : 'Could not move it. Check your internet.');
    });
  }
  // Puts emails in the places given ({ id, section, reason }) on screen. While the server is still moving
  // them, a check in between keeps these places (it would show the old ones for a moment) until letGo.
  function place(list) {
    var by = {};
    list.forEach(function (p) { by[p.id] = p; });
    mail.forEach(function (x) { var p = by[x.id]; if (p) { x.section = p.section; x.reason = p.reason; saveFlags(x); } });
    if (api) list.forEach(function (p) {
      ['section', 'reason'].forEach(function (f) { pendingFlags[p.id + '|' + f] = { id: p.id, field: f, value: p[f], until: Date.now() + 30000 }; });
    });
    forceMail = true;
    render();
  }
  function letGo(list) { list.forEach(function (p) { delete pendingFlags[p.id + '|section']; delete pendingFlags[p.id + '|reason']; }); }

  // Customize sidebar: show, hide and reorder. OTPs & passwords cannot be hidden.
  function customizeDialog() {
    function draw() {
      var order = navOrder();
      return '<h2>Customize sidebar ' + closeBtn() + '</h2>' +
        '<div class="row" style="justify-content:space-between;margin-bottom:8px"><strong style="font-size:13px">Theme</strong><span class="hint">' + THEME_NAME[themeMode] + '</span></div>' +
        '<div class="theme-cards">' + ['paper', 'slate', 'quiet'].map(function (t) {
          return '<button class="theme-card" type="button" data-theme-pick="' + t + '" aria-pressed="' + (themeMode === t) + '"><i style="background:' + { paper: '#FFFFFF', slate: '#C9D3DE', quiet: '#1A1918' }[t] + '"></i>' + THEME_NAME[t] + '</button>';
        }).join('') + '</div>' +
        '<label class="check"><input type="checkbox" data-theme-auto' + (themeMode === 'auto' ? ' checked' : '') + '> Auto: follow my device (light or dark)</label>' +
        '<div style="margin-top:10px">' + order.map(function (k, i) {
          var locked = NAV[k].locked;
          return '<div class="cust-row"><span class="grow">' + icon(NAV[k].icon) + NAV[k].label + '</span>' +
            '<button class="icon-btn bare" type="button" data-nav-up="' + k + '" aria-label="Move ' + NAV[k].label + ' up"' + (i === 0 ? ' disabled' : '') + '>' + icon('up') + '</button>' +
            '<button class="icon-btn bare" type="button" data-nav-down="' + k + '" aria-label="Move ' + NAV[k].label + ' down"' + (i === order.length - 1 ? ' disabled' : '') + '>' + icon('down') + '</button>' +
            '<span class="toggle"><input type="checkbox" role="switch" data-nav-show="' + k + '" aria-label="Show ' + NAV[k].label + '"' + (navHidden(k) ? '' : ' checked') + (locked ? ' disabled' : '') + '><span></span></span></div>';
        }).join('') + '</div><p class="hint" style="margin:10px 0 0">OTPs & passwords is always visible. Compose and Settings are always there too.</p>' +
        '<div class="dlg-foot"><button class="btn" type="button" data-nav-reset>Reset</button><button class="btn ink" type="button" data-dlg-close>Done</button></div>';
    }
    var box = openDialog(draw(), { label: 'Customize sidebar' });
    function redraw(focusSel) { box.innerHTML = draw(); var f = focusSel && box.querySelector(focusSel); if (f && !f.disabled) f.focus(); }
    function save(focusSel) { store.set('sm-sidebar', sideCfg); renderNav(parseRoute()); redraw(focusSel); }
    box.addEventListener('click', function (e) {
      var u = e.target.closest('[data-nav-up]'), d = e.target.closest('[data-nav-down]');
      if (u || d) {
        var k = (u || d).dataset[u ? 'navUp' : 'navDown'], order = navOrder(), i = order.indexOf(k), j = i + (u ? -1 : 1);
        if (j < 0 || j >= order.length) return;
        order.splice(i, 1); order.splice(j, 0, k);
        sideCfg = { order: order, hidden: (sideCfg && sideCfg.hidden) || {} };
        save('[data-nav-' + (u ? 'up' : 'down') + '="' + k + '"]');
      } else if (e.target.closest('[data-nav-reset]')) { sideCfg = null; localStorage.removeItem('sm-sidebar'); renderNav(parseRoute()); redraw(); }
      else if (e.target.closest('[data-theme-pick]')) { var t = e.target.closest('[data-theme-pick]').dataset.themePick; setTheme(t); redraw('[data-theme-pick="' + t + '"]'); }
    });
    box.addEventListener('change', function (e) {
      var s = e.target.closest('[data-nav-show]');
      if (s) { sideCfg = sideCfg || { order: navOrder(), hidden: {} }; sideCfg.hidden = sideCfg.hidden || {}; if (s.checked) delete sideCfg.hidden[s.dataset.navShow]; else sideCfg.hidden[s.dataset.navShow] = 1; save('[data-nav-show="' + s.dataset.navShow + '"]'); }
      if (e.target.closest('[data-theme-auto]')) { setTheme(e.target.checked ? 'auto' : 'paper'); redraw('[data-theme-auto]'); }
    });
  }

  // Edit courses: add a missing course, remove a wrong one, then match related mail.
  function coursesDialog() {
    function draw(msg) {
      var list = courseList();
      return '<h2>Edit courses ' + closeBtn() + '</h2><p class="dlg-sub">Courses are found from course codes in your mail.</p>' +
        '<div class="dlg-list">' + (list.length ? list.map(function (c) {
          return '<div class="dlg-item"><span class="grow">' + esc(c.name) + ' <span class="hint">· ' + c.mails.length + ' mail' + (c.mails.length === 1 ? '' : 's') + '</span></span><button class="btn" type="button" data-course-del="' + esc(c.name) + '">Remove</button></div>';
        }).join('') : '<p class="hint">No courses yet.</p>') + '</div>' +
        (courseEdits.removed.length ? '<p class="hint" style="margin-top:10px">Removed: ' + courseEdits.removed.map(function (c) { return esc(c) + ' <button class="btn ghost" type="button" data-course-undo="' + esc(c) + '" style="min-height:28px;padding:2px 8px">Restore</button>'; }).join(' ') + '</p>' : '') +
        '<form data-course-add class="row" style="margin-top:14px;flex-wrap:nowrap"><label class="sr-only" for="course-in">Course name</label><input class="input" id="course-in" name="c" placeholder="Add a course, like C Programming" maxlength="60" required><button class="btn ink" type="submit">Add</button></form>' +
        (msg || '') + '<div class="dlg-foot"><button class="btn ink" type="button" data-dlg-close>Done</button></div>';
    }
    var box = openDialog(draw(), { label: 'Edit courses' });
    box.addEventListener('click', function (e) {
      var del = e.target.closest('[data-course-del]'), undo = e.target.closest('[data-course-undo]'), sync = e.target.closest('[data-course-sync]');
      if (del) {
        var c = del.dataset.courseDel;
        if (courseEdits.removed.indexOf(c) < 0) courseEdits.removed.push(c);
        courseEdits.added = courseEdits.added.filter(function (x) { return x !== c; });
        Object.keys(courseEdits.map).forEach(function (k) { if (courseEdits.map[k] === c) delete courseEdits.map[k]; });
        saveCourses(); box.innerHTML = draw(); render();
      } else if (undo) {
        courseEdits.removed = courseEdits.removed.filter(function (x) { return x !== undo.dataset.courseUndo; }); saveCourses(); box.innerHTML = draw(); render();
      } else if (sync) {
        var n = syncCourse(sync.dataset.courseSync); box.innerHTML = draw('<p class="hint" role="status">' + n + ' related mail' + (n === 1 ? '' : 's') + ' matched to ' + esc(sync.dataset.courseSync) + '.</p>'); render();
      }
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = courseName(String(e.target.c.value || '').slice(0, 60));
      if (!name) return;
      var there = courseList().filter(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })[0];
      if (there) { box.innerHTML = draw('<p class="hint" role="status">' + esc(there.name) + ' is already in your list.</p>'); return; }
      courseEdits.removed = courseEdits.removed.filter(function (x) { return x !== name; });
      if (courseEdits.added.indexOf(name) < 0) courseEdits.added.push(name);
      saveCourses();
      box.innerHTML = draw('<div class="row" style="margin-top:12px" role="status"><span class="hint">Added ' + esc(name) + '.</span><button class="btn" type="button" data-course-sync="' + esc(name) + '">Sync related mails</button></div>');
      render();
    });
  }

  // Unsubscribe: always confirm first, never automatic, never prefetched.
  // Three ways, best first: the sender's one-click request, an email to the list, or their page in a new tab.
  function unsubHost(u) { var x = /^[a-z]+:\/\/([^\/?#]+)/i.exec(u || ''); return x ? x[1].replace(/^www\./, '') : ''; }
  function mailtoParts(url) {
    var mm = /^mailto:([^?]+)(?:\?(.*))?$/i.exec(url || ''), q = {};
    String(mm && mm[2] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) { try { q[p[0].toLowerCase()] = decodeURIComponent(p[1] || ''); } catch (e) { /* skip */ } } });
    var addr = ''; try { addr = decodeURIComponent(mm ? mm[1] : ''); } catch (e) { addr = mm ? mm[1] : ''; }
    return { to: addr, subject: q.subject || 'unsubscribe', body: q.body || 'unsubscribe' };
  }
  // Once asked, the button says so on every email of that list. After 10 days it can be used again, in case the sender
  // did not listen.
  var UNSUB_DONE = 'Unsubscribe requested';
  function unsubKey(u, m) { return String(u && u.list || m.from || '').toLowerCase(); }
  function unsubAsked(u, m) { return !!u && Date.now() - (store.get('sm-unsub', {})[unsubKey(u, m)] || 0) < 10 * 864e5; }
  function unsubBtn(u, m) { return unsubAsked(u, m) ? '<button class="btn unsub-btn" type="button" disabled>' + UNSUB_DONE + '</button>' : '<button class="btn unsub-btn" type="button" data-unsub>Unsubscribe</button>'; }
  function unsubMode(u) { return u.header && u.header.oneClick ? 'oneclick' : /^mailto:/i.test(u.url) ? 'mailto' : 'page'; }
  function unsubDialog(m) {
    var st = readerState[m.id] || {}, u = st.unsub;
    if (!u) return;
    var mode = unsubMode(u), mp = mode === 'mailto' ? mailtoParts(u.url) : null;
    var who = u.list ? 'the mailing list <strong>' + esc(u.list) + '</strong>' : 'mail sent by <strong>' + esc(m.fromName || m.from) + '</strong>';
    var what = mode === 'oneclick'
      ? 'Smart Mail will send a one-click “unsubscribe” request to <strong>' + esc(unsubHost(u.url)) + '</strong>. Only that web address is contacted. Nothing about you or your mail is sent.'
      : mode === 'mailto'
        ? 'This sends an email from your account to <strong>' + esc(mp.to) + '</strong> with the subject “' + esc(mp.subject) + '”, asking to be removed.'
        : 'This opens the sender’s unsubscribe page (<strong>' + esc(unsubHost(u.url)) + '</strong>) in a new tab. Nothing happens until you confirm there.';
    var box = openDialog('<h2>Unsubscribe? ' + closeBtn() + '</h2><p class="dlg-sub">From ' + who + '.</p><p class="dlg-sub">' + what + '</p>' +
      '<p class="hint" id="unsub-msg" role="status" style="overflow-wrap:anywhere"></p>' +
      '<div class="dlg-foot"><button class="btn" type="button" data-dlg-close>Cancel</button><button class="btn ink" type="button" data-unsub-go>' +
      (mode === 'oneclick' ? 'Unsubscribe' : mode === 'mailto' ? 'Send the email' : 'Open unsubscribe page') + '</button></div>', { label: 'Unsubscribe' });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-unsub-go]')) unsubGo(m, e.target.closest('[data-unsub-go]')); });
  }
  function openUnsubPage(u, m) {
    var w = window.open(u.header && u.header.https || u.header && u.header.http || u.url, '_blank', 'noopener,noreferrer');
    if (w) w.opener = null;
    log('You opened the unsubscribe page for ' + (u.list || m.from) + '.');
  }
  function unsubGo(m, btn) {
    var st = readerState[m.id] || {}, u = st.unsub;
    if (!u) return;
    var mode = unsubMode(u), msg = document.getElementById('unsub-msg');
    function done(text) {
      var all = store.get('sm-unsub', {}); all[unsubKey(u, m)] = Date.now(); store.set('sm-unsub', all);
      document.querySelectorAll('.unsub-btn').forEach(function (x) { x.disabled = true; x.textContent = UNSUB_DONE; });
      closeDialog(); toast(text); log(text + ' (' + (u.list || m.from) + ')'); }
    function failed(text, fallback) {
      if (msg) msg.textContent = text;
      if (btn && fallback) { btn.disabled = false; btn.textContent = fallback.label; btn.removeAttribute('data-unsub-go'); btn.onclick = fallback.run; }
      else if (btn) { btn.disabled = false; btn.textContent = 'Try again'; }
    }
    if (mode === 'page') { closeDialog(); openUnsubPage(u, m); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Working…'; }
    if (mode === 'oneclick') {
      if (!api) { failed('Sign in to use one-click unsubscribe.', null); return; }
      callApi({ action: 'oneClickUnsub', url: u.header.https }).then(function () {
        done('Done. You asked to be removed from this list.');
      }).catch(function (err) {
        var page = u.header.https || u.header.http;
        failed((/Unknown action|Admin only|Not the admin/i.test(err && err.message) ? 'One-click unsubscribe is not switched on yet.' : (err && err.message) || 'It did not work.') + ' You can finish on their page instead.',
          page ? { label: 'Open their page', run: function () { closeDialog(); openUnsubPage(u, m); } } : null);
      });
      return;
    }
    // mailto: send the email from your account, after you pressed the button.
    var mp = mailtoParts(u.url);
    if (!api) { closeDialog(); openCompose({ kind: 'new', to: [mp.to], subject: mp.subject, body: mp.body }); return; }
    mailActions.send({ to: mp.to, subject: mp.subject, body: mp.body }).then(function (r) {
      if (r && r.ok === false) throw new Error(r.error || 'failed');
      done('Sent. You asked to be removed from this list.');
    }).catch(function (err) {
      closeDialog(); toast('Could not send it: ' + ((err && err.message) || 'try again') + '. Opening a draft instead.');
      openCompose({ kind: 'new', to: [mp.to], subject: mp.subject, body: mp.body });
    });
  }

  // Attachment preview: PDF, pictures and text inline; Word documents as read-only text.
  function getAttachment(m, a) {
    return a.data ? Promise.resolve({ ok: true, data: a.data }) :
      !a.id ? Promise.reject(new Error('Not available')) :
      api && api.google ? GM.attachment(m.id, a.id) : api && api.url ? callApi({ action: 'attachment', id: m.id, att: a.id }) : Promise.reject(new Error('Demo mode'));
  }
  // "Find dates" on a PDF: PDF.js reads its text on this device (app/pdftext.js), then the same date rules as
  // for email. Nothing is sent. A scanned PDF has no text to read: it says so.
  function findPdfDates(m, a, host) {
    host.innerHTML = '<div class="preview-pane pdf-dates"><p class="hint" style="padding:12px 14px;margin:0">Reading ' + esc(a.name) + ' on this device…</p></div>';
    getAttachment(m, a).then(function (r) {
      if (!r.ok) throw new Error(r.error || 'failed');
      return b64Blob(r.data, 'application/pdf').arrayBuffer();
    }).then(function (buf) { return SMPdf.read(new Uint8Array(buf)); }).then(function (got) {
      var head = '<div class="pv-head"><strong>Dates in ' + esc(a.name) + '</strong><button class="icon-btn bare" type="button" data-pv-close aria-label="Close">' + icon('x') + '</button></div>';
      var body;
      if (got.scanned) body = '<p>This PDF is a scanned picture, so there is no text to read. Smart Mail cannot read scanned PDFs yet. Open it and check the dates yourself.</p>';
      else {
        var d = SMPdf.dateIn(SMRules, got.text, { subject: m.subject, date: new Date(m.date), section: m.section });
        body = d ? '<p><strong>' + esc(d.label || 'Date') + ':</strong> ' + esc(whenText(d.iso)) + (d.sure ? '' : ' <span class="chk-date">Check this date</span>') + '</p>' +
          (new Date(d.iso).getTime() < Date.now() ? '<p class="fix-past">This date has already passed.</p>' : '') +
          (d.quote ? '<p class="hint">From the PDF: \u201c' + esc(d.quote) + '\u201d</p>' : '') +
          (new Date(d.iso).getTime() !== new Date(m.deadline).getTime() ? '<button class="btn ink" type="button" data-date-use="' + esc(d.iso) + '">Use this date</button>' : '<p class="hint">This is the date Smart Mail already shows.</p>')
          : '<p>No deadline or event date found in this PDF.</p>';
        if (got.pages > SMPdf.MAX_PAGES) body += '<p class="hint">Only the first ' + SMPdf.MAX_PAGES + ' of ' + got.pages + ' pages were read.</p>';
      }
      host.innerHTML = '<div class="preview-pane pdf-dates">' + head + '<div style="padding:12px 14px">' + body + '</div></div>';
    }).catch(function () { host.innerHTML = '<div class="preview-pane"><p class="hint" style="padding:12px 14px;margin:0">Could not read this PDF. Try Preview or Download.</p></div>'; });
  }
  function previewAttachment(m, a, host) {
    if (host.innerHTML) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="preview-pane"><div class="pv-head"><strong>' + esc(a.name) + '</strong></div><div style="padding:14px"><div class="sk sk-line"></div><div class="sk sk-line" style="width:70%"></div></div></div>';
    var ext = (/\.([a-z0-9]{2,5})$/i.exec(a.name) || [, ''])[1].toLowerCase();
    getAttachment(m, a).then(function (r) {
      if (!r.ok) throw new Error(r.error || 'failed');
      var head = '<div class="pv-head"><strong>' + esc(a.name) + '</strong><button class="icon-btn bare" type="button" data-pv-close aria-label="Close preview">' + icon('x') + '</button></div>';
      if (/pdf/i.test(a.type) || ext === 'pdf') {
        var url = URL.createObjectURL(b64Blob(r.data, 'application/pdf'));
        host.innerHTML = '<div class="preview-pane">' + head + '<iframe title="' + esc(a.name) + '" src="' + url + '"></iframe></div>';
      } else if (/^image\/(png|jpe?g|gif|webp|bmp|avif)$/i.test(a.type)) {
        host.innerHTML = '<div class="preview-pane">' + head + '<img alt="' + esc(a.name) + '" src="' + URL.createObjectURL(b64Blob(r.data, a.type)) + '"></div>';
      } else if (ext === 'docx') {
        return docxText(b64Blob(r.data, 'application/zip')).then(function (paras) {
          host.innerHTML = '<div class="preview-pane">' + head + '<div class="rd-body" style="padding:16px 18px;max-height:60vh;overflow:auto">' +
            (paras.length ? paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') : '<p class="muted">No text found in this document.</p>') + '<p class="hint">Read-only preview. Formatting and pictures are not shown.</p></div></div>';
        });
      } else {
        var bin = atob(String(r.data).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        host.innerHTML = '<div class="preview-pane">' + head + '<pre>' + esc(new TextDecoder().decode(bytes).slice(0, 200000)) + '</pre></div>';
      }
    }).catch(function (err) { host.innerHTML = '<p class="hint">Could not preview it: ' + esc(err.message) + '. Try Download.</p>'; });
  }
  // Reads the text out of a .docx (a zip file) with the browser's own unzip. No extra library.
  function docxText(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var v = new DataView(buf), eocd = -1;
      for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      if (eocd < 0) throw new Error('not a Word file');
      var count = v.getUint16(eocd + 10, true), p = v.getUint32(eocd + 16, true);
      for (var n = 0; n < count; n++) {
        var method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
        var name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nlen));
        if (name === 'word/document.xml') {
          var start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
          var data = new Uint8Array(buf, start, csize);
          var out = method === 0 ? new Blob([data]).text() : typeof DecompressionStream === 'undefined' ? Promise.reject(new Error('this browser cannot open it')) :
            new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
          return out.then(function (xml) {
            var doc = new DOMParser().parseFromString(xml, 'application/xml');
            return Array.prototype.map.call(doc.getElementsByTagName('w:p'), function (pEl) {
              return Array.prototype.map.call(pEl.getElementsByTagName('w:t'), function (t) { return t.textContent; }).join('');
            }).filter(function (t) { return t.trim(); }).slice(0, 2000);
          });
        }
        p += 46 + nlen + xlen + clen;
      }
      throw new Error('no text inside');
    });
  }

  // ---------- Mail actions service ----------
  // Refine with AI, Reply with AI and the Ask summary go through app/aiwrite.js: Smart Mail's AI service if it is
  // switched on in Settings, else your browser's built-in AI (stays on this device), else a basic on-device rewrite.
  // Each starts from a tap. Nothing is ever sent as mail by the AI.
  var MAIL_ACTIONS_LIVE = true;
  // The sign-off name: the profile name, else one from the address if it looks like a name (never a roll number).
  function aiName() { return firstName(profile().name) || (window.SMAssist ? SMAssist.nameFromEmail(SMme()) : ''); }
  function mailSourceText(m) {
    var r = readerCache[m.id];
    return (r && (String(r.text || '').trim() || (r.html ? htmlToText(r.html) : ''))) || m.snippet || '';
  }
  var mailActions = {
    live: function () { return MAIL_ACTIONS_LIVE; },
    send: function (out) { return window.SM.send(out); },
    refine: function (text, how) {
      SMAI.setName(aiName());
      return SMAI.refine(text, how, function () { return localRefine(text, how); });
    },
    replyWithAI: function (m, tone, notes) {
      SMAI.setName(aiName());
      return SMAI.reply({ fromName: m.fromName, from: m.from, subject: m.subject, text: mailSourceText(m), allowServer: m.section !== 'otp' && m.section !== 'junk' && m.section !== 'scam' },
        tone, notes || '', function () { return localReply(m, tone); });
    },
    summarize: function (q, list) {
      SMAI.setName(aiName());
      return SMAI.summary(q, list.map(function (m) { return { fromName: m.fromName, from: m.from, subject: m.subject, section: m.section, text: mailSourceText(m) }; }));
    }
  };
  function firstName(n) { var w = String(n || '').replace(/["']/g, '').replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').trim().split(/\s+/)[0] || ''; return /^[A-Za-z]{2,}$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''; }
  function fixGrammar(t) {
    return String(t).replace(/[ \t]{2,}/g, ' ').replace(/\bi\b/g, 'I').replace(/\bim\b/gi, "I'm").replace(/\bdont\b/gi, "don't").replace(/\bcant\b/gi, "can't").replace(/\bpls\b|\bplz\b/gi, 'please')
      .replace(/\bu\b/g, 'you').replace(/\bur\b/g, 'your').replace(/ ([,.!?])/g, '$1').replace(/(^|[.!?]\s+|\n)([a-z])/g, function (x, a, b) { return a + b.toUpperCase(); })
      .replace(/([^.!?,:\s])\s*$/, '$1.');
  }
  function localRefine(text, how) {
    var t = String(text || '').trim();
    if (!t) return '';
    if (how === 'grammar' || how === 'improve') t = fixGrammar(t);
    if (how === 'improve') t = t.replace(/\b(very|really|just|actually|basically)\s+/gi, '');
    if (how === 'shorter') {
      var s = fixGrammar(t).split(/([.!?])\s+/).reduce(function (acc, part, i, arr) { if (i % 2 === 0) acc.push(part + (arr[i + 1] || '')); return acc; }, [])
        .filter(function (x) { return !/^(hope you('re| are) (doing )?well|i hope this (email|message) finds you well)/i.test(x); });
      t = s.slice(0, Math.max(1, Math.ceil(s.length / 2))).join(' ');
    }
    if (how === 'friendly') { t = fixGrammar(t); if (!/^(hi|hey|hello)\b/i.test(t)) t = 'Hi,\n\n' + t; if (!/thanks|thank you|cheers/i.test(t)) t += '\n\nThanks so much!'; }
    if (how === 'formal') {
      t = fixGrammar(t).replace(/\b(hi|hey|hello)\b,?/i, 'Dear Sir/Madam,').replace(/\bcan't\b/gi, 'cannot').replace(/\bdon't\b/gi, 'do not').replace(/\bI'm\b/g, 'I am').replace(/\bwon't\b/gi, 'will not').replace(/\bthanks\b!?/gi, 'Thank you');
      if (!/regards|sincerely/i.test(t)) t += '\n\nKind regards,';
    }
    return t;
  }
  function localReply(m, tone) {
    var who = firstName(m.fromName), topic = shortTitle(m.subject);
    var hi = who ? 'Hi ' + who + ',' : 'Hello,';
    if (tone === 'short') return hi + '\n\nThanks for your email about "' + topic + '". Noted, I will get back to you soon.\n\nBest,';
    if (tone === 'detailed') return hi + '\n\nThank you for your email about "' + topic + '". I have read it carefully.\n\n' +
      (m.deadline ? 'I have noted the date (' + whenText(m.deadline) + ') and will make sure to be ready before then. ' : '') +
      'Could you please share any further details I should know, such as the next steps or anything I need to prepare?\n\nThank you again for letting me know.\n\nBest regards,';
    return hi + '\n\nThank you for your email about "' + topic + '". I appreciate you letting me know, and I will follow up shortly.\n\nKind regards,';
  }

  // ---------- Compose (docked bottom right; full screen on phones) ----------
  function addrOnly(list) {
    return String(list || '').split(',').map(function (x) { var mm = /<([^>]+)>/.exec(x); return (mm ? mm[1] : x).trim(); })
      .filter(function (x) { return /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(x); });
  }
  function myAddr() { return String((GM && GM.email && GM.email()) || store.get('sm-me', '') || '').toLowerCase(); }
  var EMAIL_RE = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[a-z]{2,}$/i;
  var LIMIT = 25 * 1024 * 1024;
  var comp = null;
  function replyState(m, kind, body) {
    var r = readerCache[m.id] || { headers: {} }, h = r.headers || {}, me = myAddr();
    var to = [], cc = [], subj = String(h.subject || m.subject || '');
    if (kind === 'forward') subj = /^fwd?:/i.test(subj) ? subj : 'Fwd: ' + subj;
    else {
      to = addrOnly(h.replyTo || h.from || m.from); if (!to.length) to = [m.from];
      if (kind === 'replyall') cc = addrOnly(h.to).concat(addrOnly(h.cc)).filter(function (x) { return x.toLowerCase() !== me && to.indexOf(x) < 0; });
      subj = /^re:/i.test(subj) ? subj : 'Re: ' + subj;
    }
    var quoteText = String(r.text || '').trim() || (r.html ? htmlToText(r.html) : '') || m.snippet || '';
    var tail = kind === 'forward'
      ? '\n\n---------- Forwarded message ---------\nFrom: ' + (h.from || m.from) + '\nDate: ' + (h.date || fullDate(m.date)) + '\nSubject: ' + (h.subject || m.subject) + '\nTo: ' + (h.to || '') + '\n\n' + quoteText.slice(0, 8000)
      : '\n\nOn ' + fullDate(m.date) + ', ' + (m.fromName || m.from) + ' wrote:\n' + quoteText.slice(0, 4000).split('\n').map(function (l) { return '> ' + l; }).join('\n');
    var carried = kind !== 'forward' ? [] : (r.attachments || []).filter(function (a) { return a.id || a.data; }).map(function (a) {
      return { name: a.name, size: a.size || 0, type: a.type, remote: { mid: m.id, att: a } };
    });
    return { kind: kind, mid: m.id, to: to, cc: cc, bcc: [], subject: subj, body: body || '', tail: tail,
      thread: r.threadId || m.thread || '', irt: h.messageId || '', refs: h.references || '', atts: carried };
  }
  // Every message has its own draft (app/drafts.js): one new message, and a reply, reply all and forward for each
  // email. Opening one keeps the draft that was open. A saved draft opens again, and is replaced only if you say so.
  // Returns false when it opened your saved draft instead of the new start (init).
  function openCompose(init) {
    var other = '';
    if (comp && !comp.closing) {
      other = comp.pending ? 'Not sent. The message you had open is kept as a draft on this device.' : hasContent() ? 'The draft you had open is saved on this device.' : '';
      saveDraft(); destroyCompose(true);
    }
    var pick = SMDrafts.choose(drafts(), init), saved = pick.saved;
    if (pick.ask) {
      var what = pick.key === 'new' ? 'new message' : init.kind === 'forward' ? 'forward of this email' : 'reply to this email';
      if (window.confirm('You have an unsent ' + what + ' saved on this device. Replace it?\n\nOK replaces it. Cancel opens your saved draft.')) { dropDraft(pick.key); saved = null; }
    }
    var s = Object.assign({ kind: 'new', to: [], cc: [], bcc: [], subject: '', body: '', html: '', tail: '', atts: [] }, saved || init || {});
    // A saved forward keeps the original's attachments as links to that email. Your own files come back from IndexedDB.
    s.atts = saved ? (saved.remote || []).map(function (a) { return Object.assign({}, a); }) : (init && init.atts) || [];
    var el = document.createElement('section');
    el.className = 'compose';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', s.kind === 'new' ? 'New message' : 'Reply');
    document.body.appendChild(el);
    comp = { el: el, s: s, key: pick.key, showCc: s.cc.length > 0 || s.bcc.length > 0, filesSig: '', waitFiles: (saved && saved.files) || 0 };
    drawCompose();
    var ed = el.querySelector('.cmp-editor');
    if (s.html) ed.innerHTML = window.DOMPurify ? DOMPurify.sanitize(s.html, { ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 'br', 'div', 'p', 'ul', 'ol', 'li', 'a', 'span'], ALLOWED_ATTR: ['href'] }) : esc(s.html);
    else if (s.body) ed.innerText = s.body;
    if (comp.waitFiles) loadFiles(comp);
    setTimeout(function () { var target = s.to.length ? ed : el.querySelector('[data-addr-in="to"]'); if (target) target.focus(); }, 40);
    if (other) toast(other, 4000);
    return !saved;
  }
  function chipHtml(field, a) {
    return '<span class="addr-chip' + (EMAIL_RE.test(a) ? '' : ' bad') + '"' + (EMAIL_RE.test(a) ? '' : ' title="Check this address"') + '>' + esc(a) +
      '<button type="button" data-addr-del="' + field + '|' + esc(a) + '" aria-label="Remove ' + esc(a) + '">' + icon('x') + '</button></span>';
  }
  function addrField(field, label) {
    return '<div class="cmp-field"><label for="cmp-' + field + '">' + label + '</label>' + comp.s[field].map(function (a) { return chipHtml(field, a); }).join('') +
      '<input id="cmp-' + field + '" data-addr-in="' + field + '" type="email" multiple autocomplete="email" inputmode="email">' +
      (field === 'to' && !comp.showCc ? '<button class="ccbcc" type="button" data-show-cc>Cc Bcc</button>' : '') + '</div>';
  }
  function drawCompose(keepBody) {
    var s = comp.s, el = comp.el, ed = el.querySelector('.cmp-editor');
    var bodyHtml = keepBody && ed ? ed.innerHTML : null;
    var subjEl = el.querySelector('[data-cmp-subj]');
    if (subjEl) s.subject = subjEl.value;
    var total = s.atts.reduce(function (n, a) { return n + a.size; }, 0);
    var label = s.kind === 'new' ? 'New message' : s.kind === 'forward' ? 'Forward' : s.kind === 'replyall' ? 'Reply all' : 'Reply';
    el.innerHTML = '<div class="cmp-head"><strong>' + label + '</strong>' +
      '<button class="icon-btn bare" type="button" data-cmp-min aria-label="Minimise" title="Minimise">' + icon('minus') + '</button>' +
      '<button class="icon-btn bare" type="button" data-cmp-big aria-label="Expand" title="Expand">' + icon('expand') + '</button>' +
      '<button class="icon-btn bare" type="button" data-cmp-close aria-label="Close" title="Close">' + icon('x') + '</button></div>' +
      '<div class="cmp-fields">' + addrField('to', 'To') + (comp.showCc ? addrField('cc', 'Cc') + addrField('bcc', 'Bcc') : '') +
        '<div class="cmp-field"><label for="cmp-subj" class="sr-only">Subject</label><input id="cmp-subj" data-cmp-subj placeholder="Subject" value="' + esc(s.subject) + '"></div></div>' +
      '<div class="cmp-body"><div class="cmp-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message" data-placeholder="Write your message…"></div>' +
        (s.tail ? '<details class="cmp-quote"><summary>' + (s.kind === 'forward' ? 'Forwarded message (included)' : 'Earlier message (included)') + '</summary><pre>' + esc(s.tail.trim()) + '</pre></details>' : '') + '</div>' +
      (s.suggest != null ? '<div class="cmp-suggest" role="status"><strong>Suggestion</strong> <span class="hint">· ' + esc(s.suggestLabel) + (s.suggestVia ? ' · ' + SMAI.label(s.suggestVia) + esc(s.suggestWhy || '') : '') + '</span><div class="sg-text">' + esc(s.suggest) + '</div>' +
        '<div class="row"><button class="btn ink" type="button" data-sg-accept>Accept</button><button class="btn" type="button" data-sg-undo>Undo</button></div></div>' : '') +
      attsHtml(s) +
      '<div class="cmp-foot">' +
        '<button class="btn accent send" type="button" data-cmp-send>Send</button>' +
        '<button class="icon-btn" type="button" data-fmt-menu aria-label="Formatting" title="Formatting">' + icon('textA') + '</button>' +
        '<button class="icon-btn" type="button" data-refine aria-label="Refine with AI" title="Refine with AI">' + icon('sparkle') + '</button>' +
        '<button class="icon-btn" type="button" data-attach aria-label="Attach files" title="Attach files">' + icon('clip') + '</button>' +
        '<button class="icon-btn" type="button" data-ins-link aria-label="Insert link" title="Insert link">' + icon('link') + '</button>' +
        '<button class="icon-btn" type="button" data-ins-image aria-label="Insert image" title="Insert image">' + icon('image') + '</button>' +
        '<button class="icon-btn" type="button" data-emoji aria-label="Insert emoji" title="Emoji">' + icon('smile') + '</button>' +
        '<span class="grow"></span>' +
        '<button class="icon-btn" type="button" data-cmp-discard aria-label="Discard draft" title="Discard draft">' + icon('trash') + '</button>' +
        '<div class="cmp-status" aria-live="polite">' + (total > LIMIT ? 'Attachments are ' + fileSize(total) + '. Gmail allows up to 25 MB.' : esc(comp.note || '')) + '</div>' +
      '</div><input type="file" multiple hidden data-file-in><input type="file" accept="image/*" hidden data-img-in>';
    if (bodyHtml != null) el.querySelector('.cmp-editor').innerHTML = bodyHtml;
  }
  // On the reader's buttons: a saved draft for that reply, reply all or forward.
  function draftTag(kind, mid) { return drafts()[SMDrafts.keyOf({ kind: kind, mid: mid })] ? ' · draft' : ''; }
  function refreshDraftTags() {
    var box = document.querySelector('.rd-actions'), r = parseRoute(), id = r.id;
    if (!box || r.name !== 'mail' || !id) return;
    [['reply', 'reply', 'Reply'], ['replyall', 'replyAll', 'Reply all'], ['forward', 'forward', 'Forward']].forEach(function (k) {
      var b = box.querySelector('[data-' + k[0] + ']');
      if (b) b.innerHTML = icon(k[1]) + k[2] + draftTag(k[0], id);
    });
  }
  function attsHtml(s) {
    return s.atts.length ? '<div class="cmp-atts">' + s.atts.map(function (a, i) { return '<span class="addr-chip">' + icon(a.image ? 'image' : 'clip') + esc(a.name) + ' · ' + fileSize(a.size) + '<button type="button" data-att-del="' + i + '" aria-label="Remove ' + esc(a.name) + '">' + icon('x') + '</button></span>'; }).join('') + '</div>' : '';
  }
  function composeText() {
    var ed = comp.el.querySelector('.cmp-editor');
    var clone = ed.cloneNode(true);
    clone.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); if (h && a.textContent.trim() !== h) a.textContent = a.textContent + ' (' + h + ')'; });
    clone.querySelectorAll('li').forEach(function (li) { li.prepend('- '); });
    clone.querySelectorAll('div,p,li,br').forEach(function (x) { if (x.tagName === 'BR') x.replaceWith('\n'); else x.append('\n'); });
    return clone.textContent.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  // ---------- Drafts (one per message, app/drafts.js) ----------
  // The text is kept in localStorage ("sm-drafts"); the files you attach in IndexedDB, under the draft's key.
  function drafts() { var all = store.get('sm-drafts', {}); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; }
  // Returns false when the browser would not keep it (storage full).
  function saveDraft() {
    if (!comp) return true;
    var s = comp.s, ed = comp.el.querySelector('.cmp-editor'), subj = comp.el.querySelector('[data-cmp-subj]');
    if (subj) s.subject = subj.value;
    var all = drafts();
    if (hasContent()) {
      all[comp.key] = SMDrafts.snapshot(s, ed ? ed.innerHTML : '');
      all[comp.key].files += comp.waitFiles; // still coming back from IndexedDB
    } else delete all[comp.key];
    saveFiles(comp);
    try { store.set('sm-drafts', all); return true; } catch (e) { return false; }
  }
  function dropDraft(key) {
    var all = drafts();
    if (all[key]) { delete all[key]; try { store.set('sm-drafts', all); } catch (e) { /* storage blocked */ } }
    queueFiles(function () { return idbDel(SMDrafts.filesKey(key)); });
  }
  // Smart Mail used to keep a single draft ("sm-draft"). It moves into the list under its own key, never over a newer one.
  function adoptOldDraft() {
    var old = store.get('sm-draft', null);
    if (!old) return;
    try { store.set('sm-drafts', SMDrafts.adopt(drafts(), old)); localStorage.removeItem('sm-draft'); } catch (e) { /* kept for next time */ }
  }
  adoptOldDraft();
  // File writes run one after another, so a later change (or a discard) never lands before an earlier one.
  var filesQ = Promise.resolve(true);
  function queueFiles(fn) { filesQ = filesQ.then(fn).catch(function () { return false; }); return filesQ; }
  function filesSig(list) { return list.map(function (a) { return a.name + ':' + a.size + ':' + ((a.file && a.file.lastModified) || 0); }).join('|'); }
  // Writes the attached files again only when they change. me.filesP says whether the last write worked.
  function saveFiles(me) {
    if (me.waitFiles) return;
    var files = me.s.atts.filter(function (a) { return a.file; }), sig = filesSig(files);
    if (sig === me.filesSig) return;
    me.filesSig = sig;
    var key = SMDrafts.filesKey(me.key);
    me.filesP = queueFiles(function () {
      if (!files.length) return idbDel(key).then(function () { return true; });
      return idbPut(key, files.map(function (a) { return { name: a.name, size: a.size, type: a.type, image: !!a.image, file: a.file }; }));
    });
  }
  // A saved draft's files come back from IndexedDB. If some could not be kept, compose says so.
  function loadFiles(me) {
    queueFiles(function () { return idbGet(SMDrafts.filesKey(me.key)); }).then(function (list) {
      list = Array.isArray(list) ? list.filter(function (a) { return a && a.file; }) : [];
      var lost = me.waitFiles - list.length;
      me.waitFiles = 0;
      me.filesSig = filesSig(list);
      me.s.atts = me.s.atts.concat(list.map(function (a) { return { name: a.name, size: a.size, type: a.type, image: !!a.image, file: a.file }; }));
      if (lost > 0) me.note = (lost === 1 ? '1 attached file was' : lost + ' attached files were') + ' not kept with this draft. Attach ' + (lost === 1 ? 'it' : 'them') + ' again before you send.';
      if (comp !== me) return;
      // Only the file list and the note change, so what you are typing keeps its place.
      var box = me.el.querySelector('.cmp-atts'), html = attsHtml(me.s);
      if (box) box.outerHTML = html; else me.el.querySelector('.cmp-foot').insertAdjacentHTML('beforebegin', html);
      var st = me.el.querySelector('.cmp-status'); if (st && me.note) st.textContent = me.note;
      saveFiles(me);
    });
  }
  // ---------- The Google sign-in ran out (B7) ----------
  // Once you are using the app, google.js never leaves the page by itself. This note does, when you tap it:
  // the open draft is saved first, and opens again when Google sends you back.
  function showExpired() {
    if ($('#expired-bar')) return;
    var box = document.createElement('div');
    box.id = 'expired-bar'; box.setAttribute('role', 'alert');
    box.innerHTML = '<button type="button" class="expired-bar" data-relogin>' + icon('key') + '<span>Session expired.</span> <b>Tap to continue</b></button>';
    document.body.appendChild(box);
  }
  function hideExpired() { var b = $('#expired-bar'); if (b) b.remove(); }
  function relogin(btn) {
    btn.disabled = true;
    if (comp) {
      saveDraft();
      try { sessionStorage.setItem('sm-reopen', JSON.stringify({ kind: comp.s.kind, mid: comp.s.mid || '' })); } catch (e) { /* the draft is saved anyway */ }
    }
    GM.signIn(true);
  }
  if (GM) {
    GM.onExpired = showExpired;
    GM.onRenewed = hideExpired;
    GM.busy = function () { return !!comp || !!dlg; }; // writing something: never leave by itself
    // B8: a big check (the first one reads up to 400 emails) shows how far it has got.
    var progressAt = 0;
    GM.onProgress = function (done, total) {
      if (total < 20) return;
      if (done >= total) { toast('Your mail is sorted.'); return; }
      if (Date.now() - progressAt < 1500) return;
      progressAt = Date.now();
      toast('Sorting your mail: ' + done + ' of ' + total + '…', 6000);
    };
    // The data just came over from the old server: ask again who this is, so the Admin page shows at once.
    GM.onMoved = function () { refresh(); };
    // Google limits how fast one person's mail can be read, so a new account's older mail comes in a few rounds.
    GM.onBusy = function () { toast('Gmail is busy right now. Still loading your mail, it goes on by itself.', 6000); };
    GM.onWaiting = function (left) {
      if (left >= 20) toast('Your newest mail is ready. ' + left + ' older emails are coming in over the next few minutes. Keep Smart Mail open.', 8000);
    };
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-relogin]'); if (b) relogin(b); });
  // Back from Google: the draft that was open opens again.
  function reopenDraft() {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem('sm-reopen') || 'null'); } catch (e) { r = null; }
    if (!r || !GM || GM.result === 'need-signin') return; // not signed in yet: it opens after that
    sessionStorage.removeItem('sm-reopen');
    var init = r.kind && r.kind !== 'new' && r.mid ? { kind: r.kind, mid: r.mid } : undefined;
    if (GM.result === 'ok' && api && drafts()[SMDrafts.keyOf(init)]) openCompose(init);
  }
  // Closing keeps the draft. The note says so, and says when the attached files could not be kept.
  function closeCompose() {
    var me = comp, had = hasContent(), ok = saveDraft();
    destroyCompose();
    refreshDraftTags();
    if (!had) return;
    if (!ok) { toast('This draft could not be saved: the browser’s storage for Smart Mail is full.', 6000); return; }
    (me.filesP || Promise.resolve(true)).then(function (filesOk) {
      if (filesOk === false) toast('Draft saved on this device, but not its attached files. Attach them again before you send.', 6000);
      else toast('Draft saved on this device.');
    });
  }
  function hasContent() {
    if (!comp) return false;
    var ed = comp.el.querySelector('.cmp-editor'), subj = comp.el.querySelector('[data-cmp-subj]');
    return !!((ed && ed.textContent.trim()) || comp.s.atts.length || (comp.s.kind === 'new' && (comp.s.to.length || (subj && subj.value))));
  }
  function confirmDiscard() { return !hasContent() || window.confirm('Discard this draft? It will be deleted.'); }
  function destroyCompose(instant) {
    if (!comp) return;
    var el = comp.el; comp.closing = true;
    if (comp.pending) clearInterval(comp.pending);
    clearTimeout(comp.saveT);
    if (instant) el.remove(); else { el.classList.add('out'); setTimeout(function () { el.remove(); }, 180); }
    comp = null;
  }
  // Turns what was typed in To, Cc or Bcc into address chips. Only that one row is redrawn, so a click on
  // Subject, the message, Send or Close that made you leave the box still lands where you clicked.
  // stay: put the cursor back in the box (after Enter or a comma, to type the next address).
  function takeAddresses(field, input, stay) {
    var parts = String(input.value).split(/[,;\s]+/).filter(Boolean);
    parts.forEach(function (p) { p = p.replace(/^<|>$/g, ''); if (comp.s[field].indexOf(p) < 0) comp.s[field].push(p); });
    input.value = '';
    if (!parts.length) return;
    var row = input.closest('.cmp-field'), tmp = document.createElement('div');
    tmp.innerHTML = addrField(field, { to: 'To', cc: 'Cc', bcc: 'Bcc' }[field]);
    if (row && tmp.firstElementChild) row.replaceWith(tmp.firstElementChild); else drawCompose(true);
    if (stay) { var i = comp.el.querySelector('[data-addr-in="' + field + '"]'); if (i) i.focus(); }
    saveDraft();
  }
  function fileB64(f) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var x = String(r.result); res(x.slice(x.indexOf(',') + 1)); };
      r.onerror = function () { rej(new Error('Could not read ' + f.name + '.')); };
      r.readAsDataURL(f);
    });
  }
  // The formatted (HTML) version of the message, or '' when the text has no formatting at all.
  function composeHtml(tail) {
    var ed = comp.el.querySelector('.cmp-editor');
    if (!ed || !window.DOMPurify) return '';
    var clean = DOMPurify.sanitize(ed.innerHTML, { ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 'br', 'div', 'p', 'ul', 'ol', 'li', 'a', 'span'], ALLOWED_ATTR: ['href'], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i });
    if (!/<(b|strong|i|em|u|a|ul|ol|li)\b/i.test(clean)) return '';
    return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5">' + clean + '</div>' +
      (tail ? '<br><blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex;color:#555">' + esc(tail.trim()).replace(/\n/g, '<br>') + '</blockquote>' : '');
  }
  // Reads the files (and the original attachments of a forward) only when it is time to send.
  function gatherAttachments(list) {
    return Promise.all(list.map(function (a) {
      if (a.file) return fileB64(a.file).then(function (d) { return { name: a.name, type: a.type, data: d }; });
      if (a.remote) return getAttachment({ id: a.remote.mid }, a.remote.att).then(function (r) {
        if (!r || !r.ok) throw new Error('Could not get "' + a.name + '" from the original email.');
        return { name: a.name, type: a.type, data: String(r.data).replace(/\s/g, '') };
      });
      return null;
    })).then(function (all) { return all.filter(Boolean); });
  }
  function sendCompose() {
    var s = comp.s;
    comp.el.querySelectorAll('[data-addr-in]').forEach(function (i) { if (i.value.trim()) takeAddresses(i.dataset.addrIn, i); });
    var st = comp.el.querySelector('.cmp-status'), btn = comp.el.querySelector('[data-cmp-send]');
    var bad = s.to.concat(s.cc, s.bcc).filter(function (a) { return !EMAIL_RE.test(a); });
    var body = composeText();
    if (!s.to.length && !s.cc.length && !s.bcc.length) { st.textContent = 'Add at least one address in To.'; comp.el.querySelector('[data-addr-in="to"]').focus(); return; }
    if (bad.length) { st.textContent = 'Check this address: ' + bad[0]; return; }
    if (!body && !s.atts.length) { st.textContent = 'Write a message first.'; comp.el.querySelector('.cmp-editor').focus(); return; }
    var total = s.atts.reduce(function (n, a) { return n + (a.size || 0); }, 0);
    if (total > LIMIT) { st.textContent = 'Attachments are ' + fileSize(total) + '. Gmail allows up to 25 MB. Remove some and try again.'; return; }
    if (!api) { st.textContent = 'Demo mode: sign in to send.'; return; }
    var subject = (comp.el.querySelector('[data-cmp-subj]').value || '').trim();
    if (!subject && !window.confirm('Send this without a subject?')) { comp.el.querySelector('[data-cmp-subj]').focus(); return; }
    var out = { to: s.to.join(', '), cc: s.cc.join(', '), bcc: s.bcc.join(', '), subject: subject, body: body + (s.tail || ''), html: composeHtml(s.tail) };
    if (s.kind === 'reply' || s.kind === 'replyall') { out.threadId = s.thread; out.inReplyTo = s.irt; out.references = s.refs; }
    var left = 5, me = comp, files = s.atts.slice();
    var who = s.to.concat(s.cc, s.bcc);
    btn.textContent = 'Undo (' + left + ')';
    st.textContent = 'Sending to ' + who.slice(0, 2).join(', ') + (who.length > 2 ? ' and ' + (who.length - 2) + ' more' : '') + '…';
    me.pending = setInterval(function () {
      left--;
      var b = me.el.querySelector('[data-cmp-send]');
      if (left > 0) { if (b) b.textContent = 'Undo (' + left + ')'; return; }
      clearInterval(me.pending); me.pending = null;
      if (b) { b.disabled = true; b.textContent = files.length ? 'Preparing files…' : 'Sending…'; }
      if (navigator.onLine === false) { failSend(me, new Error('You are offline. Your draft is saved on this device. Press Send when you are back online.')); return; }
      gatherAttachments(files).then(function (atts) {
        out.attachments = atts;
        var b3 = me.el.querySelector('[data-cmp-send]'); if (b3) b3.textContent = 'Sending…';
        return mailActions.send(out);
      }).then(function (r) {
        if (r && r.ok === false) throw new Error(r.error || 'failed');
        log('You sent "' + (out.subject || '(no subject)') + '" to ' + who.join(', ') + ' from Smart Mail' + (files.length ? ' with ' + files.length + ' attachment' + (files.length > 1 ? 's' : '') : '') + '.');
        dropDraft(me.key);
        if (comp === me) destroyCompose();
        refreshDraftTags();
        toast('Sent. It is in your Gmail Sent folder.');
      }).catch(function (err) { failSend(me, err); });
    }, 1000);
  }
  function failSend(me, err) {
    if (err && err.redirecting) return;
    var msg = (err && err.message) || 'try again';
    if (msg === 'Failed to fetch' || /NetworkError/i.test(msg)) msg = 'Could not reach Gmail. Check your internet. Your draft is saved on this device.';
    if (err && err.expired) msg = 'Your Google sign-in has expired. Your draft is saved: tap “Session expired” at the top, then press Send again.';
    if (comp !== me) { toast('Not sent: ' + msg); return; }
    saveDraft();
    var b2 = me.el.querySelector('[data-cmp-send]');
    if (b2) { b2.disabled = false; b2.textContent = 'Send'; }
    me.el.querySelector('.cmp-status').textContent = 'Not sent. ' + msg;
  }
  var menuEl = null, menuAnchor = null;
  function popMenu(anchor, html, label) {
    closeMenu();
    var m = document.createElement('div');
    m.className = 'menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', label);
    m.innerHTML = html;
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    m.style.position = 'fixed';
    m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left)) + 'px';
    m.style.top = (r.top - m.offsetHeight - 6 > 8 ? r.top - m.offsetHeight - 6 : r.bottom + 6) + 'px';
    var f = m.querySelector('button'); if (f) f.focus();
    menuEl = m; menuAnchor = anchor;
    return m;
  }
  function closeMenu(refocus) { if (menuEl) { menuEl.remove(); menuEl = null; if (refocus && menuAnchor) menuAnchor.focus(); } }
  document.addEventListener('mousedown', function (e) { if (menuEl && !menuEl.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) closeMenu(); });
  document.addEventListener('keydown', function (e) {
    if (!menuEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var items = Array.prototype.slice.call(menuEl.querySelectorAll('button')), i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  });
  var EMOJI = ['😀', '😊', '🙂', '😉', '😂', '🙏', '👍', '👏', '🎉', '✅', '❤️', '🔥', '💡', '📌', '📅', '⏰', '📎', '✉️', '🤝', '😅', '🙌', '👋', '🤔', '😢'];
  document.addEventListener('click', function (e) {
    var mi = menuEl && e.target.closest('.menu button');
    if (mi) {
      if (mi.dataset.mailAct) { var mm = mail.find(function (x) { return x.id === parseRoute().id; }); closeMenu(); if (mm) mailMenuAction(mm, mi.dataset.mailAct); return; }
      if (!comp) { closeMenu(); return; }
      var ed = comp.el.querySelector('.cmp-editor');
      if (mi.dataset.fmt) { ed.focus(); document.execCommand(mi.dataset.fmt, false, null); }
      if (mi.dataset.emo) { ed.focus(); document.execCommand('insertText', false, mi.dataset.emo); }
      if (mi.dataset.refineHow) {
        var text = composeText();
        if (!text) { comp.el.querySelector('.cmp-status').textContent = 'Write something first, then refine it.'; closeMenu(); return; }
        var stt = comp.el.querySelector('.cmp-status'), label = mi.textContent;
        if (stt) stt.textContent = 'Writing a suggestion…';
        mailActions.refine(text, mi.dataset.refineHow).then(function (r) { if (!comp) return; comp.s.suggest = r.text; comp.s.suggestLabel = label; comp.s.suggestVia = r.via; comp.s.suggestWhy = SMAI.because(r); drawCompose(true); });
      }
      if (mi.dataset.tone) {
        var m0 = mail.find(function (x) { return x.id === comp.s.mid; });
        var stt2 = comp.el.querySelector('.cmp-status'), label2 = mi.textContent + ' reply';
        if (m0 && stt2) stt2.textContent = 'Writing a reply…';
        if (m0) mailActions.replyWithAI(m0, mi.dataset.tone).then(function (r) { if (!comp) return; comp.s.suggest = r.text; comp.s.suggestLabel = label2; comp.s.suggestVia = r.via; comp.s.suggestWhy = SMAI.because(r); drawCompose(true); });
      }
      closeMenu(); saveDraft(); return;
    }
    var el = comp && comp.el;
    if (!el || !el.contains(e.target)) return;
    var t = e.target;
    if (t.closest('[data-cmp-close]')) { closeCompose(); return; }
    if (t.closest('[data-cmp-discard]')) { if (confirmDiscard()) { dropDraft(comp.key); destroyCompose(); refreshDraftTags(); toast('Draft discarded'); } return; }
    if (t.closest('[data-cmp-min]')) { el.classList.toggle('min'); el.classList.remove('big'); return; }
    if (t.closest('[data-cmp-big]')) { el.classList.toggle('big'); el.classList.remove('min'); return; }
    if (t.closest('.cmp-head') && el.classList.contains('min')) { el.classList.remove('min'); return; }
    if (t.closest('[data-show-cc]')) { comp.showCc = true; drawCompose(true); el.querySelector('[data-addr-in="cc"]').focus(); return; }
    var del = t.closest('[data-addr-del]');
    if (del) { var p = del.dataset.addrDel.split('|'); comp.s[p[0]] = comp.s[p[0]].filter(function (a) { return a !== p.slice(1).join('|'); }); drawCompose(true); saveDraft(); return; }
    var ad = t.closest('[data-att-del]');
    if (ad) { comp.s.atts.splice(Number(ad.dataset.attDel), 1); drawCompose(true); saveDraft(); return; }
    if (t.closest('[data-cmp-send]')) {
      if (comp.pending) { clearInterval(comp.pending); comp.pending = null; t.closest('[data-cmp-send]').textContent = 'Send'; el.querySelector('.cmp-status').textContent = 'Not sent.'; return; }
      sendCompose(); return;
    }
    if (t.closest('[data-fmt-menu]')) {
      popMenu(t.closest('[data-fmt-menu]'), [['bold', 'bold', 'Bold'], ['italic', 'italic', 'Italic'], ['underline', 'underline', 'Underline'], ['insertUnorderedList', 'bullets', 'Bulleted list'], ['removeFormat', 'x', 'Clear formatting']].map(function (f) {
        return '<button type="button" role="menuitem" data-fmt="' + f[0] + '">' + icon(f[1]) + f[2] + '</button>';
      }).join(''), 'Formatting'); return;
    }
    if (t.closest('[data-refine]')) {
      var opts = [['improve', 'Improve'], ['shorter', 'Shorter'], ['friendly', 'Friendlier'], ['formal', 'More formal'], ['grammar', 'Fix grammar']].map(function (f) { return '<button type="button" role="menuitem" data-refine-how="' + f[0] + '">' + f[1] + '</button>'; }).join('');
      if (comp.s.mid && comp.s.kind !== 'forward') opts = '<div class="menu-label">Reply with AI</div>' + [['short', 'Short'], ['polite', 'Polite'], ['detailed', 'Detailed']].map(function (f) { return '<button type="button" role="menuitem" data-tone="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '<div class="menu-label">Refine</div>' + opts;
      popMenu(t.closest('[data-refine]'), opts, 'Refine with AI'); return;
    }
    if (t.closest('[data-emoji]')) { popMenu(t.closest('[data-emoji]'), '<div class="emoji-grid">' + EMOJI.map(function (x) { return '<button type="button" role="menuitem" data-emo="' + x + '" aria-label="' + x + '">' + x + '</button>'; }).join('') + '</div>', 'Emoji'); return; }
    if (t.closest('[data-attach]')) { el.querySelector('[data-file-in]').click(); return; }
    if (t.closest('[data-ins-image]')) { el.querySelector('[data-img-in]').click(); return; }
    if (t.closest('[data-ins-link]')) {
      var sel = window.getSelection(), range = sel.rangeCount ? sel.getRangeAt(0) : null;
      var url = window.prompt('Link address (https://…)', 'https://');
      var safe = url && SMText.safeUrl(url.trim());
      if (!safe) { if (url) toast('Only https, http and mailto links are allowed.'); return; }
      var ed2 = el.querySelector('.cmp-editor'); ed2.focus();
      if (range && ed2.contains(range.startContainer)) { sel.removeAllRanges(); sel.addRange(range); }
      if (range && !range.collapsed && ed2.contains(range.startContainer)) document.execCommand('createLink', false, safe);
      else document.execCommand('insertHTML', false, '<a href="' + esc(safe) + '">' + esc(safe) + '</a>&nbsp;');
      saveDraft(); return;
    }
    if (t.closest('[data-sg-accept]')) { var e2 = el.querySelector('.cmp-editor'); comp.s.prev = e2.innerHTML; e2.innerText = comp.s.suggest; comp.s.suggest = null; drawCompose(true); saveDraft(); return; }
    if (t.closest('[data-sg-undo]')) { comp.s.suggest = null; drawCompose(true); return; }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('[data-stats-pref]')) {
      if (e.target.checked) localStorage.removeItem('sm-nostats'); else localStorage.setItem('sm-nostats', '1');
      toast(e.target.checked ? 'Usage counts are on' : 'Usage counts are off');
      return;
    }
    if (e.target.matches && e.target.matches('[data-report-pref]')) {
      if (e.target.checked) localStorage.removeItem('sm-noreport'); else localStorage.setItem('sm-noreport', '1');
      toast(e.target.checked ? 'Crash reports are on' : 'Crash reports are off');
      return;
    }
    var ap = e.target.closest && e.target.closest('[data-ai-pref]');
    if (ap) {
      var pref = ap.dataset.aiPref;
      if (pref === 'writing') SMAI.setWriting(ap.checked); else if (pref === 'search') SMAI.setSearch(ap.checked); else SMAI.setSummary(ap.checked);
      toast({ writing: ap.checked ? 'AI writing help is on' : 'AI writing help is off', search: ap.checked ? 'Smart search is on' : 'Smart search is off. Ask uses your words on this device only.',
        summary: ap.checked ? 'AI summary button is on' : 'AI summary button is off' }[pref] || '');
      return;
    }
    if (!comp || !comp.el.contains(e.target)) return;
    if (e.target.matches('[data-file-in],[data-img-in]')) {
      Array.prototype.forEach.call(e.target.files || [], function (f) { comp.s.atts.push({ name: f.name, size: f.size, type: f.type, image: /^image\//.test(f.type), file: f }); });
      e.target.value = '';
      comp.note = '';
      drawCompose(true);
      saveDraft();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!comp || !comp.el.contains(e.target)) return;
    var i = e.target.closest('[data-addr-in]');
    if (i && (e.key === 'Enter' || e.key === ',' || e.key === ';' || (e.key === 'Tab' && !e.shiftKey)) && i.value.trim()) { e.preventDefault(); takeAddresses(i.dataset.addrIn, i, true); }
    else if (i && e.key === 'Backspace' && !i.value && comp.s[i.dataset.addrIn].length) { comp.s[i.dataset.addrIn].pop(); drawCompose(true); comp.el.querySelector('[data-addr-in="' + i.dataset.addrIn + '"]').focus(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); var b = comp.el.querySelector('[data-cmp-send]'); if (b) b.click(); }
    if (e.key === 'Escape' && !menuEl && !dlg) { e.preventDefault(); closeCompose(); }
  });
  document.addEventListener('input', function (e) { if (comp && comp.el.contains(e.target)) { clearTimeout(comp.saveT); comp.saveT = setTimeout(saveDraft, 400); } });
  document.addEventListener('focusout', function (e) { if (comp && comp.el.contains(e.target) && e.target.matches('[data-addr-in]') && e.target.value.trim()) takeAddresses(e.target.dataset.addrIn, e.target); });
  // Keeps the compose window above the phone keyboard.
  if (window.visualViewport) visualViewport.addEventListener('resize', function () {
    if (!comp || innerWidth > 760) return;
    comp.el.style.height = visualViewport.height + 'px';
  });
  function openComposer(m, kind, body) { return openCompose(replyState(m, kind, body)); }
  function togglePin(m) { m.pinned = !m.pinned; saveFlags(m); syncFlag(m, 'pinned'); }
  function mailMenuAction(m, a) {
    if (a === 'unread') { m.read = false; saveFlags(m); syncFlag(m, 'read'); toast('Marked as unread'); history.back(); }
    if (a === 'pin') { togglePin(m); toast(m.pinned ? 'Pinned. Find it under Pinned.' : 'Unpinned'); renderNav(parseRoute()); var pb = $('.rd-tools [data-act="pin"]'); if (pb) pb.setAttribute('aria-pressed', String(!!m.pinned)); }
    if (a === 'gmail') window.open(gmailLink(m), '_blank', 'noopener,noreferrer');
    if (a === 'cal') addFromMail(m);
    if (a === 'move') moveDialog(m.id);
    if (a === 'junk') moveDialog(m.id, 'else');
  }

  // Lines written before the names changed (or by the owner's script) still have the old category names.
  function shownNames(text) {
    var now = { 'Exams & Academics': 'Courses', 'Personal': 'People', 'OTPs & Codes': 'OTPs & passwords', 'Other': 'Everything else' };
    return String(text || '').replace(/^(You moved ".*" from )(Exams & Academics|Personal|OTPs & Codes|Other)( to )/, function (all, a, b, c) { return a + now[b] + c; })
      .replace(/^((?:You moved ".*" from .+ to |Sorted ".*" (?:from \S+ )?into ))(Exams & Academics|Personal|OTPs & Codes|Other)(?=[ ,.(])/, function (all, a, b) { return a + now[b]; });
  }
  function viewActivity() {
    var rows = activity.map(function (a) {
      return '<li><time datetime="' + esc(a.at) + '">' + esc(ago(a.at)) + '</time><span>' + esc(shownNames(a.text)) + '</span></li>';
    }).join('');
    return '<div class="page page-in"><a class="back-link" href="#/more">' + icon('left') + 'More</a><h1 class="pg-title" style="margin-bottom:12px">Activity log</h1>' +
      '<p class="hint">Every sort, move and correction, newest first.</p>' +
      '<div class="card card-pad"><ul class="log">' + (rows || '<li>No activity yet.</li>') + '</ul></div></div>';
  }

  function viewMore() {
    var c = counts();
    function row(href, ic, label, sub) {
      return '<li><a class="simple-row" href="' + href + '" style="font-weight:500"><span class="row" style="gap:12px;flex-wrap:nowrap">' + icon(ic) + '<span><strong style="display:block;font-weight:600">' + label + '</strong><span class="hint">' + sub + '</span></span></span>' + icon('chevR') + '</a></li>';
    }
    return '<div class="page page-in"><div class="m-brand">' + icon('mail') + 'Smart Mail</div><h1 class="pg-title" style="margin-bottom:18px">More</h1>' +
      '<ul class="mlist">' + row('#/pinned', 'pin', 'Pinned', c.pinned ? c.pinned + ' email' + (c.pinned > 1 ? 's' : '') : 'Emails you pin stay here') + '</ul>' +
      '<p class="group-label">Categories</p><ul class="mlist stagger">' + CAT_ORDER.filter(function (k) { return !navHidden(k); }).map(function (k) {
        return row('#/c/' + k, CATS[k].icon, CATS[k].name, emails(c.total[k]) + ' · ' + c.unread[k] + ' unread');
      }).join('') + '</ul>' +
      '<p class="group-label">App</p><ul class="mlist">' +
        '<li><button class="simple-row" type="button" data-compose-more style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('pencil') + '<strong style="font-weight:600">Compose</strong></span>' + icon('chevR') + '</button></li>' +
        '<li><button class="simple-row" type="button" data-customize style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('sliders') + '<strong style="font-weight:600">Customize sidebar and theme</strong></span>' + icon('chevR') + '</button></li>' +
        row('#/activity', 'list', 'Activity log', 'What was sorted where, and why') +
        (serverState.admin ? row('#/members', 'shield', 'Admin', 'Members and announcements') : '') +
        row('#/settings', 'gear', 'Settings', 'Account, mail, appearance, AI and privacy') +
        row('#/help', 'help', 'Help', 'How to use Smart Mail') +
        '<li><button class="simple-row" type="button" data-invite style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('send') + '<strong style="font-weight:600">Invite a classmate</strong></span>' + icon('chevR') + '</button></li>' +
      '</ul></div>';
  }


  // ---------- Calendar ----------
  var calView = { mode: 'month', anchor: dayStart(Date.now()), filter: 'all' };
  var calFocusDay = null;
  function monthStart(t) { var d = new Date(t); d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStart(t) { var d = new Date(dayStart(t)); var wd = (d.getDay() + 6) % 7; return d.getTime() - wd * 864e5; } // Monday first
  function evChip(o) {
    var time = o.allDay ? 'All day' : clockTime(o.at);
    return '<span class="cal-ev' + (o.done ? ' done' : '') + '" title="' + esc(o.title) + '" style="--mk:' + typeMark(o.kind) + '"><span class="mk"></span>' + icon(TYPE_ICON[o.kind] || 'clock') +
      '<span style="min-width:0"><b>' + esc(o.title) + '</b><small>' + esc(time) + '</small></span></span>';
  }
  function passFilter(o) { return calView.filter === 'all' || o.kind === calView.filter || (calView.filter === 'mine' && !!o.c); }
  // The items between two days, a heading for each day.
  function agendaRows(from, to) {
    var byDay = {}, year = new Date().getFullYear();
    occurrences(from, to).filter(passFilter).forEach(function (o) { var k = dayStart(o.at); (byDay[k] = byDay[k] || []).push(o); });
    return Object.keys(byDay).map(function (k) {
      return '<p class="ag-day">' + new Date(Number(k)).toLocaleDateString(undefined, Object.assign({ weekday: 'short', day: 'numeric', month: 'short' }, new Date(Number(k)).getFullYear() === year ? {} : { year: 'numeric' })) + '</p>' + byDay[k].map(function (o) {
        return '<div class="ag-item' + (o.done ? ' done' : '') + '" style="--mk:' + typeMark(o.kind) + '"><span class="mk"></span><div class="ag-main">' +
          (o.m ? '<a href="#/mail/' + esc(o.m.id) + '" style="color:inherit;text-decoration:none"><b>' + esc(o.title) + '</b></a>' : '<b>' + esc(o.title) + '</b>') +
          '<small>' + TYPE_LABEL[o.kind] + ' · ' + (o.allDay ? 'All day' : clockTime(o.at)) + (o.c && o.c.repeat && o.c.repeat !== 'none' ? ' · repeats ' + o.c.repeat : '') + '</small>' +
          '<div class="ag-acts"><button class="btn" type="button" data-cal-done="' + esc(o.id) + '" data-cal-at="' + esc(o.at) + '">' + (o.done ? 'Undo done' : 'Done') + '</button>' +
          '<button class="btn" type="button" data-remind="' + esc(o.id) + '">Remind me…</button>' +
          (o.c ? '<button class="btn" type="button" data-cal-open="' + esc(o.id) + '">Edit</button><button class="btn danger" type="button" data-cal-del="' + esc(o.id) + '">Delete</button>' : '') +
          '</div></div></div>';
      }).join('');
    }).join('');
  }
  function viewCalendar() {
    var now = Date.now(), html = '';
    var title, cells = '';
    if (calView.mode === 'month') {
      var ms = monthStart(calView.anchor), gs = weekStart(ms), occ = occurrences(gs, gs + 42 * 864e5).filter(passFilter);
      title = new Date(ms).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      var weeks = (weekStart(new Date(new Date(ms).getFullYear(), new Date(ms).getMonth() + 1, 0).getTime()) - gs) / (7 * 864e5) + 1;
      for (var i = 0; i < Math.round(weeks) * 7; i++) {
        var ds = dayStart(gs + i * 864e5 + 3 * 3600e3), d = new Date(ds);
        var items = occ.filter(function (o) { return dayStart(o.at) === ds; });
        cells += '<button class="cal-cell' + (d.getMonth() !== new Date(ms).getMonth() ? ' out' : '') + (ds === dayStart(now) ? ' today' : '') + '" type="button" data-cal-day="' + ds + '"' +
          ' tabindex="' + (ds === (calFocusDay || dayStart(now)) || (!calFocusDay && i === 0 && dayStart(now) < gs) ? '0' : '-1') + '"' +
          '><span class="sr-only">' + d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (items.length ? ', ' + items.length + ' item' + (items.length > 1 ? 's' : '') + ':' : ', nothing planned') + '</span>' +
          '<span class="n" aria-hidden="true">' + d.getDate() + '</span>' + items.slice(0, 2).map(evChip).join('') + (items.length > 2 ? '<span class="cal-more">+' + (items.length - 2) + ' more</span>' : '') + '</button>';
      }
      html = '<div class="cal-wd month" aria-hidden="true">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
        '<div class="cal-grid month" role="group" aria-label="' + esc(title) + '" data-swipe>' + cells + '</div>';
    } else {
      var ws = weekStart(calView.anchor), occW = occurrences(ws, ws + 7 * 864e5).filter(passFilter);
      title = 'Week of ' + new Date(ws).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
      for (var j = 0; j < 7; j++) {
        var dsw = dayStart(ws + j * 864e5 + 3 * 3600e3), dw = new Date(dsw);
        var its = occW.filter(function (o) { return dayStart(o.at) === dsw; });
        cells += '<button class="card week-col' + (dsw === dayStart(now) ? ' today' : '') + '" type="button" data-cal-day="' + dsw + '"><span class="sr-only">' + dw.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + its.length + ' item' + (its.length === 1 ? '' : 's') + ':</span>' +
          '<span class="wh" aria-hidden="true">' + dw.toLocaleDateString(undefined, { weekday: 'short' }) + '<strong>' + dw.getDate() + '</strong></span>' + its.map(evChip).join('') + '</button>';
      }
      html = '<div class="week-grid" data-swipe>' + cells + '</div>';
    }
    // The agenda lists the month (or week) in the title. For the one you are in: what is still ahead (at least
    // the next 14 days), with its earlier days folded away. On a phone this list is the calendar.
    var today = dayStart(now), from = calView.mode === 'month' ? monthStart(calView.anchor) : weekStart(calView.anchor);
    var to = new Date(from);
    if (calView.mode === 'month') to.setMonth(to.getMonth() + 1); else to.setDate(to.getDate() + 7);
    to = to.getTime();
    var here = from <= today && today < to, soon = new Date(today);
    soon.setDate(soon.getDate() + 14);
    var note = here ? (to > soon.getTime() ? 'From today' : 'Next 14 days') : title;
    var agendaHtml = agendaRows(here ? today : from, here ? Math.max(to, soon.getTime()) : to), earlier = here ? agendaRows(from, today) : '';
    if (earlier) earlier = '<details class="ag-past"><summary>Earlier this ' + calView.mode + '</summary>' + earlier + '</details>';
    var un = unscheduled();
    var filters = [['all', 'All'], ['event', 'Events'], ['deadline', 'Deadlines'], ['reminder', 'Reminders'], ['task', 'Tasks'], ['mine', 'Added by me']];
    return '<div class="page page-in"><div class="cal-head"><div><div class="m-brand">' + icon('mail') + 'Smart Mail</div><h1 class="pg-title">' + esc(title) + '</h1></div>' +
      '<div class="row"><button class="icon-btn" type="button" data-cal-nav="-1" aria-label="Previous ' + calView.mode + '">' + icon('left') + '</button>' +
      '<button class="btn" type="button" data-cal-today>Today</button>' +
      '<button class="icon-btn" type="button" data-cal-nav="1" aria-label="Next ' + calView.mode + '">' + icon('right') + '</button>' +
      '<div class="seg views" role="group" aria-label="View"><button type="button" data-cal-mode="month" aria-pressed="' + (calView.mode === 'month') + '">Month</button><button type="button" data-cal-mode="week" aria-pressed="' + (calView.mode === 'week') + '">Week</button></div>' +
      '<button class="btn accent" type="button" id="cal-new" data-cal-new>' + icon('plus') + 'New</button></div></div>' +
      stripHtml() + html +
      '<section class="card agenda" aria-labelledby="h-ag"><h2 id="h-ag">Agenda <small>' + esc(note) + '</small></h2><div class="row" role="group" aria-label="Show" style="margin:6px 0 4px">' +
        filters.map(function (f) { return '<button class="chip-f" type="button" data-cal-filter="' + f[0] + '" aria-pressed="' + (calView.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        (agendaHtml || '<p class="hint">Nothing planned ' + (here ? 'in the next 14 days' : calView.mode === 'month' ? 'in ' + esc(title) : 'in this week') + '.</p>') + earlier + '</section>' +
      '<section class="card unsched" aria-labelledby="h-un"><h2 id="h-un">Unscheduled (' + un.length + ') <small>No date in the mail</small></h2>' +
        (un.length ? '<div class="unsched-grid">' + un.slice(0, 12).map(function (m) {
          return '<div class="unsched-item"><a href="#/mail/' + esc(m.id) + '">' + esc(shortTitle(m.subject)) + '</a><button class="icon-btn bare" type="button" data-cal-schedule="' + esc(m.id) + '" aria-label="Add a date for ' + esc(shortTitle(m.subject)) + '" title="Add a date">' + icon('plus') + '</button></div>';
        }).join('') + '</div>' : '<p class="hint">Every mail that needs you has a date.</p>') + '</section>' +
      '<button class="fab" type="button" data-cal-new aria-label="New calendar item">' + icon('plus') + '</button></div>';
  }
  // The items on one day (mail dates and your own items), with Done, edit and delete.
  function dayList(ds) {
    var items = occurrences(ds, ds + 864e5);
    return items.length ? '<div class="dlg-list" style="margin-bottom:14px">' + items.map(function (o) {
      return '<div class="dlg-item" style="--mk:' + typeMark(o.kind) + '"><span class="grow">' + (o.m ? '<a href="#/mail/' + esc(o.m.id) + '" data-dlg-close>' + esc(o.title) + '</a>' : esc(o.title)) +
        ' <span class="hint">· ' + TYPE_LABEL[o.kind] + ', ' + (o.allDay ? 'all day' : clockTime(o.at)) + '</span></span>' +
        '<button class="btn" type="button" data-cal-done="' + esc(o.id) + '" data-cal-at="' + esc(o.at) + '">' + (o.done ? 'Undo' : 'Done') + '</button>' +
        (o.c ? '<button class="icon-btn bare" type="button" data-cal-open="' + esc(o.id) + '" aria-label="Edit ' + esc(o.title) + '">' + icon('pencil') + '</button><button class="icon-btn bare" type="button" data-cal-del="' + esc(o.id) + '" aria-label="Delete ' + esc(o.title) + '">' + icon('trash') + '</button>' : '') + '</div>';
    }).join('') + '</div>' : '<p class="dlg-sub">Nothing planned.</p>';
  }
  function dayDialog(ds, anchor) {
    var d = new Date(ds);
    var box = openDialog('<h2>' + esc(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })) + ' ' + closeBtn() + '</h2>' +
      '<div data-day-list>' + dayList(ds) + '</div>' +
      itemForm({ start: new Date(ds + 9 * 3600e3).toISOString() }, true), { anchor: anchor, label: 'Day' });
    bindItemForm(box);
    // Done, edit and delete. The page's own click handler never sees a click in a dialog (dialogs are
    // outside #main), so the dialog handles them and redraws its list (what you typed below stays).
    box.addEventListener('click', function (e) {
      var x = e.target.closest('[data-cal-done],[data-cal-open],[data-cal-del]');
      if (!x || x.closest('[data-cal-form]')) return;
      if (x.hasAttribute('data-cal-open')) { editDialog(x.dataset.calOpen); return; }
      var done = x.hasAttribute('data-cal-done'), id = done ? x.dataset.calDone : x.dataset.calDel;
      if (!(done ? setDone(id, x.dataset.calAt) : removeItem(id))) return;
      render();
      box.querySelector('[data-day-list]').innerHTML = dayList(ds);
      var again = done && box.querySelector('[data-cal-done="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      var next = again || box.querySelector('[data-day-list] button, [data-cal-form] input');
      if (next) next.focus();
    });
  }
  function localInput(iso, dateOnly) {
    var d = new Date(iso), p = function (n) { return String(n).padStart(2, '0'); };
    var date = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    return dateOnly ? date : date + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function itemForm(c, quick) {
    var start = c.start || new Date(Date.now() + 3600e3).toISOString();
    var end = c.end || new Date(new Date(start).getTime() + 3600e3).toISOString();
    return '<form data-cal-form data-id="' + esc(c.id || '') + '" data-mail="' + esc(c.mailId || '') + '"><p class="pg-kicker" style="margin-bottom:10px">' + (c.id ? 'Edit' : quick ? 'Quick add' : 'New') + '</p><div class="form-grid">' +
      '<label class="field span2">Title<input name="title" required maxlength="120" value="' + esc(c.title || '') + '" placeholder="What is it?"' + (quick ? '' : ' autofocus') + '></label>' +
      '<label class="field">Type<select name="type">' + ['reminder', 'task', 'event', 'deadline'].map(function (t) { return '<option value="' + t + '"' + ((c.type || 'reminder') === t ? ' selected' : '') + '>' + TYPE_LABEL[t] + '</option>'; }).join('') + '</select></label>' +
      '<label class="check" style="align-self:end"><input type="checkbox" name="allDay"' + (c.allDay ? ' checked' : '') + '> All day</label>' +
      '<label class="field">Starts<input type="datetime-local" name="start" required value="' + localInput(start) + '"></label>' +
      '<label class="field">Ends<input type="datetime-local" name="end" value="' + localInput(end) + '"></label>' +
      '<label class="field">Repeat<select name="repeat">' + [['none', 'Does not repeat'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']].map(function (r) { return '<option value="' + r[0] + '"' + ((c.repeat || 'none') === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field">Remind me<select name="remind">' + [['', 'No reminder'], ['0', 'At the time'], ['15', '15 minutes before'], ['60', '1 hour before'], ['1440', '1 day before']].map(function (r) { return '<option value="' + r[0] + '"' + (String(c.remind == null ? '' : c.remind) === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="field span2">Notes<textarea name="notes" maxlength="1000" rows="2">' + esc(c.notes || '') + '</textarea></label>' +
      '</div><p class="hint">Reminders pop up while Smart Mail is open on this device' + (gcal.on ? ', and Google Calendar reminds you too' : '') + '.</p><p class="err-text" data-form-err role="alert"></p><div class="dlg-foot">' + (c.id ? '<button class="btn danger" type="button" data-cal-del="' + esc(c.id) + '">Delete</button>' : '') +
      '<button class="btn ink" type="submit">' + (c.id ? 'Save' : 'Add') + '</button></div></form>';
  }
  // Says where a new item can be seen: Today shows the next 7 days, and a past date is only in the calendar.
  function addedWhere(c) {
    var today = dayStart(Date.now()), next = SMRemind.times(c, today, today + 7 * 864e5).length;
    if (next) return 'Added to your calendar and Today';
    if (new Date(c.start).getTime() < today && (!c.repeat || c.repeat === 'none')) return 'Added to your calendar on a past date, so it is not on Today';
    return 'Added to your calendar';
  }
  function bindItemForm(box) {
    box.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-cal-form]');
      if (!f) return;
      e.preventDefault();
      var title = f.title.value.trim(), st = new Date(f.start.value), en = f.end.value ? new Date(f.end.value) : null;
      var err = f.querySelector('[data-form-err]');
      if (!title) { err.textContent = 'Give it a title.'; f.title.focus(); return; }
      if (isNaN(st)) { err.textContent = 'Pick a start date and time.'; return; }
      if (en && en < st) { err.textContent = 'The end is before the start.'; return; }
      if (f.allDay.checked) st.setHours(0, 0, 0, 0);
      var id = f.dataset.id, item = id && calStore.find(function (x) { return x.id === id; });
      var data = { title: title, type: f.type.value, allDay: f.allDay.checked, start: st.toISOString(), end: en ? en.toISOString() : '', repeat: f.repeat.value, remind: f.remind.value === '' ? '' : Number(f.remind.value), notes: f.notes.value.trim().slice(0, 1000), mailId: f.dataset.mail || '' };
      if (item) { Object.assign(item, data); item.notified = false; delete item.notifiedFor; }
      else calStore.push(Object.assign({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), done: false }, data));
      if (data.remind !== '') askToNotify();
      saveCal(); closeDialog(); toast(item ? 'Saved' : addedWhere(data)); render();
    });
    // Delete inside Edit item (the page's own click handler never sees a click in a dialog).
    box.addEventListener('click', function (e) {
      var del = e.target.closest('[data-cal-form] [data-cal-del]');
      if (del) deleteItem(del.dataset.calDel);
    });
  }
  function editDialog(id) {
    var c = calStore.find(function (x) { return x.id === id; });
    if (!c) return;
    var box = openDialog('<h2>' + esc(c.title) + ' ' + closeBtn() + '</h2>' + itemForm(c), { label: 'Edit item' });
    bindItemForm(box);
  }
  function newDialog(preset) {
    var box = openDialog('<h2>New ' + closeBtn() + '</h2>' + itemForm(preset || {}), { label: 'New calendar item' });
    bindItemForm(box);
  }
  // Deletes one of your items (after asking). True if it was deleted.
  function removeItem(id) {
    var c = calStore.find(function (x) { return x.id === id; });
    var repeats = c && c.repeat && c.repeat !== 'none';
    if (!c || !window.confirm(repeats ? '"' + c.title + '" repeats ' + c.repeat + '. This deletes every one of them, not only this day. Delete them all?' : 'Delete "' + c.title + '"?')) return false;
    calStore = calStore.filter(function (x) { return x.id !== id; });
    saveCal(); toast('Deleted');
    return true;
  }
  function deleteItem(id) { if (removeItem(id)) { closeDialog(); render(); } }
  // Marks a mail date or one of your items done (or not done again). True if it changed.
  function setDone(id, at) {
    var it = findItem(id);
    if (!it) return false;
    if (it.m) { if (doneMap[id]) delete doneMap[id]; else doneMap[id] = Date.now(); store.set('sm-done', doneMap); }
    else { var t = new Date(at || it.c.start).getTime(); SMRemind.setDoneAt(it.c, t, !SMRemind.doneAt(it.c, t), Date.now()); saveCal(); }
    return true;
  }
  function toggleDone(id, at) { if (setDone(id, at)) { closeDialog(); render(); } }
  // Add to calendar from an email: suggests a date only when the mail has a clear future date.
  function addFromMail(m) {
    var future = m.deadline && new Date(m.deadline).getTime() > Date.now();
    newDialog({ title: shortTitle(m.subject), type: future ? kindOf(m) : 'reminder', start: future ? m.deadline : new Date(dayStart(Date.now()) + 864e5 + 9 * 3600e3).toISOString(), mailId: m.id, notes: 'From ' + (m.fromName || m.from) });
    if (!future) toast('No clear date in this mail. Pick one.');
  }
  // Swipe left or right on the calendar to change month (phones).
  var swipe = null;
  document.addEventListener('touchstart', function (e) { var g = e.target.closest('[data-swipe]'); swipe = g && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!swipe) return;
    var dx = e.changedTouches[0].clientX - swipe.x, dy = e.changedTouches[0].clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) calShift(dx < 0 ? 1 : -1);
  }, { passive: true });
  function calShift(n) {
    if (calView.mode === 'month') { var d = new Date(monthStart(calView.anchor)); d.setMonth(d.getMonth() + n); calView.anchor = d.getTime(); }
    else calView.anchor += n * 7 * 864e5;
    render();
  }

  // ---------- Settings (E8): five short groups, with a row of jump buttons at the top ----------
  // Every setting is still here. The long privacy list is folded under its three main points.
  var SET_GROUPS = [['g-account', 'Account'], ['g-mail', 'Mail'], ['g-look', 'Appearance'], ['g-ai', 'AI & privacy'], ['g-about', 'About']];
  function setGroup(i, cards) {
    var g = SET_GROUPS[i];
    return '<section class="set-group" aria-labelledby="' + g[0] + '"><h2 class="set-group-h" id="' + g[0] + '" tabindex="-1">' + esc(g[1]) + '</h2>' + cards + '</section>';
  }
  function setJump() {
    return '<nav class="set-jump" aria-label="Settings sections">' + SET_GROUPS.map(function (g) {
      return '<button class="chip-f" type="button" data-set-jump="' + g[0] + '">' + esc(g[1]) + '</button>';
    }).join('') + '</nav>';
  }
  function setAbout() {
    return '<section class="card set-sec" aria-labelledby="h-about"><h3 class="set-title" id="h-about">About Smart Mail</h3>' +
        '<p>Smart Mail sorts your Gmail into six calm categories and shows what needs you today, what is coming up, and what can wait. It works with SRM accounts (…@srmap.edu.in).</p>' +
        '<div class="actions">' + inviteButton('btn') + '</div>' +
        '<p class="pg-kicker" style="margin-top:18px">Made by</p><div class="makers">' +
          '<div class="maker"><span class="initials" aria-hidden="true">AV</span><div><strong>Ashish Vegesna</strong><span>Maker</span></div></div>' +
          '<div class="maker"><span class="initials" aria-hidden="true">PA</span><div><strong>Parthiv Atthuluri</strong><span>Maker</span></div></div>' +
        '</div>' + legalLinks('set-legal') + '</section>';
  }
  function setLook() {
    return '<section class="card set-sec" aria-labelledby="h-look"><h3 class="set-title" id="h-look">Theme, sidebar and mail list</h3>' +
        '<div class="theme-cards" style="max-width:420px">' + ['paper', 'slate', 'quiet'].map(function (t) {
          return '<button class="theme-card" type="button" data-theme-pick="' + t + '" aria-pressed="' + (themeMode === t) + '"><i style="background:' + { paper: '#FFFFFF', slate: '#C9D3DE', quiet: '#1A1918' }[t] + '"></i>' + THEME_NAME[t] + '</button>';
        }).join('') + '</div>' +
        '<div class="row"><button class="btn" type="button" data-theme-pick="auto" aria-pressed="' + (themeMode === 'auto') + '">Auto (follow my device)</button>' +
        '<button class="btn" type="button" data-customize>' + icon('sliders') + 'Customize sidebar…</button></div>' +
        '<div class="row set-density" role="group" aria-labelledby="dens-l"><span id="dens-l">Mail list</span>' + [['comfortable', 'Comfortable'], ['compact', 'Compact']].map(function (d) {
          return '<button class="btn" type="button" data-density-pick="' + d[0] + '" aria-pressed="' + (density === d[0]) + '">' + d[1] + '</button>';
        }).join('') + '</div></section>';
  }
  function setProfile() {
    var p = profile(), me = SMme();
    return '<section class="card set-sec" aria-labelledby="h-prof"><h3 class="set-title" id="h-prof">Profile</h3>' +
        '<form data-profile-form class="form-grid" style="max-width:560px">' +
          '<label class="field">Name<input name="name" maxlength="60" value="' + esc(p.name || '') + '" placeholder="Your name" autocomplete="name"></label>' +
          '<label class="field">Year<input name="year" maxlength="20" value="' + esc(p.year || '') + '" placeholder="For example: First year"></label>' +
          '<p class="hint span2" style="margin:0">Signed in as ' + esc(me || 'nobody (sample mail)') + '. The year is shown under your name only when you set it, or when Smart Mail is sure. Type your own to change it.</p>' +
          yearSettings() +
          '<div class="row span2"><button class="btn ink" type="submit">Save profile</button>' + (yearShown() ? '<button class="btn" type="button" data-setting="year-clear">Clear year</button>' : '') + '</div>' +
        '</form></section>';
  }
  function setAi() {
    return '<section class="card set-sec" aria-labelledby="h-ai"><h3 class="set-title" id="h-ai">AI help</h3>' +
      '<p class="hint" style="margin:0 0 4px">Nothing goes to the AI in the background, only when you search or tap a button.</p>' +
      '<label class="switch-row"><span><strong>Smart search on Ask</strong><small>On by default. Only the words you type in the Ask box go to the AI, so it understands what you mean, like “deadlines next Friday” or “mails from faculty”. Your emails, the results and attachments are never sent. When this is off, Ask searches with your words on this device only.</small></span>' +
        '<input type="checkbox" role="switch" data-ai-pref="search"' + (SMAI.searchOn() ? ' checked' : '') + '><i aria-hidden="true"></i></label>' +
      '<label class="switch-row"><span><strong>Let Smart Mail’s AI help me write</strong><small>For Refine with AI and Reply with AI. If this is off, only your browser’s own AI (which stays on this device) or a basic rewrite on this device is used.</small></span>' +
        '<input type="checkbox" role="switch" data-ai-pref="writing"' + (SMAI.writingOn() ? ' checked' : '') + '><i aria-hidden="true"></i></label>' +
      '<label class="switch-row"><span><strong>AI summary on Ask results</strong><small>Off by default. Adds a button on the Ask page. When you tap it, the first part of up to 6 matching emails goes to the AI to write a short summary.</small></span>' +
        '<input type="checkbox" role="switch" data-ai-pref="summary"' + (SMAI.summaryOn() ? ' checked' : '') + '><i aria-hidden="true"></i></label>' +
      '</section>';
  }
  function setPrivacy() {
    return '<section class="card set-sec" aria-labelledby="h-priv"><h3 class="set-title" id="h-priv">Privacy</h3>' +
      '<ul class="set-points">' +
        '<li>Smart Mail sorts new mail by itself: it adds a Smart Mail/… label, and Junk is moved out of your inbox (archived, never deleted). It never sends mail by itself.</li>' +
        '<li>The AI gets something only when you search or tap a button. Codes are hidden first, and attachments and OTP mail are never sent.</li>' +
        '<li>Admins see only names, emails, join and last-active dates and the sign-in history, never anyone’s mail.</li>' +
      '</ul>' +
      '<label class="switch-row"><span><strong>Send crash reports</strong><small>If Smart Mail breaks, it sends the error type, the line in our code, the screen name and your browser name. Never your mail, addresses, subjects or keys, and not who you are.</small></span>' +
        '<input type="checkbox" role="switch" data-report-pref' + (localStorage.getItem('sm-noreport') === '1' ? '' : ' checked') + '><i aria-hidden="true"></i></label>' +
      '<label class="switch-row"><span><strong>Share usage counts</strong><small>Once a day, three numbers: deadlines found in new mail, corrections you made and reminders shown. Never which ones, and saved without your name or email. It shows the admin whether Smart Mail helps.</small></span>' +
        '<input type="checkbox" role="switch" data-stats-pref' + (localStorage.getItem('sm-nostats') === '1' ? '' : ' checked') + '><i aria-hidden="true"></i></label>' +
      '<details class="set-more"><summary>Full privacy details</summary><ul>' +
        '<li>Smart Mail reads your mail and sorts it by itself: each email it sorts gets a Smart Mail/… label (a Gmail label), and Junk is archived out of your inbox, never deleted (Move to… puts it back). ' + (api && !api.google ? 'With your private link, this runs every minute, even when the app is closed.' : 'With Google sign-in, this runs while the app is open: first your newest mail from the last 30 days (up to 400), then each new email.') + ' Everything else happens only when you act: opening an email marks it read, and a star, read or unread, Move to… or Send change only what you choose. It never sends by itself and never deletes mail.</li>' +
        '<li>Your mail stays in your Google account. A copy of your mail list, your calendar items, reminders, done and skipped items, course edits, drafts and settings are kept only on this device.</li>' +
        (api && !api.google ? '<li>Because you use a private link, a Google Sheet called “Smart Mail - Data” in your own Google Drive also keeps a list of your newest mail (sender, subject, a short preview and the category), an activity log and your sorting fixes. Only you can open it.</li>' : '') +
        '<li>' + (api && !api.google ? 'No other server stores your mail.' : 'No server stores your mail.') + ' The members list keeps only your name, email, when you joined and when you were last active, and a sign-in history keeps the time and device type (like “Windows Chrome”) of each sign-in. Admins never see your mail.</li>' +
        '<li>Ask Smart Mail on Today searches the mail kept on this device. With Smart search on, only the words you type in the Ask box go to the AI, so it understands what you mean. Your emails, the results and attachments are never sent.</li>' +
        '<li>The AI service is run by the Smart Mail owner. It uses Anthropic (Claude) or Groq’s open models, depending on what the owner set up. Nothing is sent in the background: only when you tap a button, and the AI never sends mail.</li>' +
        '<li>Smart search sends only the words you type in the Ask box. Refine with AI sends your draft, up to 4,000 characters. Reply with AI sends the one email you reply to (sender, subject and up to 3,000 characters of it), your notes and your first name. The AI summary sends your search words and up to 6 matching emails, 600 characters of each. The Mail Assistant sends your question, your name and email address, the last 12 messages of the chat, its saved notes (memory) and up to 12 matching emails: the first 5 up to 3,500 characters each, the rest up to 700 characters. Codes are hidden first. Attachments and OTP mail are never sent. Junk and Possible scams are left out unless you ask about junk, spam or scams, or are reading such an email.</li>' +
        '<li>One-click unsubscribe, only after you confirm, makes the Smart Mail server send one request to the sender’s own unsubscribe address from their mail. Nothing else about you is sent, and members’ unsubscribes are not saved on the server.</li>' +
        '<li>Your year of study is worked out on this device from your sign-in address and the mail list you already have. Nothing is sent.</li>' +
        '<li>Google Calendar sync (off unless you turn it on): your browser puts your dates into a calendar called “Smart Mail” in your own Google Calendar. An event has the subject, date, sender’s name, reminders and a link back, never the email’s text. Smart Mail can only see and change that one calendar.</li>' +
        '<li>Admins see only each member’s name, email, join date, last active time and sign-in history. They never see anyone’s mail. What admins do (blocking, removing, promoting people, and posting messages) is written to a log that admins can read.</li>' +
      '</ul></details></section>';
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
        try {
          var tx = req.result.transaction('kv', mode);
          var out = fn(tx.objectStore('kv'));
          tx.oncomplete = function () { resolve(out && out.result); };
          tx.onerror = tx.onabort = function () { resolve(null); };
        } catch (e) { resolve(null); } // a value the browser cannot store
      };
    });
  }
  function idbSet(key, value) { return idb('readwrite', function (s) { s.put(value, key); }); }
  // Draft files. In test mode they stay in this tab's memory, like everything else test mode keeps.
  var tabFiles = {};
  function testTab() { try { return sessionStorage.getItem('sm-tester') === '1'; } catch (e) { return false; } }
  function idbGet(key) { return testTab() ? Promise.resolve(tabFiles[key]) : idb('readonly', function (s) { return s.get(key); }); }
  function idbPut(key, value) {
    if (testTab()) { tabFiles[key] = value; return Promise.resolve(true); }
    return idb('readwrite', function (s) { return s.put(value, key); }).then(function (k) { return k === key; });
  }
  function idbDel(key) { if (testTab()) { delete tabFiles[key]; return Promise.resolve(true); } return idb('readwrite', function (s) { s.delete(key); }); }
  function idbClear() { return idb('readwrite', function (s) { s.clear(); }); }
  // Signing out forgets everything Smart Mail kept on this device except the look (app/device.js), and the IndexedDB copy.
  function forgetDevice() {
    try { if (window.SMDevice) { SMDevice.forget(localStorage); SMDevice.forget(sessionStorage); } } catch (e) { /* still clear the rest */ }
    return idbClear();
  }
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
  // The background worker, if one is running. Never navigator.serviceWorker.ready: it waits forever when no
  // worker is registered (a private window, a blocked worker), and that hung Sign out.
  function swReg(ms) {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistration) return Promise.resolve(null);
    return SMSignOut.withTimeout(function () { return navigator.serviceWorker.getRegistration(); }, ms || 3000, null);
  }
  function currentSub() {
    if (pushSupport() !== 'ok') return Promise.resolve(null);
    return swReg().then(function (reg) {
      return reg && reg.pushManager ? SMSignOut.withTimeout(function () { return reg.pushManager.getSubscription(); }, 3000, null) : null;
    });
  }
  function enablePush() {
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser or phone settings, then try again.');
      return callApi({ action: 'vapidKey' });
    }).then(function (r) {
      return swReg(5000).then(function (reg) {
        if (!reg || !reg.pushManager) throw new Error('The app is still getting ready on this device. Reload the page, then try again.');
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
      '<input type="checkbox" role="switch" data-notify="' + key + '"' + (on ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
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

    var notifyCard = '<section class="card set-sec" aria-labelledby="h-notify"><h3 class="set-title" id="h-notify">Notifications</h3>' + pushBlock +
        (api && !api.google ? '<div class="switches">' +
          toggle('academics', n.academics, 'Courses', 'Classroom and course mail') +
          toggle('opportunities', n.opportunities, 'Opportunities', 'Hackathons, internships, events') +
          toggle('personal', n.personal !== false, 'People', 'Mail from friends, classmates and teachers') +
          toggle('otp', n.otp, 'OTPs & passwords', 'Says "New OTP from …", never the code') +
          toggle('other', n.other, 'Everything else', 'Newsletters and the rest (off by default)') +
          toggle('digest', n.digest, '8 PM daily digest', 'A short summary of your day at 8 PM') +
        '</div>' : '') +
        '<div class="switches"><label class="switch-row"><span><strong>Morning summary</strong><small>After 7 AM: what is due today, tomorrow and this week. Made on this device; shows while Smart Mail is open.</small></span>' +
          '<input type="checkbox" role="switch" data-digest-am' + (localStorage.getItem('sm-digest-am') === '1' ? ' checked' : '') + '><i aria-hidden="true"></i></label></div>' +
        (api && !api.google ? '<p class="hint">' + (serverState.devices || 0) + ' device' + (serverState.devices === 1 ? '' : 's') + ' getting notifications.</p>' : '') +
      '</section>';
    var sortCard = '<section class="card set-sec" aria-labelledby="h-sort"><h3 class="set-title" id="h-sort">Sorting</h3>' +
        (api && api.google ? '<p class="status-line ok">● New mail shows within about 5 seconds while Smart Mail is open.</p>' +
          '<div class="actions"><button class="btn" type="button" data-setting="check">Check mail now</button></div>' :
        api ? '<p class="status-line ' + (serverState.paused ? 'warn' : 'ok') + '">' + (serverState.paused ? '⏸ Paused. New mail is not being sorted.' : '● Running. New mail is checked every minute.') + '</p>' +
          '<div class="actions"><button class="btn' + (serverState.paused ? ' primary' : '') + '" type="button" data-setting="' + (serverState.paused ? 'resume' : 'pause') + '">' + (serverState.paused ? 'Resume sorting' : 'Pause sorting') + '</button>' +
          '<button class="btn" type="button" data-setting="check">Check mail now</button></div>'
          : '<p class="hint">Showing sample mail. Connect your college mail to start sorting.</p>') +
      '</section>';
    var installCard = '<section class="card set-sec" aria-labelledby="h-install"><h3 class="set-title" id="h-install">Install as an app</h3>' + install + '<p class="hint"><a href="install.html" target="_blank" rel="noopener">Install steps for every phone and laptop →</a></p></section>';
    var deviceCard = '<section class="card set-sec" aria-labelledby="h-device"><h3 class="set-title" id="h-device">This device</h3>' +
        (api && api.google ? '<p class="status-line ok">✓ Signed in as ' + esc(GM.email()) + '</p><p class="hint">Sign out if this is not your device.</p>' +
          '<div class="actions"><button class="btn danger" type="button" data-setting="disconnect">Sign out</button></div>' :
        api ? '<p class="status-line ok">✓ Connected to your college mail.</p><p class="hint">Your secret key is saved only in this browser. Disconnect if this is not your device.</p>' +
          '<div class="actions"><button class="btn danger" type="button" data-setting="disconnect">Disconnect this device</button>' +
          '<button class="btn" type="button" data-setting="copylink">Copy my connect link</button>' +
          '<button class="btn danger" type="button" data-setting="rotate">Sign out all other devices</button></div>' +
          '<p class="hint">Lost a phone, or shared your link by mistake? "Sign out all other devices" makes a new secret key right away. Only this device stays signed in.</p>'
          : '<p class="hint">Not connected. Showing sample mail.</p><div class="actions"><button class="btn primary" type="button" data-setting="signin">Sign in or create my Smart Mail</button></div>') +
      '</section>';
    return '<div class="page page-in settings"><h1 class="pg-title" style="margin-bottom:12px">Settings</h1>' + setJump() +
      setGroup(0, (serverState.moveNeeded ? moveCard() : '') + setProfile() + deviceCard) +
      setGroup(1, sortCard + notifyCard + gcalCard()) +
      setGroup(2, setLook()) +
      setGroup(3, setAi() + setPrivacy()) +
      setGroup(4, installCard + setAbout() + '<p class="hint center"><a href="#/help">How to use Smart Mail →</a></p>') +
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
    if (what === 'year-clear') {
      var pp = store.get('sm-profile', {}), gg = yearGuess();
      delete pp.year; delete pp.yearStart;
      if (gg) pp.yearNo = gg.start; // do not bring the same guess back
      store.set('sm-profile', pp); toast('Year cleared'); render(); return;
    }
    if (what === 'year-use') {
      var g2 = yearGuess(); if (!g2) return;
      var p2 = store.get('sm-profile', {}); delete p2.year; delete p2.yearNo; p2.yearStart = g2.start;
      store.set('sm-profile', p2); toast('Saved. It moves up by itself on 1 July.'); render(); return;
    }
    if (what === 'year-no') {
      var g3 = yearGuess(); if (!g3) return;
      var p3 = store.get('sm-profile', {}); p3.yearNo = g3.start; store.set('sm-profile', p3); toast('Okay, Smart Mail will not suggest that'); render(); return;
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
    if (what === 'ann-hide') {
      // Remember only messages that still exist, so this list never grows.
      var live = annItems().map(function (x) { return x.id; });
      var keep = hiddenAnn().filter(function (id) { return live.indexOf(id) !== -1; });
      if (btn.dataset.annId && keep.indexOf(btn.dataset.annId) === -1) keep.push(btn.dataset.annId);
      store.set('sm-ann-hidden', keep); render(); return;
    }
    if (what === 'ann-edit') {
      var cur = (membersInfo.announcements || []).filter(function (x) { return x.id === btn.dataset.annId; })[0];
      if (!cur) return;
      annDraft = { id: cur.id, text: cur.text, pinned: !!cur.pinned, expires: cur.expired ? '' : localDate(cur.expires) };
      refreshAdmin(true); var box = $('#ann-text'); if (box) box.focus(); return;
    }
    if (what === 'ann-cancel') { annDraft = { id: '', text: '', pinned: false, expires: '' }; refreshAdmin(true); return; }
    if (what === 'ann-save') {
      readAnnForm();
      if (!annDraft.text.trim()) { toast('Write a message first'); return; }
      var req = { action: 'annSave', id: annDraft.id, text: annDraft.text.trim(), pinned: annDraft.pinned ? 'true' : 'false', expires: endOfDay(annDraft.expires) };
      return busy(callApi(req), function (r) {
        var edited = !!annDraft.id;
        annDraft = { id: '', text: '', pinned: false, expires: '' };
        setAnnouncements(r.announcements);
        toast(edited ? 'Saved' : 'Posted. Everyone sees it on their Home page.');
      });
    }
    if (what === 'ann-pin') {
      var one = (membersInfo.announcements || []).filter(function (x) { return x.id === btn.dataset.annId; })[0];
      if (!one) return;
      return busy(callApi({ action: 'annSave', id: one.id, text: one.text, pinned: one.pinned ? 'false' : 'true', expires: one.expires || '' }), function (r) {
        setAnnouncements(r.announcements); toast(one.pinned ? 'Unpinned' : 'Pinned to the top');
      });
    }
    if (what === 'ann-delete') {
      if (!confirm('Delete this message for everyone? This cannot be undone.')) return;
      return busy(callApi({ action: 'annDelete', id: btn.dataset.annId }), function (r) { setAnnouncements(r.announcements); toast('Message deleted'); });
    }
    if (what === 'disconnect') {
      if (!confirm(api.google ? 'Sign out of Smart Mail on this device?' : 'Disconnect this device? You will need the connect link again to see your mail here.')) return;
      // Every step has a time limit and cannot stop the next: the device is always cleared (item 1 of the review).
      var google = !!api.google;
      return SMSignOut.run([
        [disablePush, 4000],
        [function () { return google ? GM.signOut() : null; }, 4000],
        [forgetDevice, 3000]
      ]).then(function () { location.replace(location.pathname + '#/'); location.reload(); });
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

  // The Help page: the shared app guide (backend/Guide.js → app/guide.js), the same text Mail Assistant uses.
  function viewHelp() {
    var topics = (window.SMGuide && SMGuide.topics) || [];
    return '<div class="page help">' +
      '<section class="panel set-card"><h2>' + icon('help') + 'How to use Smart Mail</h2>' +
      '<p>Smart Mail sorts your college Gmail into six categories and shows what needs you today. Tap a topic to open it. You can also ask Mail Assistant (the orb at the bottom right).</p>' +
      topics.map(function (t) { return '<details class="faq"><summary>' + esc(t.title) + '</summary><div>' + SMGuide.html(t) + '</div></details>'; }).join('') +
      '</section></div>';
  }

  // ---------- Render ----------
  var loaded = false;
  var PAGE_TITLES = { today: 'Today', all: 'All mail', calendar: 'Calendar', ask: 'Ask', mail: 'Mail', activity: 'Activity log', more: 'More', settings: 'Settings', digest: 'Daily digest', help: 'Help', members: 'Admin' };

  // ---------- Invite a classmate (sidebar, More, Settings > About) ----------
  // The phone's own share sheet if it has one; otherwise a small dialog with WhatsApp and Copy link.
  // Only the app's address and a short message are shared: nothing about you or your mail, and nothing is counted.
  var INVITE_TEXT = 'I use Smart Mail to sort my SRM mail. It helps you catch deadlines: it finds assignment and exam dates and reminds you. Check important dates in the mail itself. Free, sign in with your @srmap.edu.in account:';
  function inviteUrl() { return location.origin + '/'; }
  function inviteButton(cls) { return '<button class="' + cls + '" type="button" data-invite>' + icon('send') + 'Invite a classmate</button>'; }
  function copyInvite() {
    var msg = INVITE_TEXT + ' ' + inviteUrl();
    (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject(new Error('no clipboard')))
      .then(function () { toast('Link copied. Paste it in a chat.'); }, function () { toast('Could not copy. Press and hold the message to copy it.'); });
  }
  function invite(btn) {
    var url = inviteUrl();
    if (navigator.share) {
      try {
        navigator.share({ title: 'Smart Mail', text: INVITE_TEXT, url: url }).catch(function () { /* closed without sharing */ });
        return;
      } catch (e) { /* no share sheet after all: the dialog below */ }
    }
    var msg = INVITE_TEXT + ' ' + url;
    var box = openDialog('<h2>Invite a classmate ' + closeBtn() + '</h2>' +
      '<p class="dlg-sub">Send this message. Only the link and these words are shared, nothing about you or your mail.</p>' +
      '<p class="invite-msg">' + esc(msg) + '</p>' +
      '<div class="dlg-foot"><a class="btn primary" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" data-dlg-close>' + icon('send') + 'Share on WhatsApp</a>' +
        '<button class="btn" type="button" data-invite-copy>' + icon('link') + 'Copy link</button></div>', { label: 'Invite a classmate', anchor: btn });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-invite-copy]')) copyInvite(); });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-invite]');
    if (t) invite(t);
  });
  // ---------- 3D Galaxy ----------
  var space = null, spaceLoading = false;
  var bridge = {
    getMail: function () { return visibleMail(); }, // the same mail as All mail (D3)
    sections: Object.assign({ pinned: { name: 'Pinned', short: 'Pinned' } }, SECTIONS),
    // Pin or unpin an email from the galaxy, like the email's own menu. Returns whether it is pinned now.
    togglePin: function (id) {
      var m = mail.filter(function (x) { return x.id === id; })[0];
      if (!m) return false;
      togglePin(m);
      renderNav(parseRoute());
      if (space) space.update();
      return m.pinned;
    },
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

  var forceMail = false, prevRouteKey = '';
  function render() {
    gcalSoon(); // Google Calendar sync, if on: a few seconds after anything changes
    var route = parseRoute();
    if (route.name === '3d') { renderNav(route); open3d(); return; }
    close3d();
    renderNav(route);
    var main = $('#main');
    var title, html = null, key = route.name + '|' + (route.id || '') + '|' + (route.q || '') + '|' + (route.course || '');
    var sameRoute = key === prevRouteKey;
    main.classList.toggle('wide', route.name === 'mail' || route.name === 'calendar');
    if (!loaded) {
      title = PAGE_TITLES[route.name] || (route.name === 'cat' ? CATS[route.id].name : 'Smart Mail');
      html = skeleton(route.name === 'today' ? 'today' : 'list');
    } else if (route.name === 'today') { title = 'Today'; html = viewToday(); }
    else if (route.name === 'all' || route.name === 'cat') { var v = viewList(route); title = v.title; html = v.html; }
    else if (route.name === 'ask') { title = 'Ask'; html = viewAsk(route); }
    else if (route.name === 'calendar') { title = 'Calendar'; html = viewCalendar(); }
    else if (route.name === 'mail') {
      title = 'Mail';
      // Already reading this email (a background refresh): keep the page, so nothing jumps.
      var cur = main.querySelector('.reader-page'), mm = mail.find(function (y) { return y.id === route.id; });
      if (mm) title = shortTitle(mm.subject);
      if (!cur || cur.getAttribute('data-id') !== route.id || forceMail) {
        main.innerHTML = viewMail(route.id);
        if (mm) loadReader(mm);
      }
      forceMail = false;
    }
    else if (route.name === 'activity') { title = PAGE_TITLES.activity; html = viewActivity(); }
    else if (route.name === 'more') { title = PAGE_TITLES.more; html = viewMore(); }
    else if (route.name === 'settings') { title = PAGE_TITLES.settings; html = viewSettings(); }
    else if (route.name === 'digest') { title = PAGE_TITLES.digest; html = viewDigest(); }
    else if (route.name === 'help') { title = PAGE_TITLES.help; html = viewHelp(); }
    else if (route.name === 'members') { title = 'Admin'; html = viewMembers(); }
    if (html != null && route.name === 'members' && sameRoute && typingInAdmin()) html = null; // never wipe what an admin is typing
    if (html != null) {
      var typed = sameRoute && $('#ask-in') ? { v: $('#ask-in').value, on: document.activeElement === $('#ask-in') } : null;
      // A background refresh redraws without replaying the entrance animation.
      main.innerHTML = sameRoute ? html.replace(/\b(page-in|stagger)\b/g, '') : html;
      if (typed && $('#ask-in')) { $('#ask-in').value = typed.v; if (typed.on) $('#ask-in').focus({ preventScroll: true }); } // a background refresh keeps what you typed
      if (route.name === 'settings') refreshPushStatus();
      if (route.name === 'members') loadMembers();
      fitAsk();
    }
    prevRouteKey = key;
    $('#page-title').textContent = title;
    document.title = title + ' · Smart Mail';
  }

  // ---------- Members (admins only) ----------
  var members = null;
  var membersInfo = { owner: '', announcement: null, announcements: [], configAdmins: [], audit: [] };
  var annDraft = { id: '', text: '', pinned: false, expires: '' };  // what the admin is writing
  function typingInAdmin() {
    var a = document.activeElement;
    return !!(a && $('#main').contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName));
  }
  function refreshAdmin(force) {
    if (parseRoute().name !== 'members' || !serverState.admin || members === null) return;
    if (!force && typingInAdmin()) return;
    $('#main').innerHTML = viewMembers();
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function localDate(iso) { // an ISO time -> the date input's yyyy-mm-dd, in this person's time zone
    var d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) : '';
  }
  function endOfDay(ymd) { // the message stays up all of the chosen day
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 0).toISOString() : '';
  }
  function readAnnForm() {
    var t = $('#ann-text'), p = $('#ann-pin'), x = $('#ann-exp');
    if (t) annDraft.text = t.value;
    if (p) annDraft.pinned = p.checked;
    if (x) annDraft.expires = x.value;
  }
  function setAnnouncements(list) {
    list = list || [];
    membersInfo.announcements = list;
    var active = list.filter(function (x) { return !x.expired; }).slice(0, 5)
      .map(function (x) { return { id: x.id, text: x.text, pinned: x.pinned, at: x.at, expires: x.expires }; });
    serverState.announcements = active; serverState.announcement = active[0] || null; saveState();
    refreshAdmin(true); // they just pressed a button: show the result even if a box has focus
    loadAudit();
  }
  function loadAudit() {
    if (!api || !serverState.admin) return;
    callApi({ action: 'audit' }).then(function (r) { membersInfo.audit = r.audit || []; refreshAdmin(); }, function () {});
    callApi({ action: 'switches' }).then(function (r) { membersInfo.switches = r; refreshAdmin(); }, function () {});
    callApi({ action: 'metrics' }).then(function (r) { membersInfo.metrics = r; refreshAdmin(); }, function () { membersInfo.metrics = 'error'; refreshAdmin(); });
  }
  // Phase 6: is Smart Mail helping? Counts only, from the daily counts and the one-week survey.
  function impactCard() {
    var m = membersInfo.metrics;
    if (!m) return '<div class="panel set-card"><h2>' + icon('flag') + ' Is it helping?</h2><p class="hint">Loading…</p></div>';
    if (m === 'error') return '<div class="panel set-card"><h2>' + icon('flag') + ' Is it helping?</h2><p class="hint">Not available yet. The server needs the latest update.</p></div>';
    var a = (m.survey && m.survey.answers) || { yes: 0, no: 0, notyet: 0 }, said = a.yes + a.no + a.notyet;
    var tiles = [['Weekly active people', m.weeklyActive], ['Came back after 7 days', m.startedWeekAgo ? m.returned + ' of ' + m.startedWeekAgo : '–'],
      ['Deadlines found (7 days)', m.deadlinesFound], ['Corrections (7 days)', m.corrections], ['Reminders shown (7 days)', m.reminders], ['Crashes (7 days)', m.crashes]];
    if (m.datesWrong != null) tiles.push(['Wrong dates reported (7 days)', m.datesWrong], ['Missing dates reported (7 days)', m.datesMissing]);
    var weeks = (m.weeks || []).map(function (w) { return '<li><span>' + esc(w.from.slice(5)) + ' to ' + esc(w.to.slice(5)) + '</span><b>' + w.users + '</b></li>'; }).join('');
    var wrong = ((m.survey && m.survey.wrong) || []).slice(0, 10).map(function (w) { return '<li>' + esc(w.text) + '</li>'; }).join('');
    return '<div class="panel set-card impact"><h2>' + icon('flag') + ' Is it helping?</h2>' +
      '<div class="mstats">' + tiles.map(function (x) { return '<div class="mstat"><b>' + esc(x[1]) + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>' +
      (weeks ? '<h3 class="set-sub">People each week</h3><ul class="impact-weeks">' + weeks + '</ul>' : '') +
      '<h3 class="set-sub">One-week survey: "Did Smart Mail save you from missing something?"</h3>' +
      '<p>' + (said ? a.yes + ' yes · ' + a.no + ' no · ' + a.notyet + ' not sure yet' : 'No answers yet.') + '</p>' +
      (wrong ? '<h3 class="set-sub">What went wrong (newest first)</h3><ul class="impact-wrong">' + wrong + '</ul>' : '') +
      '<p class="hint">Counts only. Each person is a scrambled ID, so this cannot show who did what, and no mail is ever sent here.</p></div>';
  }
  // Two switches for a bad day. They work at once, without a new version of the app.
  function switchCard() {
    var s = membersInfo.switches;
    if (!s) return '';
    function row(id, title, text, on) {
      return '<label class="switch-row"><span><strong>' + title + '</strong><small>' + text + '</small></span>' +
        '<input type="checkbox" role="switch" data-admin-switch="' + id + '"' + (on ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
    }
    return '<div class="panel set-card"><h2>' + icon('gear') + ' Switches</h2>' +
      row('signups', 'New sign-ups', 'When this is off, nobody new can join. Members keep everything.', !s.signupsOff) +
      row('ai', 'AI help', 'When this is off, the app gives basic answers from the mail on each device. It reaches everyone within about 30 minutes.', !s.aiOff) + '</div>';
  }
  var memberQuery = '';
  function loadMembers(tries) {
    if (!api || !serverState.admin) return;
    tries = tries || 0;
    callApi({ action: 'members' }).then(function (r) {
      members = r.members || [];
      membersInfo = { owner: r.owner || '', announcement: r.announcement || null, signIns: r.signIns || [], configAdmins: r.configAdmins || [],
        announcements: r.announcements || (r.announcement ? [r.announcement] : []), audit: membersInfo.audit || [], switches: membersInfo.switches, metrics: membersInfo.metrics };
      refreshAdmin();
      loadAudit();
    }).catch(function (err) {
      // A network blip: try again by itself (3 times) before showing an error.
      if (tries < 3 && err && err.message !== 'Admin only') { setTimeout(function () { loadMembers(tries + 1); }, 1200); return; }
      members = 'error';
      refreshAdmin(true);
      toast(err.message);
    });
  }
  // While the Admin page is open and in view, new sign-ins show by themselves. Each check reads the whole list on the
  // free server, so it is slower for a big list, and stops when nobody has touched the page for 15 minutes.
  var WATCH = 15000, WATCH_IDLE = 15 * 60000, watchedAt = 0, touchedAt = Date.now(), watching = false;
  function peopleKey(list, signIns) {
    return list.map(function (m) { return m.email + m.status + m.role + m.devices; }).sort().join() + '|' + (signIns[0] ? signIns[0].at + signIns[0].email : '');
  }
  function watchMembers() {
    var now = Date.now();
    if (watching || !api || !serverState.admin || !Array.isArray(members) || document.hidden || parseRoute().name !== 'members') return;
    if (now - touchedAt > WATCH_IDLE || now - watchedAt < (members.length > 500 ? 60000 : WATCH) - 500) return;
    watching = true; watchedAt = now;
    callApi({ action: 'members' }).then(function (r) {
      if (!Array.isArray(r.members) || !Array.isArray(members) || peopleKey(r.members, r.signIns || []) === peopleKey(members, membersInfo.signIns || [])) return;
      var had = {};
      members.forEach(function (m) { had[m.email] = true; });
      var fresh = r.members.filter(function (m) { return !had[m.email]; });
      members = r.members; membersInfo.signIns = r.signIns || [];
      var ul = $('#member-list');
      if (typingInAdmin()) { if (ul) ul.innerHTML = memberRows(); } else refreshAdmin();
      if (fresh.length) toast(fresh.length === 1 ? fresh[0].name + ' just joined' : fresh.length + ' new people just joined');
    }).catch(function () { /* the next check tries again */ }).then(function () { watching = false; });
  }
  setInterval(watchMembers, WATCH);
  ['pointerdown', 'keydown', 'scroll'].forEach(function (t) { window.addEventListener(t, function () { touchedAt = Date.now(); }, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { touchedAt = Date.now(); watchMembers(); } });
  function memberRows() {
    var STATUS = { active: ['Active', 'ok'], pending: ['Waiting for approval', 'warn'], blocked: ['Blocked', 'warn'], removed: ['Removed', 'bad'] };
    var q = memberQuery.toLowerCase();
    var list = members.filter(function (m) { return !q || (String(m.name) + ' ' + String(m.email)).toLowerCase().indexOf(q) !== -1; });
    if (!list.length) return '<li class="member"><span></span><span class="hint">No one matches "' + esc(memberQuery) + '".</span></li>';
    var rank = { owner: 0, admin: 1, member: 2 };
    var SHOW = 100, more = list.length - SHOW; // a long list would make the page slow
    return list.slice().sort(function (a, b) {
      return (rank[a.role] - rank[b.role]) || ((b.status === 'pending') - (a.status === 'pending')) || String(b.lastSeen).localeCompare(String(a.lastSeen));
    }).slice(0, SHOW).map(function (m) {
      var st = STATUS[m.status] || ['?', ''];
      var id = esc(m.member);
      var btn = function (cls, attr, label) { return '<button class="btn' + cls + '" type="button" data-member="' + id + '" ' + attr + '>' + label + '</button>'; };
      var btns = '';
      if (m.role === 'owner') btns = '<span class="hint">The main admin can\'t be changed.</span>';
      else if (m.fixed) btns = '<span class="hint">This admin is set in the server settings, so it can\'t be changed here.</span>';
      else if (m.status === 'pending') btns = btn(' primary', 'data-status="active"', 'Approve') + btn('', 'data-status="decline"', 'Decline');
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
        '<span class="mail-snippet">Member since ' + (m.joined ? esc(fullDate(m.joined)) : '?') + ' · Last active ' + (m.lastSeen ? esc(ago(m.lastSeen)) : 'never') +
          (m.devices > 1 ? ' · ' + m.devices + ' devices' : '') + '</span></span>' +
        '<span class="member-chips">' + roleChip + '<span class="chip ' + st[1] + '">' + st[0] + '</span></span>' +
        '<span class="member-actions">' + btns + '</span></li>';
    }).join('') + (more > 0 ? '<li class="member" data-more-members><span></span><span class="hint">' + more + ' more. Search by name or email to find someone.</span></li>' : '');
  }
  // Every sign-in, newest first. "Joined" only for the very first one.
  function signInHistory() {
    var list = membersInfo.signIns || [];
    var rows = list.slice(0, 100).map(function (x) {
      return '<li><time datetime="' + esc(x.at) + '" title="' + esc(fullDate(x.at)) + '">' + esc(ago(x.at)) + '</time><span>' +
        '<strong>' + esc(x.name || x.email) + '</strong> ' + (x.first ? '<span class="chip ok">Joined</span>' : 'signed in') +
        (x.device ? ' <span class="hint">on ' + esc(x.device) + '</span>' : '') + '</span></li>';
    }).join('');
    return '<div class="panel set-card"><h2>' + icon('list') + ' Sign-in history</h2>' +
      '<p class="hint">Every time someone signs in. Signing in again never changes their "Member since" date.</p>' +
      '<ul class="log">' + (rows || '<li class="log-empty">No sign-ins recorded yet. New sign-ins show here from now on.</li>') + '</ul></div>';
  }
  function annWhen(a) {
    var bits = [];
    if (a.pinned) bits.push('Pinned');
    bits.push('Posted ' + (a.at ? ago(a.at) : 'earlier') + (a.by ? ' by ' + esc(String(a.by).split('@')[0]) : ''));
    if (a.expired) bits.push('<strong>Expired</strong>, nobody sees it now');
    else bits.push(a.expires ? 'Shows until ' + esc(new Date(a.expires).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })) : 'No end date');
    return bits.join(' · ');
  }
  function announcementsCard() {
    var list = membersInfo.announcements || [];
    var editing = !!annDraft.id;
    var tomorrow = localDate(new Date(Date.now() + 864e5).toISOString()), last = localDate(new Date(Date.now() + 365 * 864e5).toISOString());
    var rows = list.map(function (a) {
      var id = esc(a.id);
      var btn = function (what, label, cls) { return '<button class="btn' + (cls || '') + '" type="button" data-setting="' + what + '" data-ann-id="' + id + '">' + label + '</button>'; };
      return '<li class="ann-item' + (a.expired ? ' off' : '') + '"><p class="ann-body">' + esc(a.text) + '</p>' +
        '<p class="mail-snippet">' + annWhen(a) + '</p>' +
        '<div class="member-actions">' + btn('ann-edit', 'Edit') + (a.expired ? '' : btn('ann-pin', a.pinned ? 'Unpin' : 'Pin')) + btn('ann-delete', 'Delete', ' danger') + '</div></li>';
    }).join('');
    return '<div class="panel set-card"><h2>' + icon('bell') + ' Announcements</h2>' +
      '<p class="hint">Short messages everyone sees at the top of their Home page, pinned ones first. Each person can hide a message for themselves. ' +
      'New messages reach people within about half an hour. Everyone sees the same text, so never write anything private here.</p>' +
      '<ul class="ann-list">' + (rows || '<li class="hint">No messages yet.</li>') + '</ul>' +
      '<h3 class="ann-h">' + (editing ? 'Edit message' : 'New message') + '</h3>' +
      '<label class="field" for="ann-text">Message (up to 300 characters)</label>' +
      '<textarea id="ann-text" class="ann-input" maxlength="300" rows="3" placeholder="For example: Exams start on Monday. Check your timetable.">' + esc(annDraft.text) + '</textarea>' +
      '<div class="ann-opts"><label class="check"><input type="checkbox" id="ann-pin"' + (annDraft.pinned ? ' checked' : '') + '> Pin to the top</label>' +
      '<label class="field ann-date">Stop showing after <input type="date" id="ann-exp" min="' + tomorrow + '" max="' + last + '" value="' + esc(annDraft.expires) + '"></label></div>' +
      '<p class="hint">Leave the date empty to show it until you delete it.</p>' +
      '<div class="actions"><button class="btn primary" type="button" data-setting="ann-save">' + (editing ? 'Save changes' : 'Post') + '</button>' +
      (editing ? '<button class="btn" type="button" data-setting="ann-cancel">Cancel</button>' : '') + '</div></div>';
  }
  // What the admins did, newest first. It never holds anyone's mail.
  function auditCard() {
    var list = membersInfo.audit || [];
    var rows = list.slice(0, 60).map(function (x) {
      var who = /@/.test(x.target) ? ' <span class="hint">' + esc(x.target) + '</span>' : ''; // a person's email; message ids mean nothing to people
      return '<li><time datetime="' + esc(x.at) + '" title="' + esc(fullDate(x.at)) + '">' + esc(ago(x.at)) + '</time><span>' +
        '<strong>' + esc(String(x.by).split('@')[0]) + '</strong> ' + esc(x.action) + who +
        (x.detail ? '<span class="log-detail">' + esc(x.detail) + '</span>' : '') + '</span></li>';
    }).join('');
    return '<div class="panel set-card"><h2>' + icon('list') + ' Admin activity</h2>' +
      '<p class="hint">Who blocked, removed or promoted someone, and who posted, edited or deleted a message. Newest first. It never contains anyone\'s mail. The last 1000 actions are kept.</p>' +
      '<ul class="log">' + (rows || '<li class="log-empty">Nothing yet. Admin actions show here from now on.</li>') + '</ul></div>';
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
      ['Blocked', count(function (m) { return m.status === 'blocked'; })], ['Removed', count(function (m) { return m.status === 'removed'; })],
      ['Waiting', count(function (m) { return m.status === 'pending'; })]
    ].filter(function (x) { return x[0] !== 'Waiting' || x[1]; }).map(function (x) { return '<div class="mstat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
    var me = api && api.google && GM ? String(GM.email() || '').toLowerCase() : '';
    var isOwner = serverState.role === 'owner' || (!!me && me === String(membersInfo.owner || '').toLowerCase());
    return '<div class="page page-in settings"><h1 class="pg-title" style="margin-bottom:20px">Admin</h1><div class="panel set-card">' +
      '<h2>' + icon('shield') + (isOwner ? ' You are the main admin' : ' You are an admin') + '</h2>' +
      '<div class="mstats">' + stats + '</div>' +
      '<p class="hint">You see people\'s name, email and last active time, never their mail. <strong>Block</strong> pauses someone (Unblock brings them back). ' +
      '<strong>Remove</strong> cuts them off, and they can\'t rejoin with that email until you tap <strong>Add back</strong>. <strong>Make admin</strong> gives someone every admin power. ' +
      'Nobody can change the main admin' + (membersInfo.owner ? ' (' + esc(membersInfo.owner) + ')' : '') + '.</p>' +
      '<p class="hint">New people show here by themselves while this page is open.</p>' +
      '<div class="actions"><button class="btn" type="button" data-setting="members-refresh">Refresh</button>' +
      '<button class="btn" type="button" data-setting="copy-app-link">Copy invite link</button></div></div>' +
      switchCard() +
      impactCard() +
      announcementsCard() +
      '<div class="panel"><div class="member-search"><input id="member-search" type="search" placeholder="Search members" value="' + esc(memberQuery) + '" aria-label="Search members"></div>' +
      (members.length ? '<ul class="member-list stagger" id="member-list">' + memberRows() + '</ul>'
        : '<p class="hint" style="padding:18px">No one yet. Send them ' + esc(location.origin) + ' and they tap "Sign in with Google".</p>') +
      '</div>' + signInHistory() + auditCard() + '</div>';
  }
  $('#main').addEventListener('input', function (e) {
    if (e.target.id === 'ann-text' || e.target.id === 'ann-pin' || e.target.id === 'ann-exp') { readAnnForm(); return; }
    if (e.target.id !== 'member-search') return;
    memberQuery = e.target.value;
    var ul = $('#member-list');
    if (ul) ul.innerHTML = memberRows();
  });
  $('#main').addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.adminSwitch;
    if (!id) return;
    var on = e.target.checked, name = id === 'ai' ? 'the AI' : 'new sign-ups';
    if (!on && !confirm('Turn off ' + name + ' for everyone?')) { e.target.checked = true; return; }
    e.target.disabled = true;
    callApi({ action: 'setSwitch', id: id, status: on ? 'on' : 'off' }).then(function (r) {
      membersInfo.switches = r; if (id === 'ai') { serverState.aiOff = !!r.aiOff; saveState(); }
      toast((id === 'ai' ? 'AI help is ' : 'New sign-ups are ') + (on ? 'on' : 'off')); refreshAdmin(true); loadAudit();
    }).catch(function (err) { toast(err.message); refreshAdmin(true); });
  });
  $('#main').addEventListener('click', function (e) {
    var b = e.target.closest('[data-member]');
    if (!b) return;
    var m = (members || []).filter(function (x) { return x.member === b.dataset.member; })[0];
    if (!m) return;
    var status = b.dataset.status, role = b.dataset.role;
    var ask = role === 'admin' ? 'Make ' + m.name + ' an admin? They get every admin power: block, remove, make admins, and post, pin or delete announcements. They can\'t change the main admin.'
      : role === 'member' ? 'Remove admin from ' + m.name + '? They stay a normal member.'
      : m.status === 'pending' && status === 'active' ? 'Approve ' + m.name + ' (' + m.email + ')? Google did not check this email, so approve only someone you know. Their Smart Mail starts within about 15 minutes.'
      : status === 'decline' ? 'Decline ' + m.name + ' (' + m.email + ')? Their copy of Smart Mail stays off. It may ask again later.'
      : status === 'forget' ? 'Delete ' + m.name + ' from the list? They could join again later.'
      : status === 'removed' ? 'Remove ' + m.name + '? Their Smart Mail stops working and they can\'t rejoin with ' + m.email + ' until you add them back.'
      : status === 'blocked' ? 'Block ' + m.name + '? Their Smart Mail stops until you unblock them.' : 'Let ' + m.name + ' use Smart Mail again?';
    if (!confirm(ask)) return;
    b.disabled = true;
    var req = role ? { action: 'setRole', member: m.member, role: role } : { action: 'setMember', member: m.member, status: status };
    callApi(req).then(function () {
      if (status === 'forget') { members = members.filter(function (x) { return x !== m; }); toast(m.name + ' deleted from the list'); }
      else if (status === 'decline') toast(m.name + ' declined');
      else if (role) { m.role = role; toast(role === 'admin' ? m.name + ' is now an admin' : m.name + ' is no longer an admin'); }
      else {
        var was = m.status;
        m.status = status;
        if (status !== 'active' && m.role === 'admin') m.role = 'member';
        toast(status === 'active' && was === 'pending' ? m.name + ' is approved' : status === 'active' ? m.name + ' can use Smart Mail again' : status === 'blocked' ? m.name + ' is blocked' : m.name + ' is removed');
      }
      refreshAdmin(true); loadAudit();
    }).catch(function (err) { toast(err.message); b.disabled = false; });
  });


  // The one-time move to the new free server. Shown in Settings only while that server has no data yet
  // (whoami says moveNeeded). Only the main admin can do it: the old server checks that, not this page.
  function moveCard() {
    return '<section class="card set-sec" aria-labelledby="h-move" data-move-card><h3 class="set-title" id="h-move">Move the data to the new server</h3>' +
      '<p>For the main admin only. This copies the members list, announcements, the admin log, crash reports and the daily counts ' +
      'from the old Smart Mail server to this one. No mail is copied: mail was never kept on a server.</p>' +
      '<div class="actions"><button class="btn primary" type="button" data-move-data>Move the data</button></div>' +
      '<p class="hint" data-move-status role="status"></p></section>';
  }
  $('#main').addEventListener('click', function (e) {
    var b = e.target.closest('[data-move-data]');
    if (!b) return;
    if (!confirm('Copy the members list, announcements, admin log, crash reports and daily counts from the old server to this one? Anything made on this server before now is replaced.')) return;
    var status = document.querySelector('[data-move-status]');
    b.disabled = true;
    if (status) status.textContent = 'Moving…';
    callApi({ action: 'moveData' }).then(function (r) {
      var c = r.counts || {};
      serverState.moveNeeded = false; saveState();
      toast('Moved: ' + (c.members || 0) + ' member devices, ' + (c.announcements || 0) + ' announcements, ' + (c.usage || 0) + ' daily counts' + (r.same ? '' : '. Some rows did not come over: check the Admin page.'));
      render(); refresh(); // now the server knows the main admin: the Admin page shows
    }).catch(function (err) {
      b.disabled = false;
      if (status) status.textContent = 'Not moved: ' + err.message;
    });
  });
  // ---------- Sign in / blocked ----------
  // Public Privacy Policy and Terms pages, linked under every sign-in screen and in Settings > About.
  function legalLinks(cls) {
    return '<p class="' + cls + '"><a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a><span aria-hidden="true"> · </span><a href="terms.html" target="_blank" rel="noopener">Terms</a></p>';
  }
  function authScreen(mode, status) {
    var brand = '<div class="auth-brand"><span class="auth-mark" aria-hidden="true">' + icon('mail') + '</span><div><h1>Smart Mail</h1><p>Your college mail, sorted by itself.</p></div></div>';
    if (mode === 'blocked' && (status === 'domain' || status === 'signups_off')) {
      return brand + '<div class="auth-card"><h2>' + (status === 'domain' ? 'Use your college account' : 'New sign-ups are paused') + '</h2>' +
        '<p class="hint">' + (status === 'domain' ? 'Smart Mail works only with SRM University-AP accounts (…@srmap.edu.in). Sign out, then sign in with your college account.' :
          'Smart Mail is not taking new people right now. Please try again later. People who already use it are not affected.') +
        ' Nothing in your Gmail was read or changed.</p>' +
        '<div class="actions"><button class="btn" type="button" data-auth="retry">Try again</button><button class="btn primary" type="button" data-auth="signout">Sign out</button></div></div>';
    }
    if (mode === 'blocked') {
      return brand + '<div class="auth-card"><h2>' + (status === 'pending' ? 'Waiting for approval' : status === 'removed' ? 'Your access was removed' : 'Your access is paused') + '</h2>' +
        '<p class="hint">' + (status === 'pending' ? 'The Smart Mail admin needs to approve you first. It starts by itself once they do.' :
          'The Smart Mail admin turned off your access' + (status === 'removed' ? '.' : ' for now. It comes back by itself if they allow you again.')) +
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
      '<ul class="auth-points">' +
        '<li>' + icon('flag') + '<span><strong>Helps you catch deadlines.</strong> Finds assignment, exam and registration dates in your mail. Check important dates in the mail itself.</span></li>' +
        '<li>' + icon('archive') + '<span><strong>Sorted by itself.</strong> Exams, Opportunities, People and OTPs, with Junk moved out of the way.</span></li>' +
        '<li>' + icon('bell') + '<span><strong>Reminded in time.</strong> In the app, and in your Google Calendar if you want.</span></li>' +
      '</ul>' + note +
      '<p class="hint auth-disclose">' + icon('archive') + ' <span>Once you sign in, Smart Mail changes your Gmail by itself: it adds a <b>Smart Mail/… label</b> to new mail, and moves mail it sorts as Junk <b>out of your inbox</b> (archived, never deleted).</span></p>' +
      '<div class="actions"><button class="btn primary google-btn" type="button" data-auth="google">' + icon('key') + ' Sign in with Google</button></div>' +
      '<p class="hint">Use your <b>SRM account</b> (…@srmap.edu.in), then press <b>Allow</b>. That\'s it. Personal Gmail accounts can\'t sign in yet.</p>' +
      '<div class="auth-choices"><button class="auth-choice" type="button" data-auth="demo">' + icon('orbit') + '<span><strong>Try the demo</strong><small>Look around with sample mail</small></span></button></div>' +
      '<p class="auth-foot">' + icon('shield') + ' Your password is typed only on Google\'s page. Never deletes mail. Free, no ads.</p>' +
      '<p class="auth-foot"><a href="install.html">How to put Smart Mail on your phone →</a></p></div>';
  }
  var authMode = '';
  function showAuth(mode, status) {
    authMode = mode;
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
    el.innerHTML = '<div class="auth-inner">' + authScreen(mode, status) + legalLinks('auth-legal') + '</div>';
    document.body.classList.add('auth-open');
    var input = el.querySelector('textarea');
    if (input) input.focus();
  }
  function hideAuth() {
    var el = document.getElementById('auth');
    if (el) el.remove();
    authMode = '';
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
      Promise.resolve(GM && GM.signOut()).catch(function () {}).then(forgetDevice)
        .then(function () { location.replace(location.pathname + '#/'); location.reload(); });
      return;
    }
  }

  // ---------- Events ----------
  window.addEventListener('hashchange', function (e) {
    var r = parseRoute(), oldHash = new URL(e.oldURL).hash, old = parseRoute(oldHash), isList = r.name === 'all' || r.name === 'cat';
    if (r.name === 'mail') {
      // Remember the page it was opened from (next and previous keep it), before this email is marked read.
      if (history.state && history.state.mailFrom) mailFrom = history.state.mailFrom;
      else if (old.name !== 'mail') mailFrom = openedFrom(oldHash);
      history.replaceState({ mailFrom: mailFrom }, '');
    } else if (isList && old.name === 'mail' && mailFrom && mailFrom.hash === location.hash) { // back to the same list, as you left it
      listState.q = mailFrom.q; listState.filter = mailFrom.filter; listState.limit = mailFrom.limit;
    } else if (!isList || old.name === 'mail') { listState.q = ''; listState.filter = ''; listState.limit = 60; }
    if (r.name !== 'today') stripDay = null;
    if (r.name !== 'ask') askFilters = []; // the filters belong to the search you just left
    closeMenu(); closeDialog(true);
    render();
    var y = (isList || old.name === 'mail') && listScroll[pageKey(r)];
    window.scrollTo({ top: y || 0 });
    var h = $('#main h1');
    if (h && document.activeElement && document.activeElement !== document.body && !$('#main').contains(document.activeElement)) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });

  var searchTimer;
  $('#main').addEventListener('change', function (e) {
    var am = e.target.closest('[data-digest-am]');
    if (am) {
      localStorage.setItem('sm-digest-am', am.checked ? '1' : '0');
      if (am.checked) { localStorage.removeItem('sm-digest-day'); askToNotify(); }
      toast(am.checked ? 'Morning summary on. It shows after 7 AM while Smart Mail is open.' : 'Morning summary off.');
      return;
    }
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

  $('#side-nav').addEventListener('click', function (e) { if (e.target.closest('[data-compose]')) openCompose(); });
  $('#side-foot').addEventListener('click', function (e) {
    var t = e.target.closest('[data-theme-pick]');
    if (t) { setTheme(t.dataset.themePick); toast(THEME_NAME[themeMode] + ' theme'); return; }
    if (e.target.closest('[data-customize]')) customizeDialog();
  });
  // Remember how far down a page you were (Today, a list, search results) when you open an email from it.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#/mail/"]');
    if (!a) return;
    var r = parseRoute();
    if (r.name !== 'mail') listScroll[pageKey(r)] = scrollY;
  }, true);
  function pageKey(r) { return r.name === 'today' ? 'today' : location.hash; } // Today is "#/", "#/today" or nothing
  var listScroll = {};
  // "First year", "2nd year", "3", "Final year", "Batch 2028". Not "abc".
  function isYearOfStudy(t) {
    return /\b(?:first|second|third|fourth|fifth|final|1st|2nd|3rd|4th|5th|[1-5]|i{1,3}|iv|v|fresher|sophomore|junior|senior|alumn[iu]s?|graduated?|ph\.?d|20[2-4]\d)\b/i.test(t);
  }

  $('#main').addEventListener('submit', function (e) {
    var pf = e.target.closest('[data-profile-form]');
    if (pf) {
      e.preventDefault();
      var pr = store.get('sm-profile', {}), yr = pf.year.value.replace(/\s+/g, ' ').trim().slice(0, 20);
      if (yr && !isYearOfStudy(yr)) { toast('Write your year like "First year" or "2nd year", or leave it empty.', 5000); pf.year.focus(); return; }
      pr.name = pf.name.value.replace(/\s+/g, ' ').trim().slice(0, 60); pr.year = yr;
      if (!pr.year) delete pr.year; else delete pr.yearStart; // your own words replace a detected year
      store.set('sm-profile', pr); if (pr.name) localStorage.setItem('sm-ai-name', pr.name.split(' ')[0]);
      toast('Profile saved'); render(); return;
    }
    var f = e.target.closest('[data-ask-form]');
    if (f) {
      e.preventDefault();
      var q = f.q.value.trim();
      if (!q && !askFilters.length) { f.q.focus(); return; }
      location.hash = '#/ask/' + encodeURIComponent(q) + (askFilters.length ? '/' + askFilters.join(',') : '');
    }
  });
  $('#main').addEventListener('input', function (e) {
    var s = e.target.closest('[data-list-search]');
    if (!s) return;
    listState.q = s.value; listState.limit = 60;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { render(); var i = $('[data-list-search]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 140);
  });
  $('#main').addEventListener('keydown', function (e) {
    var cell = e.target.closest('[data-cal-day]');
    if (!cell || !/^Arrow|^Home$|^End$/.test(e.key) || calView.mode !== 'month') return;
    var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -((new Date(Number(cell.dataset.calDay)).getDay() + 6) % 7), End: 6 - ((new Date(Number(cell.dataset.calDay)).getDay() + 6) % 7) }[e.key];
    if (step == null) return;
    e.preventDefault();
    var target = dayStart(Number(cell.dataset.calDay) + step * 864e5 + 3 * 3600e3);
    calFocusDay = target;
    var el = $('[data-cal-day="' + target + '"]');
    if (!el) { calView.anchor = target; render(); el = $('[data-cal-day="' + target + '"]'); }
    if (el) { document.querySelectorAll('[data-cal-day]').forEach(function (x) { x.tabIndex = -1; }); el.tabIndex = 0; el.focus(); }
  });

  $('#main').addEventListener('click', function (e) {
    var t = e.target;
    function hit(sel) { return t.closest(sel); }
    var x;
    if ((x = hit('[data-survey-pick]'))) {
      x.parentNode.querySelectorAll('[data-survey-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === x)); });
      return;
    }
    if (hit('[data-survey-later]')) { store.set('sm-survey', { later: Date.now() }); render(); return; }
    if ((x = hit('[data-survey-send]'))) { sendSurvey(x.closest('.survey')); return; }
    if (hit('[data-copy-otp]') && otpData) {
      navigator.clipboard.writeText(otpData.code).then(function () { toast('Code copied'); }, function () { toast('Could not copy. Long-press the code.'); });
      return;
    }
    // Today
    if ((x = hit('[data-ask-chip]'))) {
      var k = x.dataset.askChip, i = askFilters.indexOf(k);
      if (i >= 0) askFilters.splice(i, 1); else askFilters.push(k);
      x.setAttribute('aria-pressed', i < 0);
      var input = $('#ask-in');
      if (parseRoute().name === 'ask') { // on the results page a chip changes the search at once
        var words = input ? input.value.trim() : parseRoute().q;
        location.hash = words || askFilters.length ? '#/ask/' + encodeURIComponent(words) + (askFilters.length ? '/' + askFilters.join(',') : '') : '#/';
        return;
      }
      if (input && !input.value.trim() && i < 0) location.hash = '#/ask//' + askFilters.join(',');
      return;
    }
    if ((x = hit('[data-strip-day]'))) { var ds = Number(x.dataset.stripDay); if (parseRoute().name === 'calendar') { dayDialog(ds, x); return; } stripDay = stripDay === ds ? null : ds; render(); return; }
    if ((x = hit('[data-need-done]'))) { markDone(x.dataset.needDone, x.closest('.need'), x.dataset.needAt); return; }
    if ((x = hit('[data-need-skip]'))) { skip(x.dataset.needSkip, x.closest('.need'), x.dataset.needAt); return; }
    if ((x = hit('[data-need-reply]'))) { var mr = mail.find(function (y) { return y.id === x.dataset.needReply; }); if (mr) { fetchMessage(mr).catch(function () {}).then(function () { openComposer(mr, 'reply'); }); } return; }
    if ((x = hit('[data-remind]'))) { e.preventDefault(); remindDialog(x.dataset.remind); return; }
    if (hit('[data-show-skipped]')) { showSkipped(); return; }
    if (hit('[data-edit-courses]')) { coursesDialog(); return; }
    // Lists
    if ((x = hit('[data-row-done]'))) { e.preventDefault(); doneMap[x.dataset.rowDone] = Date.now(); store.set('sm-done', doneMap); var did = x.dataset.rowDone; toastUndo('Marked done', function () { delete doneMap[did]; store.set('sm-done', doneMap); render(); }); render(); return; }
    if ((x = hit('[data-row-remind]'))) { e.preventDefault(); remindDialog(x.dataset.rowRemind); return; }
    if ((x = hit('[data-row-move]'))) { e.preventDefault(); moveDialog(x.dataset.rowMove); return; }
    if ((x = hit('[data-empty-clear]'))) { listState.q = ''; listState.limit = 60; render(); return; }
    if ((x = hit('[data-set-jump]'))) { // Settings: jump to a group, and put the keyboard there too (E8)
      var grp = document.getElementById(x.dataset.setJump);
      if (grp) { grp.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); grp.focus({ preventScroll: true }); }
      return;
    }
    if ((x = hit('[data-list-filter]'))) { listState.filter = x.dataset.listFilter; listState.limit = 60; render(); return; }
    if (hit('[data-load-more]')) { listState.limit += 60; render(); return; }
    if (hit('[data-quiet]')) { listState.quietOpen = !listState.quietOpen; render(); return; }
    // Calendar
    if ((x = hit('[data-cal-day]'))) { calFocusDay = Number(x.dataset.calDay); dayDialog(Number(x.dataset.calDay), x); return; }
    if ((x = hit('[data-cal-nav]'))) { calShift(Number(x.dataset.calNav)); return; }
    // "See all in Calendar": from today on, with no filter, at the list (also when Calendar is already open).
    if (hit('[data-cal-all]')) {
      calView.mode = 'month'; calView.anchor = dayStart(Date.now()); calView.filter = 'all';
      if (location.hash === '#/calendar') { e.preventDefault(); render(); }
      setTimeout(function () { var a = $('.agenda'); if (a) a.scrollIntoView({ block: 'start' }); }, 150);
      return;
    }
    if (hit('[data-cal-today]')) { calView.anchor = dayStart(Date.now()); render(); return; }
    if ((x = hit('[data-cal-mode]'))) { calView.mode = x.dataset.calMode; render(); return; }
    if ((x = hit('[data-cal-filter]'))) { calView.filter = x.dataset.calFilter; render(); return; }
    if (hit('[data-cal-new]')) { newDialog(); return; }
    if ((x = hit('[data-cal-open]'))) { editDialog(x.dataset.calOpen); return; }
    if ((x = hit('[data-cal-del]'))) { deleteItem(x.dataset.calDel); return; }
    if ((x = hit('[data-cal-done]'))) { toggleDone(x.dataset.calDone, x.dataset.calAt); return; }
    if ((x = hit('[data-cal-schedule]'))) { var ms = mail.find(function (y) { return y.id === x.dataset.calSchedule; }); if (ms) addFromMail(ms); return; }
    // Settings
    var st = hit('[data-setting]');
    if (st) {
      if (st.dataset.setting === 'digest-preview') {
        st.disabled = true;
        callApi({ action: 'digest' }).then(function (r) { serverState.digest = r.preview; saveState(); render(); }).catch(function (err) { toast(err.message); st.disabled = false; });
        return;
      }
      handleSetting(st.dataset.setting, st);
      return;
    }
    if (hit('[data-ask-retry]')) { render(); return; }
    if ((x = hit('[data-ask-ai]'))) {
      var ar = parseRoute(), ares = askResults(ar.q, ar.f);
      if (!ares) return;
      var alist = ares.list.slice(0, ASK_SHOW).map(function (y) { return y.m; }), asent = alist.filter(function (mm) { return mm.section !== 'otp' && mm.section !== 'junk' && mm.section !== 'scam'; }).slice(0, 6), slot = $('#ai-sum');
      x.disabled = true; x.textContent = 'Writing…';
      mailActions.summarize(ar.q, alist).then(function (r) {
        if (!slot || parseRoute().name !== 'ask') return;
        var html = esc(r.text).replace(/\[(\d)\]/g, function (all, n) { var mm = asent[Number(n) - 1]; return mm ? '<a href="#/mail/' + esc(mm.id) + '" title="' + esc(shortTitle(mm.subject)) + '">[' + n + ']</a>' : all; });
        slot.innerHTML = '<p class="lead ai-text">' + html.replace(/\n+/g, '<br>') + '</p><p class="hint">AI summary, ' + esc(SMAI.label(r.via)) + '. Based on the first part of ' + asent.length + ' email' + (asent.length === 1 ? '' : 's') + '. Check the source mail.</p>';
      }).catch(function () { if (slot) slot.innerHTML = '<p class="hint">' + esc(SMAI.sorry()) + ' The list below is still correct.</p>'; });
      return;
    }
    if (hit('[data-customize]')) { customizeDialog(); return; }
    if (hit('[data-compose-more]')) { openCompose(); return; }
    if ((x = hit('[data-theme-pick]'))) { setTheme(x.dataset.themePick); render(); return; }
    // Not [data-density]: <html> carries that, so every click would match it.
    if ((x = hit('[data-density-pick]'))) { density = x.dataset.densityPick === 'compact' ? 'compact' : 'comfortable'; localStorage.setItem('sm-density', density); applyDensity(); render(); return; }

    // Reading view
    var route = parseRoute();
    if (route.name !== 'mail') return;
    var m = mail.find(function (y) { return y.id === route.id; });
    if (!m) return;
    if ((x = hit('[data-date-miss]'))) { reportDate(m, x.dataset.dateMiss); return; }
    if (hit('[data-date-ok]')) {
      dateFix[m.id] = { ok: 1 }; senderTrust[m.from] = Math.max(0, senderTrust[m.from] || 0) + 1;
      store.set('sm-datefix', dateFix); store.set('sm-trust', senderTrust);
      m.deadlineSure = true; render(); redrawDate(m); toast('Thanks. Dates from ' + (m.fromName || m.from) + ' will show as confirmed.'); return;
    }
    if (hit('[data-date-fix]')) { dateFixDialog(m); return; }
    if (hit('[data-date-ics]')) { downloadIcs(m); return; }
    if ((x = hit('[data-date-ai]'))) { askAiDate(m, x); return; }
    if ((x = hit('[data-date-ai-use], [data-date-use]'))) {
      dateFix[m.id] = { at: x.dataset.dateAiUse || x.dataset.dateUse, was: m.deadline, ai: x.dataset.dateAiUse ? 1 : 0 };
      store.set('sm-datefix', dateFix); applyFixes([m]); mergeKey = null; render(); redrawDate(m);
      toast('Date changed to ' + whenText(m.deadline) + '.'); return;
    }
    if ((x = hit('[data-act]')) && x.dataset.act === 'pin') {
      m = mail.find(function (y) { return y.id === parseRoute().id; });
      if (m) { togglePin(m); x.setAttribute('aria-pressed', String(!!m.pinned)); toast(m.pinned ? 'Pinned. Find it under Pinned.' : 'Unpinned'); renderNav(parseRoute()); }
      return;
    }
    if ((x = hit('[data-act]')) && x.dataset.act === 'star') {
      m.starred = !m.starred; syncFlag(m, 'starred'); saveFlags(m); x.setAttribute('aria-pressed', m.starred);
      toast(m.starred ? 'Starred' : 'Star removed'); return;
    }
    if ((x = hit('[data-mail-more]'))) {
      popMenu(x, [['unread', 'mail', 'Mark unread'], ['pin', 'pin', m.pinned ? 'Unpin' : 'Pin'], ['cal', 'calendar', 'Add to calendar'], ['move', 'move', 'Move to…'], ['junk', 'archive', 'Move to Everything else'], ['gmail', 'external', 'Open in Gmail']].filter(function (a) {
        return a[0] !== 'junk' || catOf(m) !== 'else'; // already there
      }).map(function (a) {
        return '<button type="button" role="menuitem" data-mail-act="' + a[0] + '">' + icon(a[1]) + a[2] + '</button>';
      }).join(''), 'More actions');
      return;
    }
    if (hit('[data-hdr-pop]')) { headerPopover(hit('[data-hdr-pop]'), m); return; }
    if (hit('[data-unsub]')) { unsubDialog(m); return; }
    if (hit('[data-reply]')) { openComposer(m, 'reply'); return; }
    if (hit('[data-replyall]')) { openComposer(m, 'replyall'); return; }
    if (hit('[data-forward]')) { openComposer(m, 'forward'); return; }
    if (hit('[data-reply-ai]')) {
      var btn = hit('[data-reply-ai]');
      popMenu(btn, '<div class="menu-label">Tone</div>' + [['short', 'Short'], ['polite', 'Polite'], ['detailed', 'Detailed']].map(function (f) { return '<button type="button" role="menuitem" data-ai-tone="' + f[0] + '">' + f[1] + '</button>'; }).join(''), 'Reply with AI');
      menuEl.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-ai-tone]');
        if (!b) return;
        closeMenu();
        toast('Writing a draft…');
        mailActions.replyWithAI(m, b.dataset.aiTone).then(function (r) { if (openComposer(m, 'reply', r.text)) toast('Draft ready (' + SMAI.label(r.via) + SMAI.because(r) + '). Check and edit it before sending.'); });
      });
      return;
    }
    if (hit('[data-view-original]')) { var rs = readerState[m.id] = readerState[m.id] || {}; rs.original = !rs.original; loadReader(m); return; }
    if ((x = hit('[data-att]'))) { var box = $('#reader'); var file = box && box._files && box._files[Number(x.dataset.att)]; if (file) openAttachment(m, file); return; }
    if ((x = hit('[data-att-dates]'))) { var bd = $('#reader'); var fd = bd && bd._files && bd._files[Number(x.dataset.attDates)]; var hd = $('[data-pv="' + x.dataset.attDates + '"]'); if (fd && hd) findPdfDates(m, fd, hd); return; }
    if ((x = hit('[data-att-preview]'))) { var bx = $('#reader'); var fl = bx && bx._files && bx._files[Number(x.dataset.attPreview)]; var host = $('[data-pv="' + x.dataset.attPreview + '"]'); if (fl && host) previewAttachment(m, fl, host); return; }
    if ((x = hit('[data-pv-close]'))) { x.closest('.preview-host').innerHTML = ''; return; }
    if ((x = hit('[data-images]'))) {
      if (x.dataset.images === 'always') { imagesOk[m.from] = 1; store.set('sm-img-ok', imagesOk); }
      (readerState[m.id] = readerState[m.id] || {}).images = true;
      loadReader(m); return;
    }
    if (hit('[data-reader-retry]')) { delete readerCache[m.id]; loadReader(m); }
  });
  // j / k: next and previous email. "/" focuses search. c: compose.
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || dlg || comp || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (parseRoute().name === 'mail' && (e.key === 'j' || e.key === 'k')) {
      var a = document.querySelector('.rd-top a[aria-label="' + (e.key === 'j' ? 'Next email' : 'Previous email') + '"]');
      if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); }
    }
    if (e.key === 'c') { e.preventDefault(); openCompose(); }
    if (e.key === '/') { var s = $('[data-list-search]') || $('#ask-in'); if (s) { e.preventDefault(); s.focus(); } }
  });

  // ---------- Start ----------
  // What is on screen besides the mail: messages from the admins, and what this person may see (Admin, the move card).
  var lastData = '', lastLog = '';
  function serverSig() { return JSON.stringify([annItems(), !!serverState.admin, !!serverState.moveNeeded, !!serverState.loading, !!serverState.aiOff]); }
  function apply(list) {
    list = keepPending(list || []);
    var sig = JSON.stringify(list) + JSON.stringify(otpData) + serverSig();
    var newCount = loaded ? list.filter(function (m) { return !mail.some(function (x) { return x.id === m.id; }); }).length : 0;
    mail = applyFixes(list);
    if (api && window.SMStats) SMStats.seeMail(mail);
    var first = !loaded;
    loaded = true;
    if (!api) seedLog();
    // Re-draw only when something changed, so the page doesn't jump while you read.
    // The activity log can change while the mail stays the same: that matters only on its own page.
    var log = JSON.stringify(activity), logNew = log !== lastLog && parseRoute().name === 'activity';
    lastLog = log;
    if (sig !== lastData || first || logNew) { lastData = sig; render(); }
    if (newCount) toast(newCount === 1 ? '1 new email' : newCount + ' new emails');
  }

  function refresh() {
    return loadMail().then(apply).catch(function (err) {
      console.warn('Could not load mail:', err.message);
      if (!loaded) { loaded = true; render(); }
      if (err.over) return; // Gmail is busy: said already (GM.onBusy)
      if (err.expired) return; // the "Session expired" note is showing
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
  if (cache) { mail = Array.isArray(cache.mail) ? cache.mail : []; applyFixes(mail); activity = cache.log || []; loaded = true; lastData = JSON.stringify(mail) + 'null' + serverSig(); lastLog = JSON.stringify(activity); }
  if (parseRoute().name === 'mail' && history.state) mailFrom = history.state.mailFrom || null; // after a reload
  render();
  var boot = $('#boot'); if (boot) boot.remove(); // the first-paint screen in index.html
  reopenDraft();
  // Live updates: while the app is open it keeps asking "anything new?" (a tiny check, back to back).
  // New mail, stars and read/unread from any device show up within about 5 seconds with Google sign-in (S2, review 10).
  // How often: app/poll.js. Never back to back (B9); at once when you come back to the app (focus, the tab shows
  // again, back online); after a failed check it waits longer.
  var liveHid = '', liveTimer = null, liveBusy = false, liveFails = 0, liveAt = 0;
  function quickOnce() {
    return callApi({ action: 'quick', hid: liveHid }).then(function (r) {
      if (r.hid) liveHid = r.hid;
      if (r.changed && r.mail) apply(useData(r));
    });
  }
  function liveCheck() {
    clearTimeout(liveTimer); liveTimer = null;
    if (!api || document.hidden || liveBusy) return;
    liveBusy = true;
    quickOnce().then(function () { liveFails = 0; }, function () { liveFails++; }).then(function () {
      liveBusy = false; liveAt = Date.now();
      if (api && !document.hidden) liveTimer = setTimeout(liveCheck, SMPoll.delay(liveFails, !!(api && api.google)));
    });
  }
  // If the checks stopped while the app was hidden, coming back always starts them again (S2: before, coming back
  // within 5 seconds of the last check left them stopped until the next time you switched away and back).
  function liveBack() { if (api && !document.hidden && !liveBusy && (!liveTimer || !SMPoll.soon(liveAt))) liveCheck(); }
  refresh().then(liveCheck).then(syncPush);
  document.addEventListener('visibilitychange', liveBack);
  window.addEventListener('focus', liveBack);
  window.addEventListener('online', liveBack);
  // Reminders: now, every 30 seconds, and when you come back to the app (they need the app open).
  checkReminders();
  setInterval(checkReminders, 30e3);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkReminders(); });
  // Today's three counts (app/stats.js), once a day, after the app has settled.
  setTimeout(function () { if (window.SMStats) SMStats.flush(); }, 15000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && window.SMStats) SMStats.flush(); });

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
    // A window left open keeps the version it started with. When a new version takes over, load it
    // (unless you are typing something), and look for a new version each time the app comes back into view.
    var hadSW = !!navigator.serviceWorker.controller, swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadSW) { hadSW = true; return; } // the first install, not an update
      if (swReloading) return;
      var typing = [].some.call(document.querySelectorAll('textarea, input[type="text"], input[type="search"], [contenteditable="true"]'), function (el) { return String(el.value || el.textContent || '').trim(); });
      if (typing) { toast('A new version of Smart Mail is ready. It loads the next time you open the app.'); return; }
      swReloading = true;
      location.reload();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) return r.update(); }).catch(function () {});
    });
  }
})();
