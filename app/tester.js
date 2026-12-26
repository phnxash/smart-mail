// Test mode: open the app with #tester at the end of the link.
// It signs in a made-up account (Test Student) with made-up mail, so anyone can try every screen.
// Nothing leaves this browser tab: no Gmail, no Smart Mail server, no real mail is sent.
// Everything it saves is kept in this tab only (sessionStorage) and is gone when the tab closes.
(function () {
  var on = false;
  try { on = /^#tester\b/.test(location.hash) || sessionStorage.getItem('sm-tester') === '1'; } catch (e) { return; }
  if (!on) return;
  sessionStorage.setItem('sm-tester', '1');
  // #tester/mail/t-fwd opens that page straight away (any app route can follow #tester).
  if (/^#tester\b/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/' + location.hash.replace(/^#tester\/?/, ''));

  // The app's saved data goes to this tab only, so a real account in the same browser is never touched.
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return window.sessionStorage; } }); } catch (e) { /* old browser */ }

  var ME = { email: 'test.student@example.com', name: 'Test Student' };
  function get(k, f) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
  function set(k, v) { sessionStorage.setItem(k, JSON.stringify(v)); }
  function iso(minsAgo) { return new Date(Date.now() - minsAgo * 60000).toISOString(); }
  function wait(v, ms) { return new Promise(function (r) { setTimeout(function () { r(v); }, ms || 250); }); }
  function uid() { var s = ''; for (var i = 0; i < 32; i++) s += '0123456789abcdef'[Math.floor(Math.random() * 16)]; return s; }

  var EXTRA = [
    { id: 't-news', from: 'news@weekly.example', fromName: 'Tech Weekly', subject: 'This week: three new web features',
      snippet: 'This week: three new web features you can use today. Read more', body: '',
      html: '<table width="600" bgcolor="#0b3d91"><tr><td style="color:#fff;font:bold 24px Arial;padding:20px">Tech Weekly</td></tr></table>' +
        '<table width="600"><tr><td style="padding:16px;font:14px Georgia">Three new <b>web features</b> you can use today. <a href="https://example.com/a">Read more</a></td></tr></table>' +
        '<table width="600"><tr><td style="font:11px Arial;color:#666;padding:10px">You get this because you subscribed. <a href="https://example.com/unsubscribe">Unsubscribe</a></td></tr></table>',
      headers: { listUnsubscribe: '<https://weekly.example/u?id=1>, <mailto:unsub@weekly.example?subject=unsubscribe>', listUnsubscribePost: 'List-Unsubscribe=One-Click', listId: '"Tech Weekly" <list.weekly.example>' },
      date: iso(90), section: 'other', reason: 'Newsletter', read: true, starred: false, pinned: false, deadline: '', deadlineLabel: '', card: '' },
    { id: 't-fwd', from: 'friend@example.com', fromName: 'A Friend', subject: 'Fwd: Hackathon call for entries',
      snippet: 'Forwarded: entries for the hackathon close on 10 March.', body: 'Hi,\n\nSharing this in case you want to join.\n\n---------- Forwarded message ---------\nSubject: Hackathon call for entries\n\nTeams of 2 to 4. Entries close 10 March 2027.\nSubmit at https://example.com/hackathon\n\nThanks',
      date: iso(40), section: 'opportunities', reason: 'Opportunity words: hackathon', read: false, starred: false, pinned: false,
      deadline: '2027-03-10T09:00:00.000Z', deadlineLabel: 'Entries close', card: '',
      attachments: [{ name: 'hackathon-rules.txt', type: 'text/plain', size: 64, data: btoa('Rules: teams of 2 to 4. Be kind. Have fun.\n') }] }
  ];

  function data() {
    var d = get('sm-t-data', null);
    if (d) return d;
    var mail = EXTRA.concat(window.SAMPLE_MAIL || []).map(function (m) { return Object.assign({}, m); });
    d = { mail: mail, log: [{ at: iso(5), text: 'Test mode: signed in as ' + ME.email + ' (a made-up account).' }], corrections: {},
      members: [
        { member: uid(), name: ME.name, email: ME.email, status: 'active', devices: 1, role: 'owner', fixed: true, joined: iso(60 * 24 * 30), lastSeen: iso(1) },
        { member: uid(), name: 'Sample Admin', email: 'sample.admin@example.com', status: 'active', devices: 2, role: 'admin', fixed: false, joined: iso(60 * 24 * 20), lastSeen: iso(60 * 3) },
        { member: uid(), name: 'Sample Member', email: 'sample.member@example.com', status: 'active', devices: 1, role: 'member', fixed: false, joined: iso(60 * 24 * 7), lastSeen: iso(60 * 26) },
        { member: uid(), name: 'Paused Member', email: 'paused.member@example.com', status: 'blocked', devices: 1, role: 'member', fixed: false, joined: iso(60 * 24 * 3), lastSeen: iso(60 * 50) }
      ],
      ann: [{ id: uid(), text: 'Welcome to the test version of Smart Mail. Everything here is made up.', pinned: true, at: iso(60), expires: '', by: ME.email, updated: iso(60) }],
      audit: [{ at: iso(60), by: ME.email, action: 'announcement added', target: '', detail: 'Welcome to the test version…' }] };
    set('sm-t-data', d);
    return d;
  }
  function save(d) { set('sm-t-data', d); }
  function annList(d) {
    var now = Date.now();
    return d.ann.slice().sort(function (a, b) { return (b.pinned - a.pinned) || (b.at < a.at ? -1 : 1); }).map(function (a) {
      return Object.assign({}, a, { expired: !!(a.expires && Date.parse(a.expires) < now) });
    });
  }
  function live(d) { return annList(d).filter(function (a) { return !a.expired; }).slice(0, 5).map(function (a) { return { id: a.id, text: a.text, pinned: a.pinned, at: a.at, expires: a.expires }; }); }
  function audit(d, action, target, detail) { d.audit.unshift({ at: new Date().toISOString(), by: ME.email, action: action, target: target || '', detail: detail || '' }); }
  function find(d, id) { return d.mail.filter(function (m) { return m.id === id; })[0]; }
  // The sorter's section names (as in backend/Sorter.js).
  var NAMES = { academics: 'Exams & Academics', opportunities: 'Opportunities', personal: 'Personal', otp: 'OTPs & Codes', other: 'Other', junk: 'Junk', scam: 'Possible scams' };
  // The names on screen, for the activity log.
  var SHOWN = { academics: 'Courses', opportunities: 'Opportunities', personal: 'People', otp: 'OTPs & passwords', other: 'Everything else', junk: 'Junk', scam: 'Possible scams' };
  var undos = {}; // what each move did, for Undo

  function call(p) {
    var a = p.action, d = data();
    if (a === 'list' || a === 'quick') {
      if (a === 'quick' && p.hid === 'test') return wait({ ok: true, changed: false, hid: 'test' }, 2000);
      var ann = live(d);
      var off = d.sw || {};
      return wait({ ok: true, loading: !!get('sm-t-loading', false), aiOff: off.ai === 'off', mail: d.mail, log: d.log.slice(0, 200), paused: false, otp: null, notify: null, devices: 0, digest: null,
        admin: true, role: 'owner', announcement: ann[0] || null, announcements: ann, google: true, email: ME.email, changed: true, hid: 'test' });
    }
    if (a === 'sortNow') return wait({ ok: true, added: 0 }, 600);
    if (a === 'flag') {
      var m = find(d, p.id);
      if (!m) return wait({ ok: false, error: 'Email not found' });
      m[p.field] = p.value === 'true' || p.value === true; save(d);
      return wait({ ok: true }, 120);
    }
    // Move to…: this email only, or all mail from the sender (then new mail from them too), as the real one.
    if (a === 'move') {
      var mm = find(d, p.id);
      if (!mm || !Object.prototype.hasOwnProperty.call(NAMES, p.section)) return wait({ ok: false, error: 'Email not found' });
      var all = p.scope !== 'one', from = SHOWN[mm.section] || SHOWN.other;
      var u = { sender: mm.from, all: all, had: Object.prototype.hasOwnProperty.call(d.corrections, mm.from), rule: d.corrections[mm.from], items: [] };
      if (all) d.corrections[mm.from] = NAMES[p.section];
      d.mail.forEach(function (x) {
        if ((all ? x.from !== mm.from : x.id !== mm.id) || x.section === p.section) return;
        u.items.push({ id: x.id, section: x.section, reason: x.reason });
        x.section = p.section;
        x.reason = all ? 'You moved mail from ' + mm.from + ' here' : 'You moved this email here';
      });
      d.log.unshift({ at: new Date().toISOString(), text: 'You moved "' + mm.subject + '" from ' + from + ' to ' + SHOWN[p.section] + (all ? ', with all mail from ' + mm.from + '. New mail from them will go there too.' : ' (this email only).') });
      save(d);
      var key = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      undos[key] = u;
      return wait({ ok: true, moved: u.items.length, failed: 0, undo: key });
    }
    if (a === 'moveBack') {
      var ub = undos[p.undo];
      delete undos[p.undo];
      if (!ub) return wait({ ok: false, error: 'Too late to undo' });
      if (ub.all) { if (ub.had) d.corrections[ub.sender] = ub.rule; else delete d.corrections[ub.sender]; }
      var was = {};
      ub.items.forEach(function (w) { was[w.id] = w; });
      d.mail.forEach(function (x) { var w = was[x.id]; if (w) { x.section = w.section; x.reason = w.reason; } });
      d.log.unshift({ at: new Date().toISOString(), text: 'You undid the move' + (ub.all ? ' of mail from ' + ub.sender : '') + '.' });
      save(d);
      return wait({ ok: true, moved: ub.items.length, failed: 0 });
    }
    if (a === 'members') return wait({ ok: true, owner: ME.email, configAdmins: [], announcement: live(d)[0] || null, announcements: annList(d),
      signIns: d.members.map(function (x, i) { return { at: x.lastSeen, name: x.name, email: x.email, device: i % 2 ? 'Android phone' : 'Windows laptop', first: i === 3 }; }),
      members: d.members }, 400);
    if (a === 'setMember' || a === 'setRole') {
      var who = d.members.filter(function (x) { return x.member === p.member; })[0];
      if (!who) return wait({ ok: false, error: 'Member not found' });
      if (who.fixed) return wait({ ok: false, error: 'Nobody can change the main admin' });
      if (a === 'setRole') { who.role = p.role === 'admin' ? 'admin' : 'member'; audit(d, 'role changed', who.email, who.role); }
      else if (p.status === 'forget') { d.members = d.members.filter(function (x) { return x !== who; }); audit(d, 'member removed', who.email); }
      else { who.status = p.status; audit(d, 'member ' + p.status, who.email); }
      save(d);
      return wait({ ok: true, member: p.member, status: p.status, role: who.role });
    }
    if (a === 'annList') return wait({ ok: true, announcements: annList(d) });
    if (a === 'audit') return wait({ ok: true, audit: d.audit.slice(0, 200) });
    if (a === 'annSave') {
      var text = String(p.text || '').trim().slice(0, 500);
      if (!text) return wait({ ok: false, error: 'Write a message first.' });
      var cur = p.id && d.ann.filter(function (x) { return x.id === p.id; })[0];
      var pinned = p.pinned === true || p.pinned === 'true';
      if (cur) { cur.text = text; cur.pinned = pinned; cur.expires = p.expires || ''; cur.updated = new Date().toISOString(); audit(d, 'announcement edited', '', text.slice(0, 60)); }
      else { cur = { id: uid(), text: text, pinned: pinned, at: new Date().toISOString(), expires: p.expires || '', by: ME.email, updated: '' }; d.ann.push(cur); audit(d, 'announcement added', '', text.slice(0, 60)); }
      save(d);
      return wait({ ok: true, id: cur.id, announcements: annList(d) });
    }
    if (a === 'annDelete') {
      d.ann = d.ann.filter(function (x) { return x.id !== p.id; }); audit(d, 'announcement deleted'); save(d);
      return wait({ ok: true, announcements: annList(d) });
    }
    if (a === 'switches' || a === 'setSwitch') {
      d.sw = d.sw || {};
      if (a === 'setSwitch') { d.sw[p.id] = p.status; audit(d, 'turned ' + p.status + (p.id === 'ai' ? ' the AI' : ' new sign-ups')); save(d); }
      return wait({ ok: true, signupsOff: d.sw.signups === 'off', aiOff: d.sw.ai === 'off' });
    }
    if (a === 'dateMiss') { d.sent = (d.sent || []).concat([{ action: a, kind: p.kind, at: new Date().toISOString() }]).slice(-50); save(d); return wait({ ok: true }, 200); }
    if (a === 'oneClickUnsub') return wait({ ok: true }, 500);
    // Phase 6: counts and the survey are kept in this tab only; the Admin page shows made-up numbers.
    if (a === 'stats' || a === 'survey' || a === 'report') { d.sent = (d.sent || []).concat([{ action: a, at: new Date().toISOString() }]).slice(-50); save(d); return wait({ ok: true }, 200); }
    if (a === 'metrics') return wait({ ok: true, today: new Date().toISOString().slice(0, 10), weeklyActive: 12, returned: 7, startedWeekAgo: 9, deadlinesFound: 41, corrections: 6, reminders: 23, crashes: 1, datesWrong: 2, datesMissing: 1,
      weeks: [{ from: '2026-12-01', to: '2026-12-07', users: 5 }, { from: '2026-12-08', to: '2026-12-14', users: 8 }, { from: '2026-12-15', to: '2026-12-21', users: 10 }, { from: '2026-12-22', to: '2026-12-28', users: 12 }],
      survey: { answers: { yes: 5, no: 1, notyet: 2 }, wrong: [{ at: new Date().toISOString(), text: 'Test mode: a made-up answer. A fee date was a day off.' }] } }, 300);
    return wait({ ok: false, error: 'Not available in test mode.' });
  }

  // A made-up Google Calendar for Calendar sync, kept in this tab (sm-t-gcal). Nothing reaches Google.
  function calFake(method, path, body) {
    var c = get('sm-t-gcal', { cals: {}, n: 0 }), m, res;
    if (method === 'POST' && path === 'calendars') {
      var id = 'test-cal-' + (++c.n) + '@group.calendar.google.com';
      c.cals[id] = { summary: body.summary, events: {} }; res = { status: 200, data: { id: id } };
    } else if ((m = /^calendars\/([^/]+)$/.exec(path)) && method === 'DELETE') {
      var k = decodeURIComponent(m[1]);
      if (c.cals[k]) { delete c.cals[k]; res = { status: 204, data: {} }; } else res = { status: 404, data: {} };
    } else if ((m = /^calendars\/([^/]+)\/events(?:\/([^/?]+))?$/.exec(path))) {
      var cal = c.cals[decodeURIComponent(m[1])], ev = m[2];
      if (!cal) res = { status: 404, data: {} };
      else if (method === 'POST') { if (cal.events[body.id]) res = { status: 409, data: {} }; else { cal.events[body.id] = body; res = { status: 200, data: body }; } }
      else if (method === 'PUT') { if (cal.events[ev]) { cal.events[ev] = body; res = { status: 200, data: body }; } else res = { status: 404, data: {} }; }
      else if (method === 'DELETE') { if (cal.events[ev] && cal.events[ev].status !== 'cancelled') { cal.events[ev].status = 'cancelled'; res = { status: 204, data: {} }; } else res = { status: 410, data: {} }; }
    }
    set('sm-t-gcal', c);
    return wait(res || { status: 400, data: { error: { message: 'Test mode: unknown call' } } }, 120);
  }

  var fake = {
    result: 'ok', tester: true,
    signIn: function () { location.reload(); },
    signOut: function () { sessionStorage.clear(); return Promise.resolve(); },
    call: call,
    post: function (body) {
      if (/^(chat|compose|searchPlan)$/.test(body.action) && (data().sw || {}).ai === 'off') return wait({ ok: false, error: 'ai_off' }, 300);
      if (body.action === 'chat')
        return wait({ ok: true, text: 'Test mode: the AI is not connected here, so this is a placeholder answer. In the real app, your question is answered from your own mail.', model: 'test' }, 600);
      // Reply with AI / Write with AI: a stand-in draft, in that feature's own words.
      if (body.action === 'compose')
        return wait({ ok: true, text: 'Test mode: the AI is not connected here, so this is a stand-in draft. In the real app, the AI writes the email for you to check and change before you send it.', model: 'test' }, 600);
      // Smart search: a stand-in for the AI that reads the words like the app does, after a short wait.
      if (body.action === 'searchPlan') return wait(window.SMSearch ? { ok: true, plan: SMSearch.toAi(SMSearch.parse(body.text)) } : { ok: false, error: 'busy' }, 700);
      if (body.action === 'send') return wait({ ok: true, id: 'test-sent' }, 500);
      return call(body);
    },
    send: function () { return wait({ ok: true, id: 'test-sent', threadId: 'test' }, 600); }, // nothing is really sent
    message: function (id) {
      var m = find(data(), id) || {};
      return wait({ ok: true, id: id, threadId: id, labels: [], headers: Object.assign({ from: (m.fromName || '') + ' <' + (m.from || '') + '>', to: ME.email, subject: m.subject || '', date: m.date || '' }, m.headers || {}),
        text: m.body || m.snippet || '', html: m.html || '', attachments: m.attachments || [] }, 200);
    },
    attachment: function (id, attId) {
      var m = find(data(), id) || {}, at = (m.attachments || []).filter(function (x) { return x.id === attId || x.name === attId; })[0];
      return wait({ ok: true, data: (at && at.data) || '', size: (at && at.size) || 0 });
    },
    bodies: function (ids) { var d = data(); return wait(ids.map(function (id) { var m = find(d, id); return m ? (m.body || m.snippet || '') : ''; })); },
    // Google Calendar sync: the permission is given at once, and the calendar is made up (sm-t-gcal).
    calendar: calFake,
    hasCalendar: function () { return !!get('sm-t-calok', false); },
    askCalendar: function () { set('sm-t-calok', true); return wait(true, 200); },
    signedIn: function () { return true; },
    email: function () { return ME.email; }
  };
  // google.js sets window.GM later; keep the made-up account instead.
  Object.defineProperty(window, 'GM', { configurable: true, get: function () { return fake; }, set: function () {} });
  set('sm-google', { email: ME.email, name: ME.name });
  set('sm-me', ME.email);
  if (!get('sm-profile', null)) set('sm-profile', { name: ME.name });

  // A small label so it is clear this is not a real account: under the logo on wide screens,
  // a thin strip at the top on phones (the sidebar is hidden there). It never covers anything.
  document.addEventListener('DOMContentLoaded', function () {
    function tag(cls) {
      var t = document.createElement('div');
      t.className = 'tester-tag ' + cls;
      t.textContent = 'Test mode · made-up account';
      t.title = 'Made-up account and mail. Nothing is sent and nothing leaves this tab.';
      return t;
    }
    var brand = document.querySelector('.sidebar .brand');
    if (brand) brand.parentNode.insertBefore(tag('side'), brand.nextSibling);
    var skip = document.querySelector('.skip-link');
    document.body.insertBefore(tag('strip'), skip ? skip.nextSibling : document.body.firstChild);
  });
})();
