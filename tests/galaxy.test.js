// D3: the Mail Galaxy counts the same mail as All mail, and its labels sit under the planets.
// E7: it stays smooth on a phone, labels stay on screen, planets are sized by mail count.
// Run with:  node tests/galaxy.test.js
// (space.js needs WebGL, so the drawing was checked in a headless browser; these checks keep the fix in place.)
const assert = require('assert');
const fs = require('fs');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const space = fs.readFileSync(__dirname + '/../app/space.js', 'utf8').replace(/\r\n/g, '\n'); // a Windows checkout has CRLF

t('the galaxy gets the same mail as All mail (old one-time codes stay hidden)', () => {
  const bridge = app.slice(app.indexOf('var bridge = {'), app.indexOf('var bridge = {') + 200);
  assert.ok(/getMail: function \(\) \{ return visibleMail\(\); \}/.test(bridge), bridge);
});

t('"N emails in orbit" and "N unread" count every section, like All mail (Junk too)', () => {
  assert.ok(/const total = all\.length;/.test(space), 'total is all of it');
  assert.ok(!/m\.section !== 'junk'\)\.length/.test(space), 'Junk is no longer left out of the total');
  assert.ok(/\n\s+if \(k !== 'pinned'\) unreadTotal \+= unread;/.test(space) && !/if \(k !== 'junk'\) unreadTotal/.test(space), 'unread counts Junk too');
});

t('each planet label hangs under its planet as the camera sees it, never over it', () => {
  assert.ok(/this\.addLabel\(label, lo, 0\.5, 0, true\)\.key = k;/.test(space), 'the label is pinned by its top edge and kept on screen');
  assert.ok(/p\.labelObj\.position\.setFromMatrixColumn\(this\.camera\.matrixWorld, 1\)\.multiplyScalar\(-\(p\.radius \+ [\d.]+\)\);/.test(space), 'placed along the camera\'s down direction, just past the planet edge');
});

// E7. Measured in a headless browser at 390 px, 3x pixels, CPU slowed 4x: 12 frames a second before, 44 after.
t('E7: see-through two-sided materials are drawn in one pass (three.js otherwise rebuilt their shader settings twice a frame)', () => {
  const mats = space.match(/new T\.\w+Material\(\{[^}]*side: T\.DoubleSide[^}]*\}/g) || [];
  assert.ok(mats.length >= 2, 'found ' + mats.length);
  mats.forEach((m) => { if (/transparent: true/.test(m)) assert.ok(/forceSinglePass: true/.test(m), m); });
});

t('E7: labels are moved by one transform, written only when they move; no CSS2DRenderer in the frame loop', () => {
  assert.ok(!/CSS2DRenderer\(|CSS2DObject\(/.test(space), 'CSS2DRenderer and CSS2DObject are gone');
  assert.ok(/this\.placeLabels\(\);\n\s+\}/.test(space), 'placeLabels() at the end of the frame');
  const place = space.slice(space.indexOf('  placeLabels() {'), space.indexOf('  // ----- Stars'));
  assert.ok(/if \(on !== l\.shown\)/.test(place) && /if \(x === l\.x && y === l\.y\) continue;/.test(place), 'writes only on change');
  assert.ok(/x = SMLook\.labelX\(x, l\.w, W, 8\);/.test(place), 'planet labels stay on screen');
  assert.ok(/halo\.visible = false; \/\/ no glow/.test(space) && !/card\.halo\.material\.opacity = 0;/.test(space), 'the unseen glow sprite behind every card is not drawn');
  assert.ok(/new T\.WebGLRenderer\(\{ antialias: false/.test(space), 'no canvas antialias: the scene is drawn into the composer\'s buffer');
});

t('Real space: dark in every theme, many stars, fewer on a phone, no costly glow pass there, still when motion is reduced', () => {
  assert.ok(!/starLayers \|\| \[\]\)\.forEach\(\(l\) => \{ l\.visible = false; \}\)/.test(space), 'the star field is no longer hidden');
  assert.ok(!/THEME|getComputedStyle/.test(space), 'the page theme does not reach space');
  const [, phone, desk] = space.match(/const n = \(this\.small \? \[([\d, ]+)\] : \[([\d, ]+)\]\)\[layer\];/), sum = (s) => s.split(',').reduce((a, n) => a + +n, 0);
  assert.ok(sum(phone) >= 1000 && sum(phone) < sum(desk) / 2, phone + ' / ' + desk);
  assert.ok(/this\.bloom\.enabled = !small;/.test(space), 'no bloom on a phone');
  assert.ok(/s\.material\.opacity = [\d.]+ \+ Math\.sin\([^;]*\) \* [\d.]+ \* motion;/.test(space), 'no twinkle with reduced motion');
});

t('E7: planet size follows the mail count; phones show short names and step back to fit the ring', () => {
  assert.ok(/p\.targetRadius = SMLook\.planetRadius\(bySec\[k\]\.length, most\);/.test(space));
  assert.ok(/narrow \? sec\.short : sec\.name/.test(space) && /setAttribute\('aria-label', `\$\{sec\.name\}/.test(space), 'short name on a phone, full name for screen readers');
  assert.ok(/const need = \(46 \+ SMLook\.PLANET_MAX\) \/ [\d.]+ \/ across/.test(space), 'home view fits the inner ring on a narrow screen');
  assert.ok(/this\.coreLabelObj\.position\.setFromMatrixColumn\(this\.camera\.matrixWorld, 1\)\.multiplyScalar\(-[\d.]+\)/.test(space), '"You" hangs under the core, not over it');
});

t('Pinned mail is never dropped for being old: the app keeps the newest 400 and every pinned one', () => {
  const g = fs.readFileSync(__dirname + '/../app/google.js', 'utf8').replace(/\r\n/g, '\n');
  const src = g.slice(g.indexOf('  function newest('), g.indexOf('  // ---------- Sign in'));
  const newest = new Function('KEEP', src + 'return newest;')(3);
  const m = (id, date) => ({ id, date }), list = [m('old', '1'), m('older', '0'), m('c', '4'), m('b', '3'), m('a', '5')];
  assert.deepStrictEqual(newest(list, [{ id: 'older', pinned: true }, { id: 'old', pinned: false }]).map((x) => x.id), ['a', 'c', 'b', 'older']);
  assert.ok(/d\.mail = newest\(added\.concat\(d\.mail\), data\(\)\.mail\);/.test(g), 'used when new mail comes in');
});

t('Bug hunt: a hidden planet (empty Junk) cannot be hovered or clicked', () => {
  const pick = space.slice(space.indexOf('  pick() {'), space.indexOf('  onPointerMove('));
  assert.ok(/ORDER\.forEach\(\(k\) => \{ if \(this\.planets\[k\]\.group\.visible\) targets\.push\(this\.planets\[k\]\.ball\); \}\);/.test(pick), 'only visible planets are pick targets');
});
t('Review 9: planet labels step clear of the "You" label every frame', () => {
  const pl = space.slice(space.indexOf('  placeLabels() {'), space.indexOf('  // ----- Stars'));
  assert.ok(/const core = this\.coreBox\(v, W, H\);/.test(pl) && /SMLook\.clearOf\(/.test(pl), 'placeLabels moves planet labels off the You label');
});

console.log(passed + '/' + total + ' galaxy checks passed');
process.exit(passed === total ? 0 : 1);
