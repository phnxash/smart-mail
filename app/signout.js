// Smart Mail - signing out always finishes. Each step (turn off notifications, tell Google, clear the device)
// gets a time limit, and a step that fails or never answers cannot stop the next one. No browser needed,
// so tests/signout.test.js runs it in Node. app.js uses it for Settings > Sign out.
(function (root) {
  // Resolves with the promise's value, or with `fallback` after `ms`; never rejects.
  function withTimeout(p, ms, fallback) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(fallback); } }, ms);
      Promise.resolve().then(function () { return typeof p === 'function' ? p() : p; }).then(
        function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
        function () { if (!done) { done = true; clearTimeout(t); resolve(fallback); } });
    });
  }
  // Runs the steps one after another ([fn, ms] pairs); resolves once all have finished or timed out.
  function run(steps) {
    return steps.reduce(function (chain, s) {
      return chain.then(function () { return s && s[0] ? withTimeout(s[0], s[1] || 4000, null) : null; });
    }, Promise.resolve()).then(function () { return true; });
  }
  var API = { withTimeout: withTimeout, run: run };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMSignOut = API;
})(this);
