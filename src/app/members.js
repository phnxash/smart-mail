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
