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
