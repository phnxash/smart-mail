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

