// Smart Mail - how often the open app asks "anything new?" (B9). No browser needed, so tests/poll.test.js runs it in Node.
// Every 20 seconds while the app is open (as Settings says), at once when you come back to it, and after a failed
// check a little longer each time (40 s, 80 s, ... up to 5 minutes), so bad signal or an expired sign-in is not hammered.
(function (root) {
  'use strict';
  var BASE = 20e3, MAX = 5 * 60e3, GAP = 5e3;

  function delay(fails) { return Math.min(MAX, BASE * Math.pow(2, Math.max(0, fails || 0))); }
  // Coming back (focus, the tab shows again, back online) checks at once, unless a check finished in the last 5 seconds.
  function soon(lastAt, now) { return !!lastAt && (now || Date.now()) - lastAt < GAP; }

  var API = { BASE: BASE, MAX: MAX, delay: delay, soon: soon };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMPoll = API;
})(this);
