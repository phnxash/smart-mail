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

