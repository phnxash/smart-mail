// Smart Mail - dates inside a PDF attachment (a circular, a timetable). Only when the student taps "Find dates".
// PDF.js is hosted with the app (app/vendor/pdfjs, copied by tools/vendor-pdf.js; no CDN) and loaded only then.
// It reads the text layer on this device; nothing is sent. A scanned PDF has no text layer: Smart Mail says so
// and does not guess. The same text and date code runs in Node for the evaluation (eval/pdf.js).
(function (root) {
  'use strict';
  var MAX_PAGES = 20;

  // pdfjs: the loaded PDF.js module. data: the file's bytes (Uint8Array). Resolves to { text, pages, scanned }.
  function extract(pdfjs, data, opts) {
    opts = opts || {};
    var task = pdfjs.getDocument(Object.assign({ data: data, isEvalSupported: false, disableFontFace: true, verbosity: 0, useSystemFonts: false, stopAtErrors: false }, opts.doc || {}));
    return task.promise.then(function (doc) {
      var n = Math.min(doc.numPages, MAX_PAGES), out = [], chain = Promise.resolve();
      for (var i = 1; i <= n; i++) {
        (function (p) {
          chain = chain.then(function () { return doc.getPage(p); }).then(function (page) { return page.getTextContent(); }).then(function (tc) {
            var s = '';
            tc.items.forEach(function (it) { if (typeof it.str === 'string') s += it.str + (it.hasEOL ? '\n' : (it.str && !/\s$/.test(it.str) ? ' ' : '')); });
            out.push(s.replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim());
          });
        })(i);
      }
      return chain.then(function () {
        var text = out.join('\n\n');
        if (doc.destroy) doc.destroy();
        // Fewer than 30 letters on the pages read: a scanned image, not text.
        return { text: text, pages: doc.numPages, scanned: (text.match(/[A-Za-z]/g) || []).length < 30 };
      });
    });
  }

  // The date in the PDF's text, read the same way as an email's (backend/Extract.js through rules). rules: SMRules
  // or the Extract module. mail: { subject, date, section }. Returns { iso, label, sure, quote } or null.
  function dateIn(rules, text, mail) {
    var email = { subject: mail.subject || '', body: text, date: mail.date, fromName: '', from: '', links: [] };
    if (mail.section === 'opportunities') {
      var c = rules.extractCardFree(email);
      if (c && c.deadline_iso) return { iso: c.deadline_iso, label: 'Registration closes', sure: c.deadline_sure, quote: c.deadline_quote };
      if (c && c.event_start_iso) return { iso: c.event_start_iso, label: 'Event', sure: c.start_sure, quote: c.start_quote };
      return null;
    }
    return rules.findDeadline(email, mail.section === 'personal' ? 'personal' : 'academics');
  }

  var lib = null;
  // Browser: loads PDF.js from this site the first time it is needed.
  function load() {
    if (!lib) {
      var base = new URL('vendor/pdfjs/', location.href).href;
      lib = import(base + 'pdf.min.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js'; return m; });
      lib.catch(function () { lib = null; });
    }
    return lib;
  }
  function read(bytes) { return load().then(function (pdfjs) { return extract(pdfjs, bytes); }); }

  var API = { extract: extract, dateIn: dateIn, read: read, MAX_PAGES: MAX_PAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMPdf = API;
})(this);
