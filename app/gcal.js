// Smart Mail - Google Calendar sync (optional, off until you turn it on in Settings).
// Your deadlines and your own calendar items go into one calendar called "Smart Mail" in your Google Calendar,
// so Google can remind you on your phone even when Smart Mail is closed.
// The permission is only "calendars this app makes" (calendar.app.created): Smart Mail cannot see or change
// any of your other calendars. It only adds, changes and removes events in its own calendar.
// No browser needed, so tests/gcal.test.js runs it in Node with a made-up Calendar.
//
// want({ mail, items, origin, tz }) -> the events the calendar should have: [{ key, h, end, body }]
//   mail:  [{ id, title, start, kind: 'deadline'|'event', sure, from }] (dates found in your mail)
//   items: your own calendar items (see calendar-items.js)
// plan(want, synced, now) -> { add, change, remove, forget }
// sync(state, want, request, now, tz) -> Promise<{ state, added, changed, removed, more, error }>
//   request(method, path, body) -> Promise<{ status, data }>; it may throw (an expired key), which is passed on.
// removeCalendar(state, request) -> Promise<fresh state>: deletes only the "Smart Mail" calendar.
(function (root) {
  'use strict';
  var SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
  var NAME = 'Smart Mail';
  var MIN = 60000, DAY = 864e5, MAX_OPS = 40, KEEP_BACK = 30 * DAY, FOREVER = 8.64e15;

  // Google event ids may use only a-v and 0-9. The item's key in hex (0-9a-f) fits, and is the same every
  // time, so two devices (or a second try) update one event instead of making two.
  function eventId(key) {
    var s = unescape(encodeURIComponent(String(key))), out = 'sm';
    for (var i = 0; i < s.length && out.length < 1000; i++) out += ('0' + s.charCodeAt(i).toString(16)).slice(-2);
    return out;
  }
  function fingerprint(o) {
    var s = JSON.stringify(o), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + s.length.toString(36);
  }
  function valid(iso) { var t = new Date(iso).getTime(); return isFinite(t) ? t : null; }
  function ymd(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function popups(list) { return { useDefault: false, overrides: list.map(function (m) { return { method: 'popup', minutes: m }; }) }; }
  // Repeats, written the way Google Calendar reads them. A monthly item on the 29th-31st falls on the last
  // day of a shorter month, as in the app (remind.js): "the last of the days 28 to 31 that the month has".
  function rrule(repeat, start) {
    if (repeat === 'daily') return ['RRULE:FREQ=DAILY'];
    if (repeat === 'weekly') return ['RRULE:FREQ=WEEKLY'];
    if (repeat !== 'monthly') return null;
    var d = new Date(start).getDate();
    if (d < 29) return ['RRULE:FREQ=MONTHLY'];
    var days = []; for (var i = 28; i <= d; i++) days.push(i);
    return ['RRULE:FREQ=MONTHLY;BYMONTHDAY=' + days.join(',') + ';BYSETPOS=-1'];
  }
  function entry(key, body, end) {
    body.id = eventId(key);
    body.extendedProperties = { private: { smartMail: key } };
    return { key: key, h: fingerprint(body), end: end, body: body };
  }

  function want(o) {
    var origin = String(o.origin || ''), tz = o.tz || 'UTC', out = [], items = o.items || [];
    var linked = {};
    items.forEach(function (c) { if (c && c.mailId) linked[c.mailId] = 1; });
    (o.mail || []).forEach(function (m) {
      var t = valid(m.start);
      if (t === null || linked[m.id]) return;
      var deadline = m.kind === 'deadline', end = t + (deadline ? 30 : 60) * MIN, link = origin + '/#/mail/' + m.id;
      var body = {
        summary: (m.sure === false ? 'Check date: ' : '') + String(m.title || 'Date from your mail').slice(0, 200),
        description: 'From: ' + String(m.from || 'your mail').slice(0, 120) + '\nOpen in Smart Mail: ' + link +
          (m.sure === false ? '\n\nSmart Mail is not sure about this date. Check the email before you rely on it.' : ''),
        start: { dateTime: new Date(t).toISOString(), timeZone: tz }, end: { dateTime: new Date(end).toISOString(), timeZone: tz },
        reminders: popups(deadline ? [1440, 60] : [60]),
        transparency: deadline ? 'transparent' : 'opaque', status: 'confirmed'
      };
      if (/^https:\/\//.test(origin)) body.source = { title: NAME, url: link };
      out.push(entry('m:' + m.id, body, end));
    });
    items.forEach(function (c) {
      var t = c && valid(c.start), rule = c && rrule(c.repeat, c.start);
      if (t === null || !c || (c.done && !rule)) return;
      var endT = valid(c.end), body = {
        summary: String(c.title || 'Smart Mail item').slice(0, 200),
        description: (c.notes ? String(c.notes).slice(0, 1000) + '\n\n' : '') + 'Added in Smart Mail' + (c.mailId && origin ? ': ' + origin + '/#/mail/' + c.mailId : '.'),
        reminders: popups(c.remind === '' || c.remind == null || !isFinite(Number(c.remind)) ? [] : [Number(c.remind)]),
        transparency: c.type === 'event' ? 'opaque' : 'transparent', status: 'confirmed'
      }, end;
      if (c.allDay) {
        var last = endT !== null && endT > t ? endT : t;
        body.start = { date: ymd(t) };
        body.end = { date: ymd(new Date(last).setHours(12) + DAY) };
        end = new Date(last).setHours(23, 59);
      } else {
        end = endT !== null && endT > t ? endT : t + 60 * MIN;
        body.start = { dateTime: new Date(t).toISOString(), timeZone: tz };
        body.end = { dateTime: new Date(end).toISOString(), timeZone: tz };
      }
      if (rule) { body.recurrence = rule; end = FOREVER; }
      out.push(entry('c:' + c.id, body, end));
    });
    return out;
  }

  // What to do. Something no longer wanted (marked done, deleted, its date removed) is removed only when it is
  // still to come: past events stay in your calendar as a record, and the app just forgets them.
  function plan(list, synced, now) {
    var p = { add: [], change: [], remove: [], forget: [] }, seen = {};
    synced = synced || {};
    list.forEach(function (w) {
      seen[w.key] = 1;
      var s = synced[w.key];
      if (!s) { if (w.end >= now - KEEP_BACK) p.add.push(w); }
      else if (s.h !== w.h) p.change.push(w);
    });
    Object.keys(synced).forEach(function (k) {
      if (seen[k]) return;
      if (synced[k].end > now) p.remove.push(k); else p.forget.push(k);
    });
    return p;
  }

  function fresh() { return { calId: '', synced: {} }; }
  function copy(state) {
    var s = { calId: (state && state.calId) || '', synced: {} };
    var from = (state && state.synced) || {};
    Object.keys(from).forEach(function (k) { s.synced[k] = from[k]; });
    return s;
  }
  function refused(r) {
    var msg = r && r.data && r.data.error && r.data.error.message;
    var e = new Error(msg ? 'Google Calendar refused: ' + msg : 'Google Calendar error ' + (r && r.status));
    e.refused = true;
    return e;
  }
  function CalendarGone() { var e = new Error('The Smart Mail calendar is gone'); e.gone = true; return e; }
  function ok(r) { return r && r.status >= 200 && r.status < 300; }

  function sync(state, list, request, now, tz, again) {
    var s = copy(state), out = { state: s, added: 0, changed: 0, removed: 0, more: false, error: '' };
    var made = s.calId ? Promise.resolve() : request('POST', 'calendars', {
      summary: NAME, description: 'Dates and reminders from Smart Mail. Smart Mail changes only this calendar. Turn it off in Smart Mail Settings.', timeZone: tz || 'UTC'
    }).then(function (r) { if (!ok(r) || !r.data || !r.data.id) throw refused(r); s.calId = r.data.id; s.synced = {}; });
    return made.then(function () {
      var p = plan(list, s.synced, now), base = 'calendars/' + encodeURIComponent(s.calId) + '/events';
      p.forget.forEach(function (k) { delete s.synced[k]; });
      var ops = p.add.map(function (w) { return ['add', w]; }).concat(p.change.map(function (w) { return ['change', w]; }), p.remove.map(function (k) { return ['remove', k]; }));
      out.more = ops.length > MAX_OPS;
      function remember(w) { s.synced[w.key] = { id: w.body.id, h: w.h, end: w.end }; }
      function put(w) {
        return request('PUT', base + '/' + w.body.id, w.body).then(function (r) {
          if (ok(r)) { remember(w); return true; }
          if (r.status === 404 || r.status === 410) return false;
          throw refused(r);
        });
      }
      function insert(w) {
        return request('POST', base, w.body).then(function (r) {
          if (ok(r)) { remember(w); return; }
          if (r.status === 409) return put(w).then(function (done) { if (!done) throw CalendarGone(); }); // already there (another device)
          if (r.status === 404) throw CalendarGone();
          throw refused(r);
        });
      }
      var step = {
        add: function (w) { return insert(w).then(function () { out.added++; }); },
        // Deleted by hand in Google Calendar: it is added again.
        change: function (w) { return put(w).then(function (done) { return done || insert(w); }).then(function () { out.changed++; }); },
        remove: function (k) {
          return request('DELETE', base + '/' + s.synced[k].id).then(function (r) {
            if (!ok(r) && r.status !== 404 && r.status !== 410) throw refused(r);
            delete s.synced[k]; out.removed++;
          });
        }
      };
      return ops.slice(0, MAX_OPS).reduce(function (chain, op) { return chain.then(function () { return step[op[0]](op[1]); }); }, Promise.resolve());
    }).then(function () { return out; }, function (e) {
      // You deleted the "Smart Mail" calendar in Google Calendar: it is made again, once.
      if (e && e.gone && !again) return sync(fresh(), list, request, now, tz, true);
      if (e && e.refused) { out.error = e.message; return out; }
      throw e;
    });
  }

  function removeCalendar(state, request) {
    if (!state || !state.calId) return Promise.resolve(fresh());
    return request('DELETE', 'calendars/' + encodeURIComponent(state.calId)).then(function (r) {
      if (!ok(r) && r.status !== 404 && r.status !== 410) throw refused(r);
      return fresh();
    });
  }
  function hasScope(granted) { return String(granted || '').split(/\s+/).indexOf(SCOPE) >= 0; }

  var API = { SCOPE: SCOPE, NAME: NAME, eventId: eventId, want: want, plan: plan, sync: sync, fresh: fresh, removeCalendar: removeCalendar, hasScope: hasScope };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMGcal = API;
})(this);
