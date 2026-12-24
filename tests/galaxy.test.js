// D3: the Mail Galaxy counts the same mail as All mail, and its labels sit under the planets. Run with:  node tests/galaxy.test.js
// (space.js needs WebGL, so the drawing was checked in a headless browser; these checks keep the fix in place.)
const assert = require('assert');
const fs = require('fs');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const space = fs.readFileSync(__dirname + '/../app/space.js', 'utf8');

t('the galaxy gets the same mail as All mail (old one-time codes stay hidden)', () => {
  const bridge = app.slice(app.indexOf('var bridge = {'), app.indexOf('var bridge = {') + 200);
  assert.ok(/getMail: function \(\) \{ return visibleMail\(\); \}/.test(bridge), bridge);
});

t('"N emails in orbit" and "N unread" count every section, like All mail (Junk too)', () => {
  assert.ok(/const total = all\.length;/.test(space), 'total is all of it');
  assert.ok(!/m\.section !== 'junk'\)\.length/.test(space), 'Junk is no longer left out of the total');
  assert.ok(/\n\s+unreadTotal \+= unread;/.test(space) && !/if \(k !== 'junk'\) unreadTotal/.test(space), 'unread counts Junk too');
});

t('each planet label hangs under its planet as the camera sees it, never over it', () => {
  assert.ok(/lo\.center\.set\(0\.5, 0\);/.test(space), 'the label is pinned by its top edge');
  assert.ok(/p\.labelObj\.position\.setFromMatrixColumn\(this\.camera\.matrixWorld, 1\)\.multiplyScalar\(-\(p\.radius \+ [\d.]+\)\);/.test(space), 'placed along the camera\'s down direction, just past the planet edge');
});

console.log(passed + '/' + total + ' galaxy checks passed');
process.exit(passed === total ? 0 : 1);
