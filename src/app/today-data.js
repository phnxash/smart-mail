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

