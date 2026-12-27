  // ---------- Smart cards ----------
  var NM = 'Not mentioned';
  function parseCard(m) {
    if (!m.card) return null;
    try { var c = JSON.parse(m.card); return c.failed ? null : c; } catch (e) { return null; }
  }

  function otpHero() {
    if (!otpData || new Date(otpData.expiresAt) <= Date.now()) return '';
    return '<section class="otp-hero" aria-label="Latest code">' +
      '<div class="otp-from">' + icon('key') + ' Latest code from <strong>' + esc(otpData.fromName) + '</strong></div>' +
      '<div class="otp-code" id="otp-code">' + esc(otpData.code) + '</div>' +
      '<div class="otp-row"><button class="btn primary" type="button" data-copy-otp>' + icon('copy') + 'Copy</button>' +
      '<span class="otp-left" data-otp-expires="' + esc(otpData.expiresAt) + '"></span></div></section>';
  }

  // ---------- Reading view ----------
  function originList(m) {
    var r = mailFrom ? parseRoute(mailFrom.hash) : { name: 'all' }, all = visibleMail();
    var list = mailFrom && mailFrom.ids ? mailFrom.ids.map(function (id) { return all.find(function (x) { return x.id === id; }); }).filter(Boolean)
      : all.filter(function (x) { return r.name !== 'cat' || catOf(x) === r.id; }).sort(byNewest);
    if (list.indexOf(m) < 0) list = visibleMail().filter(function (x) { return catOf(x) === catOf(m); }).sort(byNewest);
    return list;
  }
  function subjectHtml(s) {
    var p = SMText.splitSubject(s || '(no subject)');
    return (p.pre ? '<span class="pre">' + esc(p.pre) + '</span> ' : '') + esc(p.rest);
  }
  function viewMail(id) {
    var m = mail.find(function (x) { return x.id === id; }), back = backTo();
    if (!m) return '<div class="page"><a class="back-link" href="' + esc(back.href) + '">' + icon('left') + esc(back.label) + '</a><div class="card empty-note">That email was not found. It may have been moved or deleted in Gmail.</div></div>';
    if (!m.read) { m.read = true; saveFlags(m); syncFlag(m, 'read'); }
    var list = originList(m), idx = list.indexOf(m), n = list.length;
    var prev = list[idx - 1], next = list[idx + 1];
    var near = list.slice(Math.max(0, Math.min(idx - 3, n - 8)), Math.max(0, Math.min(idx - 3, n - 8)) + 8);
    var box = dateBox(m); // it says the date, so the line above does not say it again
    var dated = m.deadline && !box ? '<span class="type-chip" style="--mk:' + typeMark(kindOf(m)) + '"><span class="mk"></span>' + icon(TYPE_ICON[kindOf(m)]) + TYPE_LABEL[kindOf(m)] + ' <span class="when">/ ' + esc(dateMeaning(m)) + '</span></span>' : '';
    return '<article class="page page-in reader-page" data-id="' + esc(m.id) + '">' +
      '<div class="rd-top"><a class="back-link" href="' + esc(back.href) + '">' + icon('left') + esc(back.label) + '</a><span class="spacer"></span>' +
        (n > 1 ? '<span class="rd-pos">' + (idx + 1) + ' of ' + n + '</span>' +
        (prev ? '<a class="icon-btn" href="#/mail/' + esc(prev.id) + '" aria-label="Previous email" title="Previous (k)">' + icon('chevL') + '</a>' : '<span class="icon-btn" aria-hidden="true" style="opacity:.4">' + icon('chevL') + '</span>') +
        (next ? '<a class="icon-btn" href="#/mail/' + esc(next.id) + '" aria-label="Next email" title="Next (j)">' + icon('chevR') + '</a>' : '<span class="icon-btn" aria-hidden="true" style="opacity:.4">' + icon('chevR') + '</span>') : '') +
      '</div><div class="rd-grid"><div class="rd-main">' +
        '<div class="rd-meta">' + catPill(m) + dated + '<div class="rd-tools">' +
          '<button class="icon-btn bare" type="button" data-act="star" aria-label="Star" title="Star" aria-pressed="' + !!m.starred + '">' + icon('star') + '</button>' +
          '<button class="icon-btn bare" type="button" data-act="pin" aria-label="Pin" title="Pin" aria-pressed="' + !!m.pinned + '">' + icon('pin') + '</button>' +
          '<button class="icon-btn bare" type="button" data-remind="' + esc(m.id) + '" aria-label="Remind me" title="Remind me">' + icon('bell') + '</button>' +
          '<button class="icon-btn bare" type="button" data-row-move="' + esc(m.id) + '" aria-label="Move to…" title="Move to…">' + icon('archive') + '</button>' +
          '<button class="icon-btn bare" type="button" data-mail-more aria-label="More actions" title="More" aria-haspopup="menu">' + icon('more') + '</button>' +
        '</div></div>' +
        '<h1 class="rd-subject" id="rd-subject">' + subjectHtml(m.subject) + '</h1>' + scamBox(m) + box +
        '<section class="card rd-card">' +
          '<div class="sender" id="rd-sender">' + senderHtml({ name: m.fromName, email: m.from }, m.date, null) + '</div>' +
          '<div class="rd-body" id="reader"><div class="sk sk-line" style="width:92%"></div><div class="sk sk-line" style="width:84%"></div><div class="sk sk-line" style="width:60%"></div></div>' +
        '</section>' +
        '<div class="rd-actions">' +
          '<button class="btn ink" type="button" data-reply>' + icon('reply') + 'Reply' + draftTag('reply', m.id) + '</button>' +
          (m.section !== 'otp' ? '<button class="btn" type="button" data-reply-ai>Reply with AI</button>' : '') +
          '<button class="btn" type="button" data-replyall>' + icon('replyAll') + 'Reply all' + draftTag('replyall', m.id) + '</button>' +
          '<button class="btn" type="button" data-forward>' + icon('forward') + 'Forward' + draftTag('forward', m.id) + '</button>' +
        '</div>' +
        '<details class="rd-why"><summary>Why it is in ' + esc(CATS[catOf(m)].name) + '</summary><p>' + esc(m.reason || '') + '</p><button class="btn" type="button" data-row-move="' + esc(m.id) + '">' + icon('move') + 'Move to…</button></details>' +
      '</div>' +
      '<aside class="inbox-side" aria-labelledby="h-inbox"><h2 id="h-inbox">In this inbox <small>' + n + ' message' + (n === 1 ? '' : 's') + '</small></h2><div class="card"><ul class="inbox-list">' +
        near.map(function (x) {
          return '<li><a href="#/mail/' + esc(x.id) + '"' + (x === m ? ' aria-current="true"' : '') + '><small><span>' + esc(x.fromName || x.from) + '</span>' + (x.hasAttachment ? icon('clip') : '') + '</small><strong>' + esc(shortTitle(x.subject)) + '</strong></a></li>';
        }).join('') + '</ul></div></aside></div></article>';
  }
  // The warning above a possible scam, or above mail that only looks odd.
  function scamBox(m) {
    var scam = m.section === 'scam';
    if (!scam && !isCareful(m)) return '';
    var why = scam ? (/^You /.test(String(m.reason)) ? 'You marked it as one.' : m.reason) : 'It' + String(m.reason).replace(/^Be careful: it/, '').replace(/ Opportunity words:.*$/, '');
    return '<div class="scam-box' + (scam ? '' : ' mild') + '" role="note">' + icon('alert') + '<div><strong>' + (scam ? 'This may be a scam' : 'Be careful with this one') + '</strong><p>' + esc(why) +
      ' Do not send money, Aadhaar, PAN, bank details or codes.</p></div>' + (scam ? '<button class="btn" type="button" data-row-move="' + esc(m.id) + '">Not a scam</button>' : '') + '</div>';
  }
  // A short date for beside the sender on a phone (review 8): the time today, the day this year, else the day and year.
  function shortWhen(date) {
    var d = new Date(date), now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
    return d.toLocaleDateString(undefined, d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function senderHtml(who, date, r, unsub, forwardedBy) {
    var name = who.name || who.email || 'Unknown sender';
    var h = (r && r.headers) || {};
    var me = myAddr(), toList = SMText ? String(h.to || '') : '';
    var toMe = me && toList.toLowerCase().indexOf(me) >= 0;
    var toText = forwardedBy ? 'forwarded by ' + forwardedBy : h.to ? 'to ' + (toMe ? 'me' + (addrOnly(h.to).length > 1 ? ' and ' + (addrOnly(h.to).length - 1) + ' more' : '') : addrOnly(h.to)[0] || h.to) + (h.cc ? ', cc ' + addrOnly(h.cc).length : '') : 'to me';
    return '<span class="mono has-av" aria-hidden="true" style="--av:' + SMLook.avatarColor(who.email || who.name) + '">' + esc(monogram({ fromName: who.name, from: who.email })) + '</span>' +
      '<div class="sender-main"><div class="sender-name">' + esc(name) + '</div>' + (who.email && who.name ? '<div class="sender-addr">' + esc(who.email) + '</div>' : '') +
        '<button class="to-btn" type="button" data-hdr-pop aria-haspopup="dialog"><span>' + esc(toText) + '</span>' + icon('chevD') + '</button></div>' +
      '<div class="sender-side"><time datetime="' + esc(date || '') + '" title="' + esc(date ? new Date(date).toLocaleString() : '') + '">' + (date && !isNaN(new Date(date)) ?
        '<span class="t-full">' + esc(new Date(date).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })) + '</span><span class="t-short">' + esc(shortWhen(date)) + '</span>' : esc(date || '')) + '</time>' +
        '<div class="row">' + (unsub ? unsubBtn(unsub, { from: who.email }) : '') +
        '<button class="icon-btn bare" type="button" data-reply aria-label="Reply" title="Reply">' + icon('reply') + '</button></div></div>';
  }

  var readerCache = {};
  var imagesOk = store.get('sm-img-ok', {});
  var readerState = {}; // per email: { original: bool, images: bool, unsub, fwd }
  function gmailLink(m) {
    var who = (api && api.google && GM && GM.email && GM.email()) || '';
    return 'https://mail.google.com/mail/u/' + (who ? '?authuser=' + encodeURIComponent(who) : '0/') + '#all/' + encodeURIComponent(m.thread || m.id);
  }
  function fetchMessage(m) {
    if (readerCache[m.id]) return Promise.resolve(readerCache[m.id]);
    var p;
    if (api && api.google && GM.message) p = GM.message(m.id);
    else if (api && api.url) p = callApi({ action: 'message', id: m.id });
    else p = Promise.resolve({ ok: true, demo: true, text: (m.body || m.snippet || ''), html: m.html || '', attachments: m.attachments || [],
      headers: Object.assign({ from: (m.fromName || '') + ' <' + m.from + '>', to: 'you@example.com', subject: m.subject, date: m.date }, m.headers || {}) });
    return p.then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || 'Could not open this email');
      readerCache[m.id] = r;
      return r;
    });
  }
  function textBody(t) { return SMText.render(t).html; }

  // DOMPurify settings: no scripts, forms, frames or event handlers. Links open in a new tab.
  var PURIFY = { FORBID_TAGS: ['form', 'input', 'button', 'textarea', 'select', 'option', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'meta', 'link', 'script', 'noscript', 'svg', 'math'],
    FORBID_ATTR: ['srcset', 'ping', 'formaction', 'action', 'background'], ALLOW_DATA_ATTR: false, WHOLE_DOCUMENT: true };
  if (window.DOMPurify && DOMPurify.addHook) {
    DOMPurify.addHook('afterSanitizeAttributes', function (node) {
      if (node.tagName === 'A') {
        var href = node.getAttribute('href') || '';
        if (href && !SMText.safeUrl(href) && !/^#/.test(href)) node.removeAttribute('href');
        node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer');
      }
    });
  }
  function cleanHtml(html, atts) {
    var byCid = {};
    (atts || []).forEach(function (a) { if (a.cid && a.data) byCid[a.cid] = 'data:' + (/^image\/(png|jpe?g|gif|webp)$/i.test(a.type) ? a.type : 'image/png') + ';base64,' + a.data.replace(/\s/g, ''); });
    var src = String(html || '').replace(/(["'(])cid:([^"')\s]+)/gi, function (x, q, id) { return byCid[id] ? q + byCid[id] : q + 'about:blank'; });
    if (window.DOMPurify) return DOMPurify.sanitize(src, PURIFY);
    // Fallback if the library failed to load: strip everything risky with patterns (the frame has no scripts anyway).
    return src.replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }
  function htmlToText(html) {
    var d = new DOMParser().parseFromString(cleanHtml(html), 'text/html');
    d.querySelectorAll('style,head,title').forEach(function (x) { x.remove(); });
    d.querySelectorAll('br').forEach(function (x) { x.replaceWith('\n'); });
    d.querySelectorAll('p,div,tr,li,h1,h2,h3,h4,h5,h6,blockquote,table').forEach(function (x) { x.append('\n'); });
    d.querySelectorAll('li').forEach(function (x) { x.prepend('- '); });
    d.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); if (/^https?:/i.test(h) && a.textContent.indexOf(h) < 0 && !/^https?:/i.test(a.textContent.trim())) a.append(' ' + h); });
    return (d.body ? d.body.textContent : '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function htmlLinks(html) {
    var d = new DOMParser().parseFromString(cleanHtml(html), 'text/html');
    return Array.prototype.map.call(d.querySelectorAll('a[href]'), function (a) { return { href: a.getAttribute('href'), text: a.textContent }; });
  }
  // A "designed" email (newsletter layout, coloured blocks, many pictures) keeps its own look on a light card.
  function isDesigned(html) {
    var h = String(html || '');
    var colours = (h.match(/bgcolor\s*=|background(-color)?\s*:\s*(#(?!fff\b|ffffff\b|fefefe)|rgb)/gi) || []).length;
    var imgs = (h.match(/<img\b/gi) || []).length, tables = (h.match(/<table\b/gi) || []).length;
    return colours >= 3 || imgs >= 3 || tables >= 4;
  }
  function themeColours() {
    var cs = getComputedStyle(document.documentElement);
    function v(n) { return cs.getPropertyValue(n).trim(); }
    return { text: v('--text'), text2: v('--text-2'), link: v('--accent-ink'), border: v('--border') };
  }
  function htmlDoc(html, atts, allowImages, mode) {
    var clean = cleanHtml(html, atts).replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '');
    var styleBlocks = (String(cleanHtml(html, atts)).match(/<style[\s\S]*?<\/style>/gi) || []).join('');
    var csp = "default-src 'none'; form-action 'none'; style-src 'unsafe-inline'" + (allowImages ? ' https:' : '') + "; font-src 'self' data:" + (allowImages ? ' https:' : '') +
      '; img-src data:' + (allowImages ? ' https: http:' : '') + ';';
    var t = themeColours(), font = location.origin + '/fonts/schibsted.woff2';
    var base = '@font-face{font-family:"Schibsted Grotesk";src:url(' + font + ') format("woff2");font-weight:100 900;font-display:swap}' +
      'html,body{margin:0}body{padding:2px 0 6px;font:15px/1.65 "Schibsted Grotesk","Segoe UI",system-ui,sans-serif;overflow-wrap:anywhere}' +
      'img{max-width:100%!important;height:auto!important}table{max-width:100%!important}pre{white-space:pre-wrap}' +
      'blockquote{margin:0 0 0 6px;padding-left:12px;border-left:2px solid ' + t.border + '}';
    var theme = mode === 'themed'
      ? 'html,body{background:transparent!important;color:' + t.text + '}*{background-color:transparent!important;background-image:none!important;color:inherit!important;font-family:"Schibsted Grotesk","Segoe UI",system-ui,sans-serif!important;border-color:' + t.border + '!important}a,a *{color:' + t.link + '!important}font{font-size:inherit!important}'
      : 'html,body{background:#fff;color:#171B16}body{padding:16px 18px}a{color:#0B6B4B}';
    return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '">' +
      '<base target="_blank"><meta name="viewport" content="width=device-width">' + (mode === 'themed' ? '' : styleBlocks) +
      '<style>' + base + theme + '</style></head><body>' + clean + '</body></html>';
  }
  function fitFrame(f) {
    try {
      var d = f.contentDocument;
      if (!d || !d.documentElement) return;
      var h = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0);
      f.style.height = Math.min(Math.max(h + 4, 60), 20000) + 'px';
    } catch (e) { f.style.height = '70vh'; }
  }
  function mountFrame(box, html) {
    var f = box.querySelector('iframe');
    if (!f) return;
    f.addEventListener('load', function () {
      fitFrame(f);
      try {
        var d = f.contentDocument;
        if (window.ResizeObserver && d.body) new ResizeObserver(function () { fitFrame(f); }).observe(d.body);
        Array.prototype.forEach.call(d.images, function (img) { img.addEventListener('load', function () { fitFrame(f); }); });
      } catch (e) { /* fine */ }
    });
    f.srcdoc = html;
  }
  function attCards(m, files) {
    return files.map(function (a, i) {
      var ext = (/\.([a-z0-9]{2,5})$/i.exec(a.name) || [, ''])[1].toLowerCase();
      var kind = /pdf/.test(a.type) || ext === 'pdf' ? 'PDF' : /^image\//.test(a.type) ? 'Image' : ext === 'docx' ? 'Word document' : ext === 'xlsx' ? 'Excel sheet' : ext === 'pptx' ? 'PowerPoint' : /^text\//.test(a.type) || /^(txt|csv|md|log)$/.test(ext) ? 'Text' : (ext ? ext.toUpperCase() + ' file' : 'File');
      var canPreview = /^(PDF|Image|Word document|Text)$/.test(kind) && (!/^image\//.test(a.type) || /^image\/(png|jpe?g|gif|webp|bmp|avif)$/i.test(a.type));
      return '<div class="att-card"><span class="att-ic">' + icon(kind === 'Image' ? 'image' : 'file') + '</span>' +
        '<div class="att-info"><strong title="' + esc(a.name) + '">' + esc(a.name) + '</strong><span>' + esc(kind) + ' · ' + fileSize(a.size) + '</span></div>' +
        '<div class="row">' + (canPreview ? '<button class="btn" type="button" data-att-preview="' + i + '">' + icon('eye') + 'Preview</button>' : '') +
        '<button class="btn" type="button" data-att="' + i + '">' + icon('download') + 'Download</button>' +
        (kind === 'PDF' && window.SMPdf ? '<button class="btn" type="button" data-att-dates="' + i + '" title="Reads the PDF on this device">' + icon('calendar') + 'Find dates</button>' : '') +
        '</div></div>' +
        '<div class="preview-host" data-pv="' + i + '"></div>';
    }).join('');
  }
  // The sender's own List-Unsubscribe header is the most reliable source. It wins over a link found in the text.
  function headerUnsub(found, r) {
    var h = r && r.headers || {};
    var hu = SMText.parseListUnsubscribe(h.listUnsubscribe, h.listUnsubscribePost);
    var name = (found && found.list) || SMText.listIdName(h.listId);
    if (!hu) return found ? Object.assign({}, found, { list: name }) : null;
    return { url: hu.oneClick ? hu.https : (hu.https || hu.http || hu.mailto), list: name, header: hu, oneClick: hu.oneClick };
  }
  function loadReader(m) {
    var box = document.getElementById('reader');
    if (!box) return;
    fetchMessage(m).then(function (r) {
      box = document.getElementById('reader');
      if (!box || parseRoute().id !== m.id) return;
      var st = readerState[m.id] = readerState[m.id] || { original: false, images: false };
      var files = (r.attachments || []).filter(function (a) { return !(a.cid && /^image\//.test(a.type) && r.html && r.html.indexOf('cid:' + a.cid) >= 0); });
      var trusted = imagesOk[m.from] || st.images;
      var designed = r.html && isDesigned(r.html);
      var source = r.text && r.text.trim() ? r.text : r.html ? htmlToText(r.html) : (m.snippet || '');
      var fwd = SMText.parseForwarded(source);
      var useText = !r.html || (!designed && !st.original);
      var html = '', unsub = null, who = { name: m.fromName, email: m.from }, date = m.date, fwdBy = '';
      if (useText) {
        if (fwd && !fwd.before) {
          var inner = SMText.splitAddress(fwd.headers.from);
          who = { name: inner.name, email: inner.email }; date = fwd.headers.date || m.date; fwdBy = m.fromName || m.from;
          var rr = SMText.render(fwd.inner);
          html = rr.html; unsub = rr.unsub;
          var subj = document.getElementById('rd-subject');
          if (subj && fwd.headers.subject) subj.innerHTML = subjectHtml(fwd.headers.subject) + '<span class="rd-fwd-tag">Forwarded</span>';
        } else if (fwd) {
          var outer = SMText.render(fwd.before), in2 = SMText.render(fwd.inner), fh = fwd.headers;
          html = outer.html + '<details class="fwd-card" open><summary>' + icon('chevR') + 'Forwarded message</summary><div class="fwd-hdr">' +
            ['from', 'date', 'subject', 'to'].filter(function (k) { return fh[k]; }).map(function (k) { return '<div><strong>' + k.charAt(0).toUpperCase() + k.slice(1) + ':</strong> ' + esc(fh[k]) + '</div>'; }).join('') +
            '</div><div class="fwd-body rd-body">' + in2.html + '</div></details>';
          unsub = in2.unsub || outer.unsub;
        } else {
          var r3 = SMText.render(source);
          html = r3.html || '<p class="muted">(No text in this email)</p>'; unsub = r3.unsub;
        }
        if (r.html && !unsub) unsub = SMText.findUnsubscribe(source, htmlLinks(r.html));
        unsub = headerUnsub(unsub, r);
        if (unsub) html += '<div class="list-row"><span>Mailing list' + (unsub.list ? ': <strong>' + esc(unsub.list) + '</strong>' : '') + '</span>' + unsubBtn(unsub, m) + '</div>';
        if (r.html) html = '<div class="html-tools"><button class="btn ghost" type="button" data-view-original>View original</button></div>' + html;
      } else {
        unsub = headerUnsub(SMText.findUnsubscribe(source, htmlLinks(r.html)), r);
        var remote = /<img[^>]+src\s*=\s*["']?https?:/i.test(r.html) || /url\(\s*["']?https?:/i.test(r.html);
        if (remote && !trusted) html += '<div class="img-bar">' + icon('image') + '<span>Pictures are hidden so the sender cannot see you opened this.</span>' +
          '<button class="btn" type="button" data-images="once">Show images</button><button class="btn ghost" type="button" data-images="always">Always for this sender</button></div>';
        html += '<div class="html-tools">' + (!designed || st.original ? '<button class="btn ghost" type="button" data-view-original>' + (st.original ? 'Readable view' : 'View original') + '</button>' : '') + '</div>' +
          '<div class="' + (designed || st.original ? 'mail-html light-card' : 'mail-html') + '"><iframe class="mail-frame" title="Email content" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" style="width:100%;border:0;display:block;background:transparent"></iframe></div>';
      }
      st.unsub = unsub;
      if (files.length) html += attCards(m, files);
      box.innerHTML = html;
      box._files = files; box._msg = r;
      var sender = document.getElementById('rd-sender');
      if (sender) sender.innerHTML = senderHtml(who, date, r, unsub, fwdBy);
      if (!useText) mountFrame(box, htmlDoc(r.html, r.attachments, !!trusted, designed || st.original ? 'light' : 'themed'));
    }).catch(function (err) {
      box = document.getElementById('reader');
      if (!box) return;
      box.innerHTML = textBody(m.snippet || '') + '<p class="hint">Couldn\'t load the full email (' + esc(err.message) + '). ' +
        '<button class="btn" type="button" data-reader-retry>Try again</button> or <a href="' + esc(gmailLink(m)) + '" target="_blank" rel="noopener noreferrer">open it in Gmail</a>.</p>';
    });
  }
  function headerPopover(btn, m) {
    var r = readerCache[m.id] || { headers: {} }, h = r.headers || {};
    var rows = [['From', h.from || (m.fromName + ' <' + m.from + '>')], ['To', h.to], ['Cc', h.cc], ['Reply-To', h.replyTo], ['Date', h.date || new Date(m.date).toString()], ['Subject', h.subject || m.subject]];
    openDialog('<h2>Details <button class="icon-btn bare" type="button" data-dlg-close aria-label="Close">' + icon('x') + '</button></h2><dl class="hdr-dl" style="display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0;font-size:13.5px">' +
      rows.filter(function (x) { return x[1]; }).map(function (x) { return '<dt class="muted">' + x[0] + '</dt><dd style="margin:0;overflow-wrap:anywhere">' + esc(x[1]) + '</dd>'; }).join('') + '</dl>', { anchor: btn, label: 'Email details' });
  }

  function b64Blob(data, type) {
    var bin = atob(String(data).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type || 'application/octet-stream' });
  }
  function openAttachment(m, a) {
    // Only plain pictures and PDFs open in a tab. Anything else (SVG and HTML can carry code) is downloaded.
    var view = /^image\/(png|jpe?g|gif|webp|bmp|avif)$/i.test(a.type) || /^application\/pdf$/i.test(a.type) || /\.pdf$/i.test(a.name);
    var win = view ? window.open('', '_blank') : null;
    if (win) win.document.write('<p style="font:16px system-ui;padding:24px">Opening ' + esc(a.name) + '…</p>');
    var got = a.data ? Promise.resolve({ ok: true, data: a.data }) :
      !a.id ? Promise.reject(new Error('Not available')) :
      api && api.google ? GM.attachment(m.id, a.id) : api && api.url ? callApi({ action: 'attachment', id: m.id, att: a.id }) : Promise.reject(new Error('Demo mode'));
    toast('Opening ' + a.name + '…');
    got.then(function (r) {
      if (!r.ok) throw new Error(r.error || 'failed');
      var type = !view ? 'application/octet-stream' : /pdf/i.test(a.type) || /\.pdf$/i.test(a.name) ? 'application/pdf' : a.type;
      var url = URL.createObjectURL(b64Blob(r.data, type));
      if (win) { win.location.href = url; }
      else { var l = document.createElement('a'); l.href = url; l.download = a.name; document.body.appendChild(l); l.click(); l.remove(); }
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
    }).catch(function (err) { if (win) win.close(); toast('Could not open it: ' + err.message); });
  }

