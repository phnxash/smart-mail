// What signing out forgets on this device (app/device.js, used by both Sign out buttons). Run: node tests/device.test.js
const fs = require('fs');
let pass = 0, fail = 0;
function check(name, ok, got) { if (ok) pass++; else { fail++; console.log('FAIL: ' + name + (got !== undefined ? '  (got ' + JSON.stringify(got) + ')' : '')); } }

let D = {};
try { D = require('../app/device.js'); } catch (e) { /* not there yet */ }

// A made-up localStorage with what Smart Mail keeps, plus a key of another site on the same address.
function storage(keys) {
  const m = new Map(keys.map((k) => [k, 'x']));
  return { get length() { return m.size; }, key: (i) => Array.from(m.keys())[i] || null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), keys: () => Array.from(m.keys()).sort() };
}
const MINE = ['sm-api', 'sm-cache', 'sm-state', 'sm-activity', 'sm-flags', 'sm-demo', 'sm-gtoken', 'sm-google', 'sm-g-data', 'sm-g-role', 'sm-g-member',
  'sm-me', 'sm-profile', 'sm-ai-name', 'sm-chat-v1', 'sm-chat-memory', 'sm-chat-name', 'sm-chat-deep', 'sm-draft', 'sm-cal', 'sm-remind', 'sm-snooze',
  'sm-done', 'sm-corrections', 'sm-courses', 'sm-going', 'sm-new', 'sm-ann-hidden', 'sm-oauth-state', 'sm-return', 'sm-push-sync', 'sm-t-data', 'sm-tester'];
const s = storage(MINE.concat(['sm-theme', 'sm-sidebar', 'other-site-key']));
const gone = D.forget ? D.forget(s) : [];
check('C1 everything Smart Mail kept is forgotten', MINE.every((k) => s.getItem(k) === null), s.keys());
check('C1 only the look stays: theme and sidebar', s.getItem('sm-theme') === 'x' && s.getItem('sm-sidebar') === 'x', s.keys());
check('C1 keys of other sites are left alone', s.getItem('other-site-key') === 'x');
const s2 = storage(MINE.concat(['sm-ai-search']));
if (D.forget) D.forget(s2);
check('a Smart search choice (on or off) is kept after sign-out, nothing else of yours', s2.getItem('sm-ai-search') === 'x' && MINE.every((k) => s2.getItem(k) === null), s2.keys());
check('C1 it says what it forgot', gone.length === MINE.length, gone.length);
// Chrome may reorder the keys when one is removed, so removing while counting can skip one (a real
// browser left the chat memory behind this way).
function reordering(keys) {
  let list = keys.slice();
  return { get length() { return list.length; }, key: (i) => (i < list.length ? list[i] : null), getItem: (k) => (list.includes(k) ? 'x' : null),
    removeItem: (k) => { list = list.filter((x) => x !== k); if (list.length) list.push(list.shift()); }, keys: () => list.slice().sort() };
}
const r = reordering(MINE.concat(['sm-theme', 'sm-sidebar']));
if (D.forget) D.forget(r);
check('C1 every key goes even when the browser reorders them as they are removed', MINE.every((k) => r.getItem(k) === null), r.keys());
check('C1 blocked storage does not stop sign-out', (() => { try { D.forget({ get length() { throw new Error('blocked'); } }); return true; } catch (e) { return false; } })());

// Both Sign out buttons use it, and the IndexedDB copy is cleared too.
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
check('C1 no hand-made key lists are left in the sign-out code', !/\['sm-api', 'sm-cache'/.test(app));
// Sign out / Disconnect in Settings, Sign out on the sign-in screen, and a device whose key was changed
// ("Sign out all other devices", say after losing a phone).
check('C1 all three ways of being signed out forget the device', (app.match(/\bforgetDevice\b/g) || []).length >= 4 && /function forgetDevice\(\) \{[\s\S]{0,300}idbClear\(\)/.test(app),
  (app.match(/\bforgetDevice\b/g) || []).length);
const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
check('C1 the page loads device.js before app.js', html.indexOf('src="device.js"') !== -1 && html.indexOf('src="device.js"') < html.indexOf('src="app.js"'));
check('C1 the app works offline with it', /'device\.js'/.test(sw));

// F1 (found while testing C1): a saved copy without a mail list (say, a reply from a server on another
// version during an update) stopped the app at start-up, every time, until the browser data was cleared.
check('F1 start-up uses the saved mail only when it is a list', /mail = Array\.isArray\(cache\.mail\) \? cache\.mail : \[\];/.test(app));
check('F1 a reply without a mail list keeps the mail on screen and saves no broken copy', /var list = Array\.isArray\(data\.mail\) \? data\.mail : mail;/.test(app) &&
  !/store\.set\('sm-cache', \{ mail: data\.mail/.test(app));

console.log(fail ? fail + ' device tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' device tests passed');
process.exit(fail ? 1 : 0);
