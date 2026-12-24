// Smart Mail - drafts kept on this device: one for a new message, and one each for a reply, reply all and
// forward of every email, so writing one never replaces another. No browser needed, so tests/drafts.test.js
// runs it in Node. app.js keeps the list in localStorage ("sm-drafts") and the files you attach in IndexedDB
// (filesKey); a forward's own attachments are kept as links to the original email and read again when you send.
(function (root) {
  'use strict';

  function keyOf(s) { return !s || !s.kind || s.kind === 'new' || !s.mid ? 'new' : s.kind + ':' + s.mid; }
  function filesKey(key) { return 'draft-files:' + key; }

  // What a draft keeps of the compose state. html is what the editor shows. Files are not in it (IndexedDB).
  function snapshot(s, html) {
    var atts = s.atts || [];
    return {
      kind: s.kind || 'new', mid: s.mid || '', to: s.to || [], cc: s.cc || [], bcc: s.bcc || [], subject: s.subject || '',
      html: html || '', tail: s.tail || '', thread: s.thread || '', irt: s.irt || '', refs: s.refs || '', at: Date.now(),
      remote: atts.filter(function (a) { return a.remote; }).map(function (a) { return { name: a.name, size: a.size, type: a.type, remote: a.remote }; }),
      files: atts.filter(function (a) { return a.file; }).length
    };
  }

  // Opening compose: the saved draft for that message, if there is one. ask is true when the new start has
  // its own content (a prefilled message, or AI text for a reply): then the app asks before replacing it.
  function choose(all, init) {
    var key = keyOf(init), saved = (all && all[key]) || null;
    var own = !!init && (keyOf(init) === 'new' ? !!((init.to && init.to.length) || init.subject || init.body) : !!init.body);
    return { key: key, saved: saved, ask: !!saved && own };
  }

  // The single draft kept before ("sm-draft") moves into the list under its own key, never over a newer one.
  function adopt(all, old) {
    all = all || {};
    if (old && typeof old === 'object') { var k = keyOf(old); if (!all[k]) all[k] = old; }
    return all;
  }

  var API = { keyOf: keyOf, filesKey: filesKey, snapshot: snapshot, choose: choose, adopt: adopt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMDrafts = API;
})(this);
