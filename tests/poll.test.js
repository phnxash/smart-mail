// B9: how often the open app asks "anything new?" (app/poll.js) and how app.js uses it.
// Run with:  node tests/poll.test.js
const assert = require('assert');
const fs = require('fs');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}

let P = null;
try { P = require('../app/poll.js'); } catch (e) { total++; console.log('FAIL app/poll.js does not load: ' + e.message); }
if (P) {
  check('B9 every 20 seconds, as Settings says', P.delay(0), 20000);
  check('B9 after failed checks it waits longer each time', [1, 2, 3].map(P.delay), [40000, 80000, 160000]);
  check('B9 but never more than 5 minutes', [5, 50].map(P.delay), [300000, 300000]);
  check('B9 coming back right after a check does not check again', [P.soon(Date.now() - 2000), P.soon(Date.now() - 60000), P.soon(0)], [true, false, false]);
}

const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const live = app.slice(app.indexOf('var liveHid'), app.indexOf('// Reminders: now'));
check('B9 no check 250 ms after the last one', /setTimeout\([^)]*\b(250|300)\b/.test(live), false);
check('B9 the next check waits SMPoll.delay', /setTimeout\(liveCheck, SMPoll\.delay\(liveFails\)\)/.test(live), true);
check('B9 a failed check makes the next one wait longer, a good one resets it', /liveFails\+\+/.test(live) && /liveFails = 0/.test(live), true);
check('B9 it checks when you come back to the app', /addEventListener\('focus'/.test(live) && /visibilitychange/.test(live), true);
check('B9 nothing is checked while the app is hidden', /document\.hidden/.test(live), true);
const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
check('B9 index.html loads poll.js before app.js', html.indexOf('src="poll.js"') > 0 && html.indexOf('src="poll.js"') < html.indexOf('src="app.js"'), true);
check('B9 the service worker caches poll.js', /'poll\.js'/.test(sw), true);

console.log(`${passed}/${total} poll tests passed`);
process.exit(passed === total ? 0 : 1);
