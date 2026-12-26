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
