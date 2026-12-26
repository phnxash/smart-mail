  // ---------- Compose (docked bottom right; full screen on phones) ----------
  function addrOnly(list) {
    return String(list || '').split(',').map(function (x) { var mm = /<([^>]+)>/.exec(x); return (mm ? mm[1] : x).trim(); })
      .filter(function (x) { return /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(x); });
  }
  function myAddr() { return String((GM && GM.email && GM.email()) || store.get('sm-me', '') || '').toLowerCase(); }
  var EMAIL_RE = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[a-z]{2,}$/i;
  var LIMIT = 25 * 1024 * 1024;
  var comp = null;
  function replyState(m, kind, body) {
    var r = readerCache[m.id] || { headers: {} }, h = r.headers || {}, me = myAddr();
    var to = [], cc = [], subj = String(h.subject || m.subject || '');
    if (kind === 'forward') subj = /^fwd?:/i.test(subj) ? subj : 'Fwd: ' + subj;
    else {
      to = addrOnly(h.replyTo || h.from || m.from); if (!to.length) to = [m.from];
      if (kind === 'replyall') cc = addrOnly(h.to).concat(addrOnly(h.cc)).filter(function (x) { return x.toLowerCase() !== me && to.indexOf(x) < 0; });
      subj = /^re:/i.test(subj) ? subj : 'Re: ' + subj;
    }
    var quoteText = String(r.text || '').trim() || (r.html ? htmlToText(r.html) : '') || m.snippet || '';
    var tail = kind === 'forward'
      ? '\n\n---------- Forwarded message ---------\nFrom: ' + (h.from || m.from) + '\nDate: ' + (h.date || fullDate(m.date)) + '\nSubject: ' + (h.subject || m.subject) + '\nTo: ' + (h.to || '') + '\n\n' + quoteText.slice(0, 8000)
      : '\n\nOn ' + fullDate(m.date) + ', ' + (m.fromName || m.from) + ' wrote:\n' + quoteText.slice(0, 4000).split('\n').map(function (l) { return '> ' + l; }).join('\n');
    var carried = kind !== 'forward' ? [] : (r.attachments || []).filter(function (a) { return a.id || a.data; }).map(function (a) {
      return { name: a.name, size: a.size || 0, type: a.type, remote: { mid: m.id, att: a } };
    });
    return { kind: kind, mid: m.id, to: to, cc: cc, bcc: [], subject: subj, body: body || '', tail: tail,
      thread: r.threadId || m.thread || '', irt: h.messageId || '', refs: h.references || '', atts: carried };
  }
  // Every message has its own draft (app/drafts.js): one new message, and a reply, reply all and forward for each
  // email. Opening one keeps the draft that was open. A saved draft opens again, and is replaced only if you say so.
  // Returns false when it opened your saved draft instead of the new start (init).
  function openCompose(init) {
    var other = '';
    if (comp && !comp.closing) {
      other = comp.pending ? 'Not sent. The message you had open is kept as a draft on this device.' : hasContent() ? 'The draft you had open is saved on this device.' : '';
      saveDraft(); destroyCompose(true);
    }
    var pick = SMDrafts.choose(drafts(), init), saved = pick.saved;
    if (pick.ask) {
      var what = pick.key === 'new' ? 'new message' : init.kind === 'forward' ? 'forward of this email' : 'reply to this email';
      if (window.confirm('You have an unsent ' + what + ' saved on this device. Replace it?\n\nOK replaces it. Cancel opens your saved draft.')) { dropDraft(pick.key); saved = null; }
    }
    var s = Object.assign({ kind: 'new', to: [], cc: [], bcc: [], subject: '', body: '', html: '', tail: '', atts: [] }, saved || init || {});
    // A saved forward keeps the original's attachments as links to that email. Your own files come back from IndexedDB.
    s.atts = saved ? (saved.remote || []).map(function (a) { return Object.assign({}, a); }) : (init && init.atts) || [];
    var el = document.createElement('section');
    el.className = 'compose';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', s.kind === 'new' ? 'New message' : 'Reply');
    document.body.appendChild(el);
    comp = { el: el, s: s, key: pick.key, showCc: s.cc.length > 0 || s.bcc.length > 0, filesSig: '', waitFiles: (saved && saved.files) || 0 };
    drawCompose();
    var ed = el.querySelector('.cmp-editor');
    if (s.html) ed.innerHTML = window.DOMPurify ? DOMPurify.sanitize(s.html, { ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 'br', 'div', 'p', 'ul', 'ol', 'li', 'a', 'span'], ALLOWED_ATTR: ['href'] }) : esc(s.html);
    else if (s.body) ed.innerText = s.body;
    if (comp.waitFiles) loadFiles(comp);
    setTimeout(function () { var target = s.to.length ? ed : el.querySelector('[data-addr-in="to"]'); if (target) target.focus(); }, 40);
    if (other) toast(other, 4000);
    return !saved;
  }
  function chipHtml(field, a) {
    return '<span class="addr-chip' + (EMAIL_RE.test(a) ? '' : ' bad') + '"' + (EMAIL_RE.test(a) ? '' : ' title="Check this address"') + '>' + esc(a) +
      '<button type="button" data-addr-del="' + field + '|' + esc(a) + '" aria-label="Remove ' + esc(a) + '">' + icon('x') + '</button></span>';
  }
  function addrField(field, label) {
    return '<div class="cmp-field"><label for="cmp-' + field + '">' + label + '</label>' + comp.s[field].map(function (a) { return chipHtml(field, a); }).join('') +
      '<input id="cmp-' + field + '" data-addr-in="' + field + '" type="email" multiple autocomplete="email" inputmode="email">' +
      (field === 'to' && !comp.showCc ? '<button class="ccbcc" type="button" data-show-cc>Cc Bcc</button>' : '') + '</div>';
  }
  function drawCompose(keepBody) {
    var s = comp.s, el = comp.el, ed = el.querySelector('.cmp-editor');
    var bodyHtml = keepBody && ed ? ed.innerHTML : null;
    var subjEl = el.querySelector('[data-cmp-subj]');
    if (subjEl) s.subject = subjEl.value;
    var total = s.atts.reduce(function (n, a) { return n + a.size; }, 0);
    var label = s.kind === 'new' ? 'New message' : s.kind === 'forward' ? 'Forward' : s.kind === 'replyall' ? 'Reply all' : 'Reply';
    el.innerHTML = '<div class="cmp-head"><strong>' + label + '</strong>' +
      '<button class="icon-btn bare" type="button" data-cmp-min aria-label="Minimise" title="Minimise">' + icon('minus') + '</button>' +
      '<button class="icon-btn bare" type="button" data-cmp-big aria-label="Expand" title="Expand">' + icon('expand') + '</button>' +
      '<button class="icon-btn bare" type="button" data-cmp-close aria-label="Close" title="Close">' + icon('x') + '</button></div>' +
      '<div class="cmp-fields">' + addrField('to', 'To') + (comp.showCc ? addrField('cc', 'Cc') + addrField('bcc', 'Bcc') : '') +
        '<div class="cmp-field"><label for="cmp-subj" class="sr-only">Subject</label><input id="cmp-subj" data-cmp-subj placeholder="Subject" value="' + esc(s.subject) + '"></div></div>' +
      '<div class="cmp-body"><div class="cmp-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message" data-placeholder="Write your message…"></div>' +
        (s.tail ? '<details class="cmp-quote"><summary>' + (s.kind === 'forward' ? 'Forwarded message (included)' : 'Earlier message (included)') + '</summary><pre>' + esc(s.tail.trim()) + '</pre></details>' : '') + '</div>' +
      (s.suggest != null ? '<div class="cmp-suggest" role="status"><strong>Suggestion</strong> <span class="hint">· ' + esc(s.suggestLabel) + (s.suggestVia ? ' · ' + SMAI.label(s.suggestVia) + esc(s.suggestWhy || '') : '') + '</span><div class="sg-text">' + esc(s.suggest) + '</div>' +
        '<div class="row"><button class="btn ink" type="button" data-sg-accept>Accept</button><button class="btn" type="button" data-sg-undo>Undo</button></div></div>' : '') +
      attsHtml(s) +
      '<div class="cmp-foot">' +
        '<button class="btn accent send" type="button" data-cmp-send>Send</button>' +
        '<button class="icon-btn" type="button" data-fmt-menu aria-label="Formatting" title="Formatting">' + icon('textA') + '</button>' +
        '<button class="icon-btn" type="button" data-refine aria-label="Refine with AI" title="Refine with AI">' + icon('sparkle') + '</button>' +
        '<button class="icon-btn" type="button" data-attach aria-label="Attach files" title="Attach files">' + icon('clip') + '</button>' +
        '<button class="icon-btn" type="button" data-ins-link aria-label="Insert link" title="Insert link">' + icon('link') + '</button>' +
        '<button class="icon-btn" type="button" data-ins-image aria-label="Insert image" title="Insert image">' + icon('image') + '</button>' +
        '<button class="icon-btn" type="button" data-emoji aria-label="Insert emoji" title="Emoji">' + icon('smile') + '</button>' +
        '<span class="grow"></span>' +
        '<button class="icon-btn" type="button" data-cmp-discard aria-label="Discard draft" title="Discard draft">' + icon('trash') + '</button>' +
        '<div class="cmp-status" aria-live="polite">' + (total > LIMIT ? 'Attachments are ' + fileSize(total) + '. Gmail allows up to 25 MB.' : esc(comp.note || '')) + '</div>' +
      '</div><input type="file" multiple hidden data-file-in><input type="file" accept="image/*" hidden data-img-in>';
    if (bodyHtml != null) el.querySelector('.cmp-editor').innerHTML = bodyHtml;
  }
  // On the reader's buttons: a saved draft for that reply, reply all or forward.
  function draftTag(kind, mid) { return drafts()[SMDrafts.keyOf({ kind: kind, mid: mid })] ? ' · draft' : ''; }
  function refreshDraftTags() {
    var box = document.querySelector('.rd-actions'), r = parseRoute(), id = r.id;
    if (!box || r.name !== 'mail' || !id) return;
    [['reply', 'reply', 'Reply'], ['replyall', 'replyAll', 'Reply all'], ['forward', 'forward', 'Forward']].forEach(function (k) {
      var b = box.querySelector('[data-' + k[0] + ']');
      if (b) b.innerHTML = icon(k[1]) + k[2] + draftTag(k[0], id);
    });
  }
  function attsHtml(s) {
    return s.atts.length ? '<div class="cmp-atts">' + s.atts.map(function (a, i) { return '<span class="addr-chip">' + icon(a.image ? 'image' : 'clip') + esc(a.name) + ' · ' + fileSize(a.size) + '<button type="button" data-att-del="' + i + '" aria-label="Remove ' + esc(a.name) + '">' + icon('x') + '</button></span>'; }).join('') + '</div>' : '';
  }
  function composeText() {
    var ed = comp.el.querySelector('.cmp-editor');
    var clone = ed.cloneNode(true);
    clone.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); if (h && a.textContent.trim() !== h) a.textContent = a.textContent + ' (' + h + ')'; });
    clone.querySelectorAll('li').forEach(function (li) { li.prepend('- '); });
    clone.querySelectorAll('div,p,li,br').forEach(function (x) { if (x.tagName === 'BR') x.replaceWith('\n'); else x.append('\n'); });
    return clone.textContent.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
