// Smart Mail - what signing out forgets on this device. No browser needed, so tests/device.test.js runs it in Node.
// Everything Smart Mail keeps in the browser starts with "sm-": mail, chat, names, profile, drafts, reminders,
// settings, keys. Signing out (or disconnecting) forgets all of it, so the next person on a shared computer
// sees nothing, except how the app looks (the theme and the sidebar) and whether Smart search may send the typed
// search words to the AI: a privacy choice stays as it was set. app.js also clears the IndexedDB copy.
(function (root) {
  'use strict';
  var KEEP = { 'sm-theme': 1, 'sm-sidebar': 1, 'sm-ai-search': 1, 'sm-density': 1, 'sm-noreport': 1, 'sm-nostats': 1 };

  // Removes every "sm-" key except the look from one storage (localStorage or sessionStorage).
  // Returns the keys it removed. Storage that cannot be read is left alone, and sign-out goes on.
  function forget(storage) {
    var gone = [];
    try {
      // All the names first: a browser may reorder the keys as they are removed, which would skip some.
      var keys = [];
      for (var i = 0; i < storage.length; i++) keys.push(storage.key(i));
      keys.forEach(function (k) {
        if (k && k.indexOf('sm-') === 0 && !KEEP[k]) { storage.removeItem(k); gone.push(k); }
      });
    } catch (e) { /* storage blocked */ }
    return gone;
  }

  var API = { forget: forget, keep: Object.keys(KEEP) };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMDevice = API;
})(this);
