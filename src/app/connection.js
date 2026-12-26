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

