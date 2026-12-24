// D2: nothing is cut mid-word or hidden under the AI button on phones. Run with:  node tests/layout.test.js
// (The real sizes were measured in a headless browser at 360-1440 px; these checks keep the fix in place.)
const assert = require('assert');
const fs = require('fs');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');

t('the Ask box shows the short hint wherever the long example would be cut', () => {
  const fn = app.slice(app.indexOf('function fitAsk('), app.indexOf('function fitAsk(') + 900);
  assert.ok(fn.length > 100, 'fitAsk exists');
  assert.ok(/measureText\(full\)\.width <= room \? full : 'Ask about your mail'/.test(fn), 'measures the example against the room in the box');
  assert.ok(/s\.fontStyle \+ ' ' \+ s\.fontWeight \+ ' ' \+ s\.fontSize \+ ' ' \+ s\.fontFamily/.test(fn), 'builds the font from its parts (Firefox has no font shorthand here)');
  const render = app.slice(app.indexOf('main.innerHTML = sameRoute ?'), app.indexOf('prevRouteKey = key;'));
  assert.ok(/fitAsk\(\);/.test(render), 'runs after every page is drawn');
  assert.ok(/addEventListener\('resize', fitAsk\)/.test(app), 'and when the window changes size');
});

t('on phones the last item of a page can scroll above the AI button', () => {
  const fab = /@media \(max-width: 760px\) \{ \.ai-fab \{ bottom: calc\((\d+)px/.exec(css);
  const pad = /@media \(max-width: 760px\) \{[\s\S]*?\.content \{ padding: [^;]*? calc\((\d+)px \+ env\(safe-area-inset-bottom\)\) max/.exec(css);
  assert.ok(fab && pad, 'found both sizes');
  const FAB_SIZE = 44, GAP = 12; // the round button on phones (label hidden), measured
  assert.ok(Number(pad[1]) >= Number(fab[1]) + FAB_SIZE + GAP, 'bottom room ' + pad[1] + 'px must clear the button top at ' + (Number(fab[1]) + FAB_SIZE) + 'px');
});

console.log(passed + '/' + total + ' layout checks passed');
process.exit(passed === total ? 0 : 1);
