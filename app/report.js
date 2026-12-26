// Error reporting: when the app crashes, tell us what broke, never what you were reading.
// A report has only: the app version, the error type, a cleaned-up error message, the file and line
// in our own code, the screen name (like "calendar", never an email id), and the browser name.
// Anything that could come from your mail is removed before it leaves: addresses, links, quoted text,
// long numbers, keys, and words in other scripts. At most 5 reports per visit, each one only once.
// You can turn it off in Settings (Privacy). Test mode and demo mode never send anything.
(function (root) {
  'use strict';
  var VERSION = 'v82'; // keep in step with CACHE in sw.js (a test checks it)
  var MAX = 5;

  // Removes everything that could be personal from an error message. Pure, so the tests can call it.
  function scrub(text) {
    return String(text == null ? '' : text)
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[address]')
      .replace(/\b(https?|blob|data|chrome-extension):[^\s'")\]]*/gi, '[link]')
      .replace(/(["'`‘“])[^"'`’”]{0,400}["'`’”]/g, '[text]')
      .replace(/\b(ya29\.|AKfy|sk-|gsk_|AIza|ghp_|eyJ)[\w.\-]*/g, '[key]')
      .replace(/[A-Za-z0-9_\-]{24,}/g, '[id]')
      .replace(/\d{4,}/g, '[n]')
      .replace(/[^\x00-\x7f]+(\s+[^\x00-\x7f]+)*/g, '[text]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
  }
  // The first place in our own code: "app.js:120:9". Other scripts (extensions, Google) are left out.
  function where(stack) {
    var m = /\/([a-z0-9_-]+\.js):(\d+):(\d+)/i.exec(String(stack || ''));
    return m ? m[1] + ':' + m[2] + ':' + m[3] : '';
  }
  function browser(ua) {
    ua = String(ua || '');
    var m = /(Edg|OPR)\/(\d+)/.exec(ua) || /(Chrome|Firefox|Version)\/(\d+)/.exec(ua);
    var name = !m ? 'Other' : m[1] === 'Edg' ? 'Edge' : m[1] === 'OPR' ? 'Opera' : m[1] === 'Version' ? 'Safari' : m[1];
    return name + (m ? ' ' + m[2] : '') + (/Mobi|Android|iPhone|iPad/.test(ua) ? ' mobile' : '');
  }
  // One report from an error (or a rejected promise's reason).
  function build(err, extra) {
    var e = err || {}, x = extra || {};
    var name = /^[A-Za-z]{1,30}$/.test(e.name || '') ? e.name : 'Error';
    return { action: 'report', v: VERSION, kind: x.kind === 'promise' ? 'promise' : 'error', name: name,
      msg: scrub(e.message != null ? e.message : e), at: where(e.stack) || where(x.file ? x.file + ':' + (x.line || 0) + ':' + (x.col || 0) : ''),
      screen: /^[a-z0-9]{1,12}$/.test(x.screen || '') ? x.screen : '', browser: browser(x.ua) };
  }

  var API = { scrub: scrub, where: where, browser: browser, build: build, VERSION: VERSION };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------- In the browser ----------
  var seen = {}, count = 0;
  API.sent = []; // what this visit sent (the browser tests read it)
  function off() {
    try { return localStorage.getItem('sm-noreport') === '1' || sessionStorage.getItem('sm-tester') === '1'; } catch (e) { return true; }
  }
  function send(err, extra) {
    if (count >= MAX) return;
    var SM = root.SM, r;
    try { r = build(err, Object.assign({ ua: navigator.userAgent, screen: SM && SM.route ? SM.route().name : '' }, extra)); } catch (e) { return; }
    var key = r.name + r.msg + r.at;
    if (seen[key]) return;
    seen[key] = 1; count++;
    API.sent.push(r);
    if (off() || !SM || !SM.post || SM.mode() === 'demo') return;
    try { SM.post(r).catch(function () {}); } catch (e) { /* never let a report break the app */ }
  }
  root.addEventListener('error', function (ev) {
    if (!ev.error && !ev.message) return; // a picture or script that did not load: not a crash
    send(ev.error || { message: ev.message }, { file: ev.filename, line: ev.lineno, col: ev.colno });
  });
  root.addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason;
    if (r && (r.name === 'AbortError' || r.redirecting)) return; // Stop pressed, or a sign-in redirect
    send(r instanceof Error ? r : { message: r && r.message ? r.message : String(r) }, { kind: 'promise' });
  });
  API.send = send;
  root.SMReport = API;
})(this);
