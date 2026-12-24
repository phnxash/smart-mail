// Smart Mail - how often the open app asks "anything new?" (B9, S2). No browser needed, so tests/poll.test.js runs it in Node.
// Google sign-in: every 5 seconds while the app is on screen, so new mail shows within about 5 seconds without
// draining the battery (review 10; it was every second). Each check is one tiny Gmail call (the mailbox change number). Private link: every 20 seconds, because each
// check runs the Apps Script, which takes 1-3 seconds by itself. Never back to back: the next check starts a set time
// after the last one ends. At once when you come back to the app. After a failed check, longer each time (up to
// 5 minutes), so bad signal or an expired sign-in is not hammered.
(function (root) {
  'use strict';
  var FAST = 5e3, BASE = 20e3, MAX = 5 * 60e3, GAP = 5e3;

  function delay(fails, fast) { return Math.min(MAX, (fast ? FAST : BASE) * Math.pow(2, Math.max(0, fails || 0))); }
  // Coming back (focus, the tab shows again, back online) checks at once, unless a check finished in the last 5 seconds.
  function soon(lastAt, now) { return !!lastAt && (now || Date.now()) - lastAt < GAP; }

  var API = { FAST: FAST, BASE: BASE, MAX: MAX, delay: delay, soon: soon };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMPoll = API;
})(this);
