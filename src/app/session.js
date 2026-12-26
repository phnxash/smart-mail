  // ---------- The Google sign-in ran out (B7) ----------
  // Once you are using the app, google.js never leaves the page by itself. This note does, when you tap it:
  // the open draft is saved first, and opens again when Google sends you back.
  function showExpired() {
    if ($('#expired-bar')) return;
    var box = document.createElement('div');
    box.id = 'expired-bar'; box.setAttribute('role', 'alert');
    box.innerHTML = '<button type="button" class="expired-bar" data-relogin>' + icon('key') + '<span>Session expired.</span> <b>Tap to continue</b></button>';
    document.body.appendChild(box);
  }
  function hideExpired() { var b = $('#expired-bar'); if (b) b.remove(); }
  function relogin(btn) {
    btn.disabled = true;
    if (comp) {
      saveDraft();
      try { sessionStorage.setItem('sm-reopen', JSON.stringify({ kind: comp.s.kind, mid: comp.s.mid || '' })); } catch (e) { /* the draft is saved anyway */ }
    }
    GM.signIn(true);
  }
  if (GM) {
    GM.onExpired = showExpired;
    GM.onRenewed = hideExpired;
    GM.busy = function () { return !!comp || !!dlg; }; // writing something: never leave by itself
    // B8: a big check (the first one reads up to 400 emails) shows how far it has got.
    var progressAt = 0;
    GM.onProgress = function (done, total) {
      if (total < 20) return;
      if (done >= total) { toast('Your mail is sorted.'); return; }
      if (Date.now() - progressAt < 1500) return;
      progressAt = Date.now();
      toast('Sorting your mail: ' + done + ' of ' + total + '…', 6000);
    };
    // The data just came over from the old server: ask again who this is, so the Admin page shows at once.
    GM.onMoved = function () { refresh(); };
    // Google limits how fast one person's mail can be read, so a new account's older mail comes in a few rounds.
    GM.onBusy = function () { toast('Gmail is busy right now. Still loading your mail, it goes on by itself.', 6000); };
    GM.onWaiting = function (left) {
      if (left >= 20) toast('Your newest mail is ready. ' + left + ' older emails are coming in over the next few minutes. Keep Smart Mail open.', 8000);
    };
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-relogin]'); if (b) relogin(b); });
  // Back from Google: the draft that was open opens again.
  function reopenDraft() {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem('sm-reopen') || 'null'); } catch (e) { r = null; }
    if (!r || !GM || GM.result === 'need-signin') return; // not signed in yet: it opens after that
    sessionStorage.removeItem('sm-reopen');
    var init = r.kind && r.kind !== 'new' && r.mid ? { kind: r.kind, mid: r.mid } : undefined;
    if (GM.result === 'ok' && api && drafts()[SMDrafts.keyOf(init)]) openCompose(init);
  }
  // Closing keeps the draft. The note says so, and says when the attached files could not be kept.
  function closeCompose() {
    var me = comp, had = hasContent(), ok = saveDraft();
    destroyCompose();
    refreshDraftTags();
    if (!had) return;
    if (!ok) { toast('This draft could not be saved: the browser’s storage for Smart Mail is full.', 6000); return; }
    (me.filesP || Promise.resolve(true)).then(function (filesOk) {
      if (filesOk === false) toast('Draft saved on this device, but not its attached files. Attach them again before you send.', 6000);
      else toast('Draft saved on this device.');
    });
  }
  function hasContent() {
    if (!comp) return false;
    var ed = comp.el.querySelector('.cmp-editor'), subj = comp.el.querySelector('[data-cmp-subj]');
    return !!((ed && ed.textContent.trim()) || comp.s.atts.length || (comp.s.kind === 'new' && (comp.s.to.length || (subj && subj.value))));
  }
  function confirmDiscard() { return !hasContent() || window.confirm('Discard this draft? It will be deleted.'); }
  function destroyCompose(instant) {
    if (!comp) return;
    var el = comp.el; comp.closing = true;
    if (comp.pending) clearInterval(comp.pending);
    clearTimeout(comp.saveT);
    if (instant) el.remove(); else { el.classList.add('out'); setTimeout(function () { el.remove(); }, 180); }
    comp = null;
  }
  // Turns what was typed in To, Cc or Bcc into address chips. Only that one row is redrawn, so a click on
  // Subject, the message, Send or Close that made you leave the box still lands where you clicked.
  // stay: put the cursor back in the box (after Enter or a comma, to type the next address).
  function takeAddresses(field, input, stay) {
    var parts = String(input.value).split(/[,;\s]+/).filter(Boolean);
    parts.forEach(function (p) { p = p.replace(/^<|>$/g, ''); if (comp.s[field].indexOf(p) < 0) comp.s[field].push(p); });
    input.value = '';
    if (!parts.length) return;
    var row = input.closest('.cmp-field'), tmp = document.createElement('div');
    tmp.innerHTML = addrField(field, { to: 'To', cc: 'Cc', bcc: 'Bcc' }[field]);
    if (row && tmp.firstElementChild) row.replaceWith(tmp.firstElementChild); else drawCompose(true);
    if (stay) { var i = comp.el.querySelector('[data-addr-in="' + field + '"]'); if (i) i.focus(); }
    saveDraft();
  }
  function fileB64(f) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var x = String(r.result); res(x.slice(x.indexOf(',') + 1)); };
      r.onerror = function () { rej(new Error('Could not read ' + f.name + '.')); };
      r.readAsDataURL(f);
    });
  }
  // The formatted (HTML) version of the message, or '' when the text has no formatting at all.
  function composeHtml(tail) {
    var ed = comp.el.querySelector('.cmp-editor');
    if (!ed || !window.DOMPurify) return '';
    var clean = DOMPurify.sanitize(ed.innerHTML, { ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 'br', 'div', 'p', 'ul', 'ol', 'li', 'a', 'span'], ALLOWED_ATTR: ['href'], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i });
    if (!/<(b|strong|i|em|u|a|ul|ol|li)\b/i.test(clean)) return '';
    return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5">' + clean + '</div>' +
      (tail ? '<br><blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex;color:#555">' + esc(tail.trim()).replace(/\n/g, '<br>') + '</blockquote>' : '');
  }
  // Reads the files (and the original attachments of a forward) only when it is time to send.
  function gatherAttachments(list) {
    return Promise.all(list.map(function (a) {
      if (a.file) return fileB64(a.file).then(function (d) { return { name: a.name, type: a.type, data: d }; });
      if (a.remote) return getAttachment({ id: a.remote.mid }, a.remote.att).then(function (r) {
        if (!r || !r.ok) throw new Error('Could not get "' + a.name + '" from the original email.');
        return { name: a.name, type: a.type, data: String(r.data).replace(/\s/g, '') };
      });
      return null;
    })).then(function (all) { return all.filter(Boolean); });
  }
  function sendCompose() {
    var s = comp.s;
    comp.el.querySelectorAll('[data-addr-in]').forEach(function (i) { if (i.value.trim()) takeAddresses(i.dataset.addrIn, i); });
    var st = comp.el.querySelector('.cmp-status'), btn = comp.el.querySelector('[data-cmp-send]');
    var bad = s.to.concat(s.cc, s.bcc).filter(function (a) { return !EMAIL_RE.test(a); });
    var body = composeText();
    if (!s.to.length && !s.cc.length && !s.bcc.length) { st.textContent = 'Add at least one address in To.'; comp.el.querySelector('[data-addr-in="to"]').focus(); return; }
    if (bad.length) { st.textContent = 'Check this address: ' + bad[0]; return; }
    if (!body && !s.atts.length) { st.textContent = 'Write a message first.'; comp.el.querySelector('.cmp-editor').focus(); return; }
    var total = s.atts.reduce(function (n, a) { return n + (a.size || 0); }, 0);
    if (total > LIMIT) { st.textContent = 'Attachments are ' + fileSize(total) + '. Gmail allows up to 25 MB. Remove some and try again.'; return; }
    if (!api) { st.textContent = 'Demo mode: sign in to send.'; return; }
    var subject = (comp.el.querySelector('[data-cmp-subj]').value || '').trim();
    if (!subject && !window.confirm('Send this without a subject?')) { comp.el.querySelector('[data-cmp-subj]').focus(); return; }
    var out = { to: s.to.join(', '), cc: s.cc.join(', '), bcc: s.bcc.join(', '), subject: subject, body: body + (s.tail || ''), html: composeHtml(s.tail) };
    if (s.kind === 'reply' || s.kind === 'replyall') { out.threadId = s.thread; out.inReplyTo = s.irt; out.references = s.refs; }
    var left = 5, me = comp, files = s.atts.slice();
    var who = s.to.concat(s.cc, s.bcc);
    btn.textContent = 'Undo (' + left + ')';
    st.textContent = 'Sending to ' + who.slice(0, 2).join(', ') + (who.length > 2 ? ' and ' + (who.length - 2) + ' more' : '') + '…';
    me.pending = setInterval(function () {
      left--;
      var b = me.el.querySelector('[data-cmp-send]');
      if (left > 0) { if (b) b.textContent = 'Undo (' + left + ')'; return; }
      clearInterval(me.pending); me.pending = null;
      if (b) { b.disabled = true; b.textContent = files.length ? 'Preparing files…' : 'Sending…'; }
      if (navigator.onLine === false) { failSend(me, new Error('You are offline. Your draft is saved on this device. Press Send when you are back online.')); return; }
      gatherAttachments(files).then(function (atts) {
        out.attachments = atts;
        var b3 = me.el.querySelector('[data-cmp-send]'); if (b3) b3.textContent = 'Sending…';
        return mailActions.send(out);
      }).then(function (r) {
        if (r && r.ok === false) throw new Error(r.error || 'failed');
        log('You sent "' + (out.subject || '(no subject)') + '" to ' + who.join(', ') + ' from Smart Mail' + (files.length ? ' with ' + files.length + ' attachment' + (files.length > 1 ? 's' : '') : '') + '.');
        dropDraft(me.key);
        if (comp === me) destroyCompose();
        refreshDraftTags();
        toast('Sent. It is in your Gmail Sent folder.');
      }).catch(function (err) { failSend(me, err); });
    }, 1000);
  }
  function failSend(me, err) {
    if (err && err.redirecting) return;
    var msg = (err && err.message) || 'try again';
    if (msg === 'Failed to fetch' || /NetworkError/i.test(msg)) msg = 'Could not reach Gmail. Check your internet. Your draft is saved on this device.';
    if (err && err.expired) msg = 'Your Google sign-in has expired. Your draft is saved: tap “Session expired” at the top, then press Send again.';
    if (comp !== me) { toast('Not sent: ' + msg); return; }
    saveDraft();
    var b2 = me.el.querySelector('[data-cmp-send]');
    if (b2) { b2.disabled = false; b2.textContent = 'Send'; }
    me.el.querySelector('.cmp-status').textContent = 'Not sent. ' + msg;
  }
  var menuEl = null, menuAnchor = null;
  function popMenu(anchor, html, label) {
    closeMenu();
    var m = document.createElement('div');
    m.className = 'menu'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', label);
    m.innerHTML = html;
    document.body.appendChild(m);
    var r = anchor.getBoundingClientRect();
    m.style.position = 'fixed';
    m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left)) + 'px';
    m.style.top = (r.top - m.offsetHeight - 6 > 8 ? r.top - m.offsetHeight - 6 : r.bottom + 6) + 'px';
    var f = m.querySelector('button'); if (f) f.focus();
    menuEl = m; menuAnchor = anchor;
    return m;
  }
  function closeMenu(refocus) { if (menuEl) { menuEl.remove(); menuEl = null; if (refocus && menuAnchor) menuAnchor.focus(); } }
  document.addEventListener('mousedown', function (e) { if (menuEl && !menuEl.contains(e.target) && !(menuAnchor && menuAnchor.contains(e.target))) closeMenu(); });
  document.addEventListener('keydown', function (e) {
    if (!menuEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var items = Array.prototype.slice.call(menuEl.querySelectorAll('button')), i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    }
  });
  var EMOJI = ['😀', '😊', '🙂', '😉', '😂', '🙏', '👍', '👏', '🎉', '✅', '❤️', '🔥', '💡', '📌', '📅', '⏰', '📎', '✉️', '🤝', '😅', '🙌', '👋', '🤔', '😢'];
  document.addEventListener('click', function (e) {
    var mi = menuEl && e.target.closest('.menu button');
    if (mi) {
      if (mi.dataset.mailAct) { var mm = mail.find(function (x) { return x.id === parseRoute().id; }); closeMenu(); if (mm) mailMenuAction(mm, mi.dataset.mailAct); return; }
      if (!comp) { closeMenu(); return; }
      var ed = comp.el.querySelector('.cmp-editor');
      if (mi.dataset.fmt) { ed.focus(); document.execCommand(mi.dataset.fmt, false, null); }
      if (mi.dataset.emo) { ed.focus(); document.execCommand('insertText', false, mi.dataset.emo); }
      if (mi.dataset.refineHow) {
        var text = composeText();
        if (!text) { comp.el.querySelector('.cmp-status').textContent = 'Write something first, then refine it.'; closeMenu(); return; }
        var stt = comp.el.querySelector('.cmp-status'), label = mi.textContent;
        if (stt) stt.textContent = 'Writing a suggestion…';
        mailActions.refine(text, mi.dataset.refineHow).then(function (r) { if (!comp) return; comp.s.suggest = r.text; comp.s.suggestLabel = label; comp.s.suggestVia = r.via; comp.s.suggestWhy = SMAI.because(r); drawCompose(true); });
      }
      if (mi.dataset.tone) {
        var m0 = mail.find(function (x) { return x.id === comp.s.mid; });
        var stt2 = comp.el.querySelector('.cmp-status'), label2 = mi.textContent + ' reply';
        if (m0 && stt2) stt2.textContent = 'Writing a reply…';
        if (m0) mailActions.replyWithAI(m0, mi.dataset.tone).then(function (r) { if (!comp) return; comp.s.suggest = r.text; comp.s.suggestLabel = label2; comp.s.suggestVia = r.via; comp.s.suggestWhy = SMAI.because(r); drawCompose(true); });
      }
      closeMenu(); saveDraft(); return;
    }
    var el = comp && comp.el;
    if (!el || !el.contains(e.target)) return;
    var t = e.target;
    if (t.closest('[data-cmp-close]')) { closeCompose(); return; }
    if (t.closest('[data-cmp-discard]')) { if (confirmDiscard()) { dropDraft(comp.key); destroyCompose(); refreshDraftTags(); toast('Draft discarded'); } return; }
    if (t.closest('[data-cmp-min]')) { el.classList.toggle('min'); el.classList.remove('big'); return; }
    if (t.closest('[data-cmp-big]')) { el.classList.toggle('big'); el.classList.remove('min'); return; }
    if (t.closest('.cmp-head') && el.classList.contains('min')) { el.classList.remove('min'); return; }
    if (t.closest('[data-show-cc]')) { comp.showCc = true; drawCompose(true); el.querySelector('[data-addr-in="cc"]').focus(); return; }
    var del = t.closest('[data-addr-del]');
    if (del) { var p = del.dataset.addrDel.split('|'); comp.s[p[0]] = comp.s[p[0]].filter(function (a) { return a !== p.slice(1).join('|'); }); drawCompose(true); saveDraft(); return; }
    var ad = t.closest('[data-att-del]');
    if (ad) { comp.s.atts.splice(Number(ad.dataset.attDel), 1); drawCompose(true); saveDraft(); return; }
    if (t.closest('[data-cmp-send]')) {
      if (comp.pending) { clearInterval(comp.pending); comp.pending = null; t.closest('[data-cmp-send]').textContent = 'Send'; el.querySelector('.cmp-status').textContent = 'Not sent.'; return; }
      sendCompose(); return;
    }
    if (t.closest('[data-fmt-menu]')) {
      popMenu(t.closest('[data-fmt-menu]'), [['bold', 'bold', 'Bold'], ['italic', 'italic', 'Italic'], ['underline', 'underline', 'Underline'], ['insertUnorderedList', 'bullets', 'Bulleted list'], ['removeFormat', 'x', 'Clear formatting']].map(function (f) {
        return '<button type="button" role="menuitem" data-fmt="' + f[0] + '">' + icon(f[1]) + f[2] + '</button>';
      }).join(''), 'Formatting'); return;
    }
    if (t.closest('[data-refine]')) {
      var opts = [['improve', 'Improve'], ['shorter', 'Shorter'], ['friendly', 'Friendlier'], ['formal', 'More formal'], ['grammar', 'Fix grammar']].map(function (f) { return '<button type="button" role="menuitem" data-refine-how="' + f[0] + '">' + f[1] + '</button>'; }).join('');
      if (comp.s.mid && comp.s.kind !== 'forward') opts = '<div class="menu-label">Reply with AI</div>' + [['short', 'Short'], ['polite', 'Polite'], ['detailed', 'Detailed']].map(function (f) { return '<button type="button" role="menuitem" data-tone="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '<div class="menu-label">Refine</div>' + opts;
      popMenu(t.closest('[data-refine]'), opts, 'Refine with AI'); return;
    }
    if (t.closest('[data-emoji]')) { popMenu(t.closest('[data-emoji]'), '<div class="emoji-grid">' + EMOJI.map(function (x) { return '<button type="button" role="menuitem" data-emo="' + x + '" aria-label="' + x + '">' + x + '</button>'; }).join('') + '</div>', 'Emoji'); return; }
    if (t.closest('[data-attach]')) { el.querySelector('[data-file-in]').click(); return; }
    if (t.closest('[data-ins-image]')) { el.querySelector('[data-img-in]').click(); return; }
    if (t.closest('[data-ins-link]')) {
      var sel = window.getSelection(), range = sel.rangeCount ? sel.getRangeAt(0) : null;
      var url = window.prompt('Link address (https://…)', 'https://');
      var safe = url && SMText.safeUrl(url.trim());
      if (!safe) { if (url) toast('Only https, http and mailto links are allowed.'); return; }
      var ed2 = el.querySelector('.cmp-editor'); ed2.focus();
      if (range && ed2.contains(range.startContainer)) { sel.removeAllRanges(); sel.addRange(range); }
      if (range && !range.collapsed && ed2.contains(range.startContainer)) document.execCommand('createLink', false, safe);
      else document.execCommand('insertHTML', false, '<a href="' + esc(safe) + '">' + esc(safe) + '</a>&nbsp;');
      saveDraft(); return;
    }
    if (t.closest('[data-sg-accept]')) { var e2 = el.querySelector('.cmp-editor'); comp.s.prev = e2.innerHTML; e2.innerText = comp.s.suggest; comp.s.suggest = null; drawCompose(true); saveDraft(); return; }
    if (t.closest('[data-sg-undo]')) { comp.s.suggest = null; drawCompose(true); return; }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('[data-stats-pref]')) {
      if (e.target.checked) localStorage.removeItem('sm-nostats'); else localStorage.setItem('sm-nostats', '1');
      toast(e.target.checked ? 'Usage counts are on' : 'Usage counts are off');
      return;
    }
    if (e.target.matches && e.target.matches('[data-report-pref]')) {
      if (e.target.checked) localStorage.removeItem('sm-noreport'); else localStorage.setItem('sm-noreport', '1');
      toast(e.target.checked ? 'Crash reports are on' : 'Crash reports are off');
      return;
    }
    var ap = e.target.closest && e.target.closest('[data-ai-pref]');
    if (ap) {
      var pref = ap.dataset.aiPref;
      if (pref === 'writing') SMAI.setWriting(ap.checked); else if (pref === 'search') SMAI.setSearch(ap.checked); else SMAI.setSummary(ap.checked);
      toast({ writing: ap.checked ? 'AI writing help is on' : 'AI writing help is off', search: ap.checked ? 'Smart search is on' : 'Smart search is off. Ask uses your words on this device only.',
        summary: ap.checked ? 'AI summary button is on' : 'AI summary button is off' }[pref] || '');
      return;
    }
    if (!comp || !comp.el.contains(e.target)) return;
    if (e.target.matches('[data-file-in],[data-img-in]')) {
      Array.prototype.forEach.call(e.target.files || [], function (f) { comp.s.atts.push({ name: f.name, size: f.size, type: f.type, image: /^image\//.test(f.type), file: f }); });
      e.target.value = '';
      comp.note = '';
      drawCompose(true);
      saveDraft();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!comp || !comp.el.contains(e.target)) return;
    var i = e.target.closest('[data-addr-in]');
    if (i && (e.key === 'Enter' || e.key === ',' || e.key === ';' || (e.key === 'Tab' && !e.shiftKey)) && i.value.trim()) { e.preventDefault(); takeAddresses(i.dataset.addrIn, i, true); }
    else if (i && e.key === 'Backspace' && !i.value && comp.s[i.dataset.addrIn].length) { comp.s[i.dataset.addrIn].pop(); drawCompose(true); comp.el.querySelector('[data-addr-in="' + i.dataset.addrIn + '"]').focus(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); var b = comp.el.querySelector('[data-cmp-send]'); if (b) b.click(); }
    if (e.key === 'Escape' && !menuEl && !dlg) { e.preventDefault(); closeCompose(); }
  });
  document.addEventListener('input', function (e) { if (comp && comp.el.contains(e.target)) { clearTimeout(comp.saveT); comp.saveT = setTimeout(saveDraft, 400); } });
  document.addEventListener('focusout', function (e) { if (comp && comp.el.contains(e.target) && e.target.matches('[data-addr-in]') && e.target.value.trim()) takeAddresses(e.target.dataset.addrIn, e.target); });
  // Keeps the compose window above the phone keyboard.
  if (window.visualViewport) visualViewport.addEventListener('resize', function () {
    if (!comp || innerWidth > 760) return;
    comp.el.style.height = visualViewport.height + 'px';
  });
  function openComposer(m, kind, body) { return openCompose(replyState(m, kind, body)); }
  function togglePin(m) { m.pinned = !m.pinned; saveFlags(m); syncFlag(m, 'pinned'); }
  function mailMenuAction(m, a) {
    if (a === 'unread') { m.read = false; saveFlags(m); syncFlag(m, 'read'); toast('Marked as unread'); history.back(); }
    if (a === 'pin') { togglePin(m); toast(m.pinned ? 'Pinned. Find it under Pinned.' : 'Unpinned'); renderNav(parseRoute()); var pb = $('.rd-tools [data-act="pin"]'); if (pb) pb.setAttribute('aria-pressed', String(!!m.pinned)); }
    if (a === 'gmail') window.open(gmailLink(m), '_blank', 'noopener,noreferrer');
    if (a === 'cal') addFromMail(m);
    if (a === 'move') moveDialog(m.id);
    if (a === 'junk') moveDialog(m.id, 'else');
  }

  // Lines written before the names changed (or by the owner's script) still have the old category names.
  function shownNames(text) {
    var now = { 'Exams & Academics': 'Courses', 'Personal': 'People', 'OTPs & Codes': 'OTPs & passwords', 'Other': 'Everything else' };
    return String(text || '').replace(/^(You moved ".*" from )(Exams & Academics|Personal|OTPs & Codes|Other)( to )/, function (all, a, b, c) { return a + now[b] + c; })
      .replace(/^((?:You moved ".*" from .+ to |Sorted ".*" (?:from \S+ )?into ))(Exams & Academics|Personal|OTPs & Codes|Other)(?=[ ,.(])/, function (all, a, b) { return a + now[b]; });
  }
  function viewActivity() {
    var rows = activity.map(function (a) {
      return '<li><time datetime="' + esc(a.at) + '">' + esc(ago(a.at)) + '</time><span>' + esc(shownNames(a.text)) + '</span></li>';
    }).join('');
    return '<div class="page page-in"><a class="back-link" href="#/more">' + icon('left') + 'More</a><h1 class="pg-title" style="margin-bottom:12px">Activity log</h1>' +
      '<p class="hint">Every sort, move and correction, newest first.</p>' +
      '<div class="card card-pad"><ul class="log">' + (rows || '<li>No activity yet.</li>') + '</ul></div></div>';
  }

  function viewMore() {
    var c = counts();
    function row(href, ic, label, sub) {
      return '<li><a class="simple-row" href="' + href + '" style="font-weight:500"><span class="row" style="gap:12px;flex-wrap:nowrap">' + icon(ic) + '<span><strong style="display:block;font-weight:600">' + label + '</strong><span class="hint">' + sub + '</span></span></span>' + icon('chevR') + '</a></li>';
    }
    return '<div class="page page-in"><div class="m-brand">' + icon('mail') + 'Smart Mail</div><h1 class="pg-title" style="margin-bottom:18px">More</h1>' +
      '<ul class="mlist">' + row('#/pinned', 'pin', 'Pinned', c.pinned ? c.pinned + ' email' + (c.pinned > 1 ? 's' : '') : 'Emails you pin stay here') + '</ul>' +
      '<p class="group-label">Categories</p><ul class="mlist stagger">' + CAT_ORDER.filter(function (k) { return !navHidden(k); }).map(function (k) {
        return row('#/c/' + k, CATS[k].icon, CATS[k].name, emails(c.total[k]) + ' · ' + c.unread[k] + ' unread');
      }).join('') + '</ul>' +
      '<p class="group-label">App</p><ul class="mlist">' +
        '<li><button class="simple-row" type="button" data-compose-more style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('pencil') + '<strong style="font-weight:600">Compose</strong></span>' + icon('chevR') + '</button></li>' +
        '<li><button class="simple-row" type="button" data-customize style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('sliders') + '<strong style="font-weight:600">Customize sidebar and theme</strong></span>' + icon('chevR') + '</button></li>' +
        row('#/activity', 'list', 'Activity log', 'What was sorted where, and why') +
        (serverState.admin ? row('#/members', 'shield', 'Admin', 'Members and announcements') : '') +
        row('#/settings', 'gear', 'Settings', 'Account, mail, appearance, AI and privacy') +
        row('#/help', 'help', 'Help', 'How to use Smart Mail') +
        '<li><button class="simple-row" type="button" data-invite style="width:100%;font-weight:500"><span class="row" style="gap:12px">' + icon('send') + '<strong style="font-weight:600">Invite a classmate</strong></span>' + icon('chevR') + '</button></li>' +
      '</ul></div>';
  }


