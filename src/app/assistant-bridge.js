  // ---------- Mail Assistant bridge (chat.js) ----------
  window.SM = {
    mail: function () { return mail; },
    sections: SECTIONS,
    route: parseRoute,
    mode: function () { return !api ? 'demo' : api.google ? 'google' : 'link'; },
    me: function () { return (GM && GM.email && GM.email()) || store.get('sm-me', '') || ''; },
    card: parseCard,
    toast: function (t) { toast(t); },
    // opt.signal (an AbortController's) cancels the request, for Stop in the Mail Assistant.
    post: function (body, opt) {
      if (api && api.google) return GM.post(body, opt);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      body.token = api.token;
      return fetch(api.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: opt && opt.signal })
        .then(function (r) { return r.json(); });
    },
    bodies: function (ids) { return api && api.google && GM.bodies ? GM.bodies(ids) : Promise.resolve([]); },
    // An action the assistant suggests (a calendar item or a reminder): opens the filled-in form; nothing is
    // saved until you tap Save.
    propose: function (preset) {
      var p = preset || {}, t = new Date(p.start);
      if (isNaN(t)) return;
      newDialog({ title: String(p.title || '').slice(0, 120), type: TYPE_LABEL[p.type] ? p.type : 'reminder', start: t.toISOString(),
        end: p.end && !isNaN(new Date(p.end)) ? new Date(p.end).toISOString() : '', remind: p.remind == null ? (p.type === 'reminder' ? 0 : '') : p.remind,
        notes: String(p.notes || '').slice(0, 1000), mailId: p.mailId && mail.some(function (x) { return x.id === p.mailId; }) ? p.mailId : '' });
    },
    // Sends an email from your own account. Only called after you tap Send and confirm.
    send: function (mailOut) {
      // A reply written by the assistant on an email page stays in that conversation.
      var rt = parseRoute(), rc = rt.name === 'mail' && readerCache[rt.id];
      if (rc && !mailOut.threadId && /^re:/i.test(mailOut.subject || '') && rc.headers) {
        mailOut.threadId = rc.threadId; mailOut.inReplyTo = rc.headers.messageId; mailOut.references = rc.headers.references;
      }
      if (api && api.google) return GM.send(mailOut);
      if (!api || !api.url) return Promise.reject(new Error('demo'));
      return window.SM.post({ action: 'send', to: mailOut.to, cc: mailOut.cc || '', bcc: mailOut.bcc || '', subject: mailOut.subject, body: mailOut.body,
        html: mailOut.html || '', attachments: mailOut.attachments || [],
        threadId: mailOut.threadId || '', inReplyTo: mailOut.inReplyTo || '', references: mailOut.references || '' })
        .then(function (r) { if (!r.ok) throw new Error(r.error || 'failed'); return r; });
    }
  };

