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

