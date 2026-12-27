// Part E: steady avatar colours and initials, urgency words, and that the new graphics are wired in. Run with:  node tests/look.test.js
const assert = require('assert');
const fs = require('fs');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const L = require('../app/look.js');

function contrast(hex, other) {
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const a = lum(hex), b = lum(other); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

t('the same sender always gets the same avatar colour; different senders spread over the colours', () => {
  assert.strictEqual(L.avatarColor('rahul@srmap.edu.in'), L.avatarColor('RAHUL@srmap.edu.in'));
  const used = new Set(['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com', 'exams@srmap.edu.in', 'noreply@github.com', 'rahul@srmap.edu.in', 'hod@srmap.edu.in', 'z@y.org', 'q@w.in'].map(L.avatarColor));
  assert.ok(used.size >= 5, 'only ' + used.size + ' colours used');
});

t('white initials on every avatar colour meet WCAG AA (4.5:1)', () => {
  for (const c of L.COLORS) assert.ok(contrast(c, '#FFFFFF') >= 4.5, c + ' is ' + contrast(c, '#FFFFFF').toFixed(2));
});

t('initials from a name, or the first letter of the email', () => {
  assert.strictEqual(L.initials('Rahul Kumar', 'r@x.com'), 'RK');
  assert.strictEqual(L.initials('GitHub', 'n@github.com'), 'G');
  assert.strictEqual(L.initials('"Office of Examinations"', 'e@x.com'), 'OE');
  assert.strictEqual(L.initials('', 'sita@srmap.edu.in'), 'S');
  assert.strictEqual(L.initials('', ''), '?');
});

t('urgency by the local calendar day', () => {
  const now = new Date(2026, 11, 24, 15, 0).getTime();
  const at = (d, h) => new Date(2026, 11, 24 + d, h || 9, 0).toISOString();
  assert.deepStrictEqual([at(-1), at(0, 23), at(1, 1), at(2), at(6), at(7), 'nope'].map((x) => L.urgency(x, now)), ['past', 'today', 'tomorrow', 'week', 'week', 'later', 'later']);
  assert.strictEqual(L.LABEL.week, 'This week');
});

const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8'), html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
t('look.js is loaded before app.js and cached for offline use', () => {
  assert.ok(html.indexOf('src="look.js"') > 0 && html.indexOf('src="look.js"') < html.indexOf('src="app.js"'));
  assert.ok(/'look\.js'/.test(sw));
});

t('E1 Today groups what is due under a word (Overdue, Today, Tomorrow…) and highlights the close dates', () => {
  const list = app.slice(app.indexOf('function needList('), app.indexOf('function needList(') + 900), card = app.slice(app.indexOf('function needCard('), app.indexOf('function needList('));
  assert.ok(/SMLook\.urgency\(it\.at\)/.test(list) && /class="urg urg-' \+ u \+ '"/.test(list) && /SMLook\.LABEL\[u\]/.test(list));
  assert.ok(/\^\(past\|today\|tomorrow\)\$\/\.test\(group\) \? '<mark>'/.test(card), 'a close date is highlighted');
});

t('E2 mail rows have a steady-colour initials avatar', () => {
  const row = app.slice(app.indexOf("return '<li><a class=\"mrow'"), app.indexOf("return '<li><a class=\"mrow'") + 900);
  assert.ok(/class="av" aria-hidden="true" style="--av:' \+ SMLook\.avatarColor\(m\.from \|\| m\.fromName\)/.test(row));
});

t('E3 loading rows look like mail rows; empty lists have a drawing and one action', () => {
  const sk = app.slice(app.indexOf('function skeleton('), app.indexOf('function skeleton(') + 900);
  assert.ok(/sk-mrow/.test(sk) && /sk sk-av/.test(sk), 'skeleton rows with an avatar circle');
  const es = app.slice(app.indexOf('function emptyState('), app.indexOf('function emptyState(') + 700);
  assert.ok(/<svg class="empty-art"/.test(es) && /aria-hidden="true"/.test(es), 'a small drawing, hidden from screen readers');
  assert.ok(/data-empty-clear>Clear search/.test(app) && /data-list-filter="">Show all/.test(app) && /Check mail now<\/button>' : '<a class="btn" href="#\/today">Back to Today/.test(app), 'one useful action for each kind of empty list');
  assert.ok(/hit\('\[data-empty-clear\]'\)/.test(app), 'Clear search works');
});

t('E4 the dots have a legend; calendar names get two lines on wide screens and the full name on hover', () => {
  const lg = app.slice(app.indexOf('function typeLegend('), app.indexOf('function stripHtml('));
  for (const k of ['deadline', 'event', 'reminder', 'task']) assert.ok(lg.includes("'" + k + "'"), k);
  assert.ok(/<strong>Next 14 days<\/strong>' \+ typeLegend\(\)/.test(app), 'the legend is in the 14-day strip (Today and Calendar)');
  assert.ok(/class="cal-ev' \+ \(o\.done \? ' done' : ''\) \+ '" title="' \+ esc\(o\.title\)/.test(app), 'full name on hover');
  const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  assert.ok(/@media \(min-width: 1100px\) \{ \.cal-ev b \{ white-space: normal; display: -webkit-box; -webkit-line-clamp: 2;/.test(css), 'two lines on wide screens');
});

t('E5 E6 reader avatar matches the lists; calmer assistant states', () => {
  assert.ok(/class="mono has-av" aria-hidden="true" style="--av:' \+ SMLook\.avatarColor\(who\.email \|\| who\.name\)/.test(app), 'reader avatar colour');
  const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  assert.ok(/max-width: 72ch/.test(css) && /\.att-card:hover/.test(css), 'reader spacing and attachment cards');
  assert.ok(/@keyframes ai-pulse/.test(css) && /\.ai-src:focus-visible/.test(css) && /\.ai-draft \{ background: var\(--surface\)/.test(css), 'assistant: pulse, tidy sources, clean draft');
});

t('E7: a planet grows with its mail (area follows the count), and an empty section stays big enough to tap', () => {
  assert.ok(typeof L.planetRadius === 'function', 'planetRadius exists');
  assert.strictEqual(L.planetRadius(0, 10), L.PLANET_MIN);
  assert.strictEqual(L.planetRadius(10, 10), L.PLANET_MAX);
  assert.strictEqual(L.planetRadius(3, 0), L.PLANET_MAX, 'one non-empty section is the biggest');
  assert.strictEqual(L.planetRadius(0, 0), L.PLANET_MIN, 'no mail at all');
  assert.strictEqual(L.planetRadius(NaN, 5), L.PLANET_MIN, 'bad input');
  const grow = (n) => L.planetRadius(n, 16) - L.PLANET_MIN;
  assert.ok(Math.abs(grow(4) - 2 * grow(1)) < 1e-9 && Math.abs(grow(16) - 4 * grow(1)) < 1e-9, 'radius by square root, so the area follows the count');
  let last = -1;
  for (let n = 0; n <= 16; n++) { const r = L.planetRadius(n, 16); assert.ok(r > last, 'more mail, bigger planet at ' + n); last = r; }
  assert.ok(L.PLANET_MAX / L.PLANET_MIN >= 2.5, 'the difference is easy to see');
});

t('E7: a label keeps all of itself on screen, 8 px from the edges, and stays put when it already fits', () => {
  assert.ok(typeof L.labelX === 'function', 'labelX exists');
  assert.strictEqual(L.labelX(200, 100, 390, 8), 200);
  assert.strictEqual(L.labelX(-20, 100, 390, 8), 58, 'off the left edge');
  assert.strictEqual(L.labelX(380, 100, 390, 8), 332, 'off the right edge');
  assert.strictEqual(L.labelX(30, 500, 390, 8), 195, 'wider than the screen: centred');
});

t('E8: Settings is five short groups (Account, Mail, Appearance, AI & privacy, About) with jump buttons', () => {
  const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8').replace(/\r\n/g, '\n');
  assert.ok(/var SET_GROUPS = \[\['g-account', 'Account'\], \['g-mail', 'Mail'\], \['g-look', 'Appearance'\], \['g-ai', 'AI & privacy'\], \['g-about', 'About'\]\];/.test(app), 'the five groups, in order');
  const view = app.slice(app.indexOf('  function viewSettings() {'), app.indexOf('  function syncPush()'));
  assert.ok(/setJump\(\) \+\n\s+setGroup\(0, \(serverState\.moveNeeded \? moveCard\(\) : ''\) \+ setProfile\(\) \+ deviceCard\) \+\n\s+setGroup\(1, sortCard \+ notifyCard \+ gcalCard\(\)\) \+\n\s+setGroup\(2, setLook\(\)\) \+\n\s+setGroup\(3, setAi\(\) \+ setPrivacy\(\)\) \+\n\s+setGroup\(4, installCard \+ setAbout\(\)/.test(view), 'each card in its group');
  const set = app.slice(app.indexOf('  var SET_GROUPS'), app.indexOf('  // ---------- Settings, digest and help')) + view;
  ['data-ai-pref="search"', 'data-ai-pref="writing"', 'data-ai-pref="summary"', 'data-profile-form', 'data-theme-pick="auto"', 'data-customize', 'data-setting="check"',
    'id="push-on"', 'id="push-test"', 'id="push-off"', 'data-setting="disconnect"', 'data-setting="copylink"', 'data-setting="rotate"', 'data-setting="install"', 'data-setting="signin"', "'resume' : 'pause'"]
    .forEach((s) => assert.ok(set.includes(s), 'still in Settings: ' + s));
  const priv = set.slice(set.indexOf('function setPrivacy()'), set.indexOf("'</ul></details></section>';"));
  assert.strictEqual((priv.match(/<li>/g) || []).length, 14, '3 main points + all 11 full privacy details (11th: Google Calendar sync)');
  assert.ok(/<details class="set-more"><summary>Full privacy details<\/summary>/.test(priv), 'the long list is folded, not removed');
  assert.ok(/<h2 class="set-group-h" id="' \+ g\[0\] \+ '" tabindex="-1">/.test(set) && !/<h2 id="h-/.test(set) && (set.match(/<h3 class="set-title" id="h-/g) || []).length === 9, 'h1 Settings, h2 groups, h3 cards');
  const jump = app.slice(app.indexOf("if ((x = hit('[data-set-jump]')))"), app.indexOf("if ((x = hit('[data-set-jump]')))") + 420);
  assert.ok(/<button class="chip-f" type="button" data-set-jump="/.test(set), 'jump buttons are buttons (hash routing: no in-page # links)');
  assert.ok(/prefers-reduced-motion: reduce\)'\)\.matches \? 'auto' : 'smooth'/.test(jump) && /grp\.focus\(\{ preventScroll: true \}\)/.test(jump), 'jumps without smooth scroll when motion is reduced, and moves the keyboard focus');
});

t('E9: quiet and secondary text meet WCAG AA (4.5:1) in all three themes, and placeholders are readable', () => {
  const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8'), old = fs.readFileSync(__dirname + '/../app/styles.css', 'utf8');
  const blocks = [...css.matchAll(/\{([^{}]*--text-3:[^{}]*)\}/g)].map((m) => m[1]);
  assert.ok(blocks.length >= 3, 'three theme blocks, found ' + blocks.length);
  blocks.forEach((b) => {
    const v = (n) => (b.match(new RegExp('--' + n + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
    ['text', 'text-2', 'text-3'].forEach((n) => ['bg', 'surface'].forEach((g) => {
      if (!v(n) || !v(g)) return;
      const r = contrast(v(n), v(g));
      assert.ok(r >= 4.5, '--' + n + ' ' + v(n) + ' on --' + g + ' ' + v(g) + ' is ' + r.toFixed(2));
    }));
  });
  assert.ok(/input::placeholder, textarea::placeholder \{ color: var\(--text-2\); opacity: 1; \}/.test(css), 'placeholders use --text-2, not the faint browser default');
  assert.ok(!/\.sp-chip\[aria-pressed="false"\] \{[^}]*opacity/.test(css), 'an off galaxy chip is not faded as a whole (its count must stay readable)');
  const okVar = (old.match(/\.status-line\.ok \{ color: var\(--([a-z-]+)\)/) || [])[1], warn = (old.match(/\.status-line\.warn \{ color: (#[0-9a-f]{6})/) || [])[1];
  blocks.forEach((b) => { const v = (n) => (b.match(new RegExp('--' + n + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1]; assert.ok(contrast(v(okVar), v('bg')) >= 4.5, 'the green status line on the page: ' + v(okVar)); });
  assert.ok(contrast(warn, '#FFFFFF') >= 4.5, 'status line colour: ' + warn);
  assert.ok(!/\.member\.off \.avatar \{[^}]*opacity/.test(old), 'a paused member keeps a readable avatar');
});

t('Test link: #tester/mail/<id> opens that mail; plain #tester opens home', () => {
  const src = fs.readFileSync(__dirname + '/../app/tester.js', 'utf8');
  const line = src.split(/\r?\n/).find((l) => /history\.replaceState/.test(l)) || '';
  const hash = (h) => { const m = line.match(/'#\/' \+ location\.hash\.replace\((\/.*\/), ''\)/); assert.ok(m, 'keeps the route after #tester'); return '#/' + h.replace(eval(m[1]), ''); };
  assert.strictEqual(hash('#tester/mail/t-fwd'), '#/mail/t-fwd');
  assert.strictEqual(hash('#tester'), '#/');
});

t('freeSpot: the first place that covers no planet and no other label, or -1', () => {
  const planet = [{ x: 100, y: 100, r: 20 }], places = [{ l: 90, t: 110 }, { l: 90, t: 130 }];
  assert.strictEqual(L.freeSpot(places, 40, 20, planet, [], 4), 1, 'the first one touches the planet');
  assert.strictEqual(L.freeSpot(places, 40, 20, planet, [{ l: 100, t: 140, r: 160, b: 160 }], 4), -1, 'the second one touches a label');
  assert.strictEqual(L.freeSpot(places, 40, 20, [], [], 4), 0);
});
t('Review 9: clearOf moves a label just above or below a box it would cover, and leaves others alone', () => {
  assert.strictEqual(typeof L.clearOf, 'function');
  const you = { l: 100, t: 100, r: 150, b: 140 };
  assert.strictEqual(L.clearOf(300, 100, 80, 40, you, 4), 0, 'far away: no move');
  assert.strictEqual(L.clearOf(90, 130, 80, 40, you, 4), 14, 'mostly below: moves down to 144');
  assert.strictEqual(L.clearOf(90, 75, 80, 40, you, 4), -19, 'mostly above: moves up to end at 96');
  const dy = L.clearOf(110, 105, 30, 20, you, 4), top = 105 + dy;
  assert.ok(top + 20 <= 96 || top >= 144, 'after the move it no longer touches: ' + top);
});

t('Review 3: sidebar names are never cut with "…", and the test-mode tag in the sidebar does not shrink', () => {
  const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  assert.ok(/\.side-nav \.nav-item > span:not\(\.count\) \{ white-space: normal; overflow: visible; text-overflow: clip;/.test(css), 'names wrap instead of ending in …');
  assert.ok(/\.tester-tag\.side\{flex:none;/.test(css), 'the tag keeps its height when the sidebar is taller than the screen');
});

t('Review 5: on a phone page with its own + button, the AI button sits beside it, not on it', () => {
  const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  const m = css.match(/@media \(max-width: 760px\) \{ body:has\(\.fab\) \.ai-fab \{ right: (\d+)px !important; bottom: calc\((\d+)px/);
  assert.ok(m, 'rule present');
  assert.ok(Number(m[1]) >= 20 + 54 + 8, 'clear of the 54 px + button at right 20 px (right: ' + m[1] + 'px)');
});

t('Review 6: Today puts the to-do list before the 14 days; the banner is slim; on a phone the 14 days are one row with the next 3 items', () => {
  const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8').replace(/\r\n/g, '\n'), css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  const today = app.slice(app.indexOf('  function viewToday()'), app.indexOf('  function askPlaceholder()'));
  const ret = today.slice(today.lastIndexOf("return '<div class=\"page page-in\">'"));
  assert.ok(ret.indexOf('h-need') > 0 && ret.indexOf('stripHtml()') > ret.indexOf('h-need'), 'the to-do list, then the 14 days');
  assert.ok(/var cap = stripDay === null && shown\.length > 3;/.test(app) && /class="strip-all" href="#\/calendar" data-cal-all>See all /.test(app), 'next 3, then See all');
  assert.ok(/\.announce \{ align-items: center; gap: 10px; padding: 8px 10px 8px 12px;/.test(css), 'slim banner');
  const ph = css.slice(css.indexOf('/* Review 6: on Today'));
  assert.ok(/\.card\.strip \.days \{ display: flex; gap: 0; overflow-x: auto;/.test(ph) && /\.strip-list \.xtra \{ display: none !important; \}/.test(ph), 'one swipeable row on a phone');
  assert.ok(!/^\s+\.strip \{/m.test(ph), 'phone rules never hit the test-mode .tester-tag.strip');
});

t('Review 7: one unread signal (dot and bold, no ring or tint), tighter rows, and a Comfortable/Compact choice kept on the device', () => {
  const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8'), css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  const r7 = css.slice(css.indexOf('/* Review 7'));
  assert.ok(r7.length > 20, 'review 7 styles present');
  assert.ok(/\.mrow\.unread \{ background: var\(--surface\); \}/.test(r7) && /\.mrow\.unread \.av \{ box-shadow: none; \}/.test(r7), 'no tint, no ring');
  assert.ok(/\.mrow\.unread \.mrow-from::before/.test(css) && /\.mrow\.unread \.mrow-subj \{ font-weight: 700; \}/.test(css), 'the dot and bold stay');
  assert.ok(/:root\[data-density="compact"\] \.mrow-snip \{ display: none; \}/.test(r7), 'compact hides the snippet');
  assert.ok(/data-density-pick="' \+ d\[0\] \+ '"/.test(app) && !/hit\('\[data-density\]'\)/.test(app) && /localStorage\.setItem\('sm-density', density\)/.test(app) && /dataset\.density = density/.test(app), 'choice in Settings, saved, applied');
  assert.ok(require('../app/device.js').keep.indexOf('sm-density') >= 0, 'kept on sign-out like the theme');
});

t('Review 8: on a phone the reader shows a short date beside the sender and less space above the message', () => {
  const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8'), css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
  assert.ok(/<span class="t-full">/.test(app) && /<span class="t-short">' \+ esc\(shortWhen\(date\)\)/.test(app), 'full and short date');
  const r8 = css.slice(css.indexOf('/* Review 8'));
  assert.ok(/\.sender \{ flex-wrap: nowrap;/.test(r8) && /\.sender-side \.t-full \{ display: none; \}/.test(r8) && /\.rd-top \{ margin-bottom: 12px; \}/.test(r8), 'beside the sender, tighter top');
});

t('review 11: on a phone the subject gets the whole row, and the tag goes below it', () => {
  const css = fs.readFileSync(require('path').join(__dirname, '..', 'app', 'redesign.css'), 'utf8').replace(/\r\n/g, '\n');
  const at = css.indexOf('/* Review 11');
  assert.ok(at > 0, 'Review 11 block');
  const r = css.slice(at);
  assert.ok(/@media \(max-width: 760px\)/.test(r), 'phone only');
  assert.ok(/\.mrow-side \{ display: contents; \}/.test(r), 'the side column no longer takes a strip down the row');
  assert.ok(/\.mrow-subj \{ grid-row: 2; grid-column: 2 \/ -1; \}/.test(r) && /\.mrow-snip \{ grid-row: 3; grid-column: 2 \/ -1; \}/.test(r), 'subject and preview run to the edge');
  assert.ok(/\.mrow-side \.cat-pill \{ grid-row: 4; grid-column: 2 \/ -1; justify-self: start;/.test(r), 'tag on the line below, on the left');
  assert.ok(/\.mrow-side time \{ grid-row: 1; grid-column: 4;/.test(r) && /\.mrow-flags \{ grid-row: 1; grid-column: 3;/.test(r), 'time and flags on the sender line');
  assert.ok(/:root\[data-density="compact"\] \.mrow \{ grid-template-columns: 26px minmax\(0, 1fr\) auto auto; \}/.test(r), 'compact rows too');
});

t('an open window picks up a new version by itself, but not while you are typing', () => {
  const app = fs.readFileSync(require('path').join(__dirname, '..', 'app', 'app.js'), 'utf8');
  const sw = fs.readFileSync(require('path').join(__dirname, '..', 'app', 'sw.js'), 'utf8');
  assert.ok(/self\.skipWaiting\(\)/.test(sw) && /self\.clients\.claim\(\)/.test(sw), 'a new version takes over at once');
  const at = app.indexOf("addEventListener('controllerchange'"); assert.ok(at > 0, 'listens for a new version');
  const blk = app.slice(at, at + 900);
  assert.ok(/if \(!hadSW\) \{ hadSW = true; return; \}/.test(blk), 'no reload on the first install');
  assert.ok(/if \(typing\) \{ toast\(/.test(blk) && blk.indexOf('if (typing)') < blk.indexOf('location.reload()'), 'never reloads while you are typing');
  assert.ok(/visibilitychange[\s\S]{0,200}r\.update\(\)/.test(app), 'checks for a new version when the app comes back into view');
});

console.log(passed + '/' + total + ' look checks passed');
process.exit(passed === total ? 0 : 1);
