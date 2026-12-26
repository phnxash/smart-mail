  // ---------- Drafts (one per message, app/drafts.js) ----------
  // The text is kept in localStorage ("sm-drafts"); the files you attach in IndexedDB, under the draft's key.
  function drafts() { var all = store.get('sm-drafts', {}); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; }
  // Returns false when the browser would not keep it (storage full).
  function saveDraft() {
    if (!comp) return true;
    var s = comp.s, ed = comp.el.querySelector('.cmp-editor'), subj = comp.el.querySelector('[data-cmp-subj]');
    if (subj) s.subject = subj.value;
    var all = drafts();
    if (hasContent()) {
      all[comp.key] = SMDrafts.snapshot(s, ed ? ed.innerHTML : '');
      all[comp.key].files += comp.waitFiles; // still coming back from IndexedDB
    } else delete all[comp.key];
    saveFiles(comp);
    try { store.set('sm-drafts', all); return true; } catch (e) { return false; }
  }
  function dropDraft(key) {
    var all = drafts();
    if (all[key]) { delete all[key]; try { store.set('sm-drafts', all); } catch (e) { /* storage blocked */ } }
    queueFiles(function () { return idbDel(SMDrafts.filesKey(key)); });
  }
  // Smart Mail used to keep a single draft ("sm-draft"). It moves into the list under its own key, never over a newer one.
  function adoptOldDraft() {
    var old = store.get('sm-draft', null);
    if (!old) return;
    try { store.set('sm-drafts', SMDrafts.adopt(drafts(), old)); localStorage.removeItem('sm-draft'); } catch (e) { /* kept for next time */ }
  }
  adoptOldDraft();
  // File writes run one after another, so a later change (or a discard) never lands before an earlier one.
  var filesQ = Promise.resolve(true);
  function queueFiles(fn) { filesQ = filesQ.then(fn).catch(function () { return false; }); return filesQ; }
  function filesSig(list) { return list.map(function (a) { return a.name + ':' + a.size + ':' + ((a.file && a.file.lastModified) || 0); }).join('|'); }
  // Writes the attached files again only when they change. me.filesP says whether the last write worked.
  function saveFiles(me) {
    if (me.waitFiles) return;
    var files = me.s.atts.filter(function (a) { return a.file; }), sig = filesSig(files);
    if (sig === me.filesSig) return;
    me.filesSig = sig;
    var key = SMDrafts.filesKey(me.key);
    me.filesP = queueFiles(function () {
      if (!files.length) return idbDel(key).then(function () { return true; });
      return idbPut(key, files.map(function (a) { return { name: a.name, size: a.size, type: a.type, image: !!a.image, file: a.file }; }));
    });
  }
  // A saved draft's files come back from IndexedDB. If some could not be kept, compose says so.
  function loadFiles(me) {
    queueFiles(function () { return idbGet(SMDrafts.filesKey(me.key)); }).then(function (list) {
      list = Array.isArray(list) ? list.filter(function (a) { return a && a.file; }) : [];
      var lost = me.waitFiles - list.length;
      me.waitFiles = 0;
      me.filesSig = filesSig(list);
      me.s.atts = me.s.atts.concat(list.map(function (a) { return { name: a.name, size: a.size, type: a.type, image: !!a.image, file: a.file }; }));
      if (lost > 0) me.note = (lost === 1 ? '1 attached file was' : lost + ' attached files were') + ' not kept with this draft. Attach ' + (lost === 1 ? 'it' : 'them') + ' again before you send.';
      if (comp !== me) return;
      // Only the file list and the note change, so what you are typing keeps its place.
      var box = me.el.querySelector('.cmp-atts'), html = attsHtml(me.s);
      if (box) box.outerHTML = html; else me.el.querySelector('.cmp-foot').insertAdjacentHTML('beforebegin', html);
      var st = me.el.querySelector('.cmp-status'); if (st && me.note) st.textContent = me.note;
      saveFiles(me);
    });
  }
