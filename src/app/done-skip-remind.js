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

