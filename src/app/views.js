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

