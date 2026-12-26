// Checks that the app shows no unfinished parts and that the sign-in screen and About agree. Run with:  node tests/finish.test.js
const assert = require('assert');
const fs = require('fs');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const css = fs.readFileSync(__dirname + '/../app/redesign.css', 'utf8');
const between = (from, to) => { const i = app.indexOf(from); assert.ok(i >= 0, 'found ' + from); return app.slice(i, app.indexOf(to, i)); };

// The Google sign-in is Internal: only SRM accounts can sign in. (It used to say any Google account works, which
// sent personal Gmail users to Google's "Access blocked" page.)
t('the sign-in screen and About both say, truthfully, that SRM accounts work', () => {
  const signIn = between('<h2>Welcome', 'auth-foot');
  const about = between('id="h-about"', '</section>');
  assert.ok(!/any (other )?Google account/.test(about + signIn), 'no "any Google account"');
  assert.ok(/srmap\.edu\.in/.test(about), 'About names SRM accounts');
  assert.ok(/SRM account/.test(signIn) && /Personal Gmail accounts can/.test(signIn), 'sign-in says SRM, and that personal Gmail cannot');
});

t('About has no empty photo boxes and no "Contact details coming soon"', () => {
  const about = between('id="h-about"', '</section>');
  assert.ok(!/coming soon/i.test(about), 'no "coming soon" in About');
  assert.ok(!/class="photo"/.test(about), 'no empty photo placeholders');
  assert.ok(!/Contact us/.test(about), 'no Contact us heading with nothing under it');
  assert.ok(/class="initials" aria-hidden="true">AV</.test(about) && /class="initials" aria-hidden="true">PA</.test(about), 'each maker has initials instead');
  assert.ok(!/\.maker \.photo/.test(css) && /\.maker \.initials/.test(css), 'the dashed placeholder style is gone');
});

t('no disabled "Edit a copy" button on attachments', () => {
  assert.ok(!/Edit a copy/.test(app));
});

t('no "Phase 2" anywhere in the app', () => {
  for (const f of fs.readdirSync(__dirname + '/../app').filter((f) => /\.(js|html)$/.test(f))) {
    assert.ok(!/Phase 2/i.test(fs.readFileSync(__dirname + '/../app/' + f, 'utf8')), f);
  }
});

t('notification switches show only where they work (private link), not as disabled rows', () => {
  const block = between("var notifyCard = '<section", 'var sortCard');
  assert.ok(/\(api && !api\.google \? '<div class="switches">'/.test(block), 'the switches are drawn only for a private link');
  const toggle = between('function toggle(', 'function viewSettings');
  assert.ok(!/disabled/.test(toggle), 'a switch is never drawn disabled');
});

t('Today does not say "The other 0 can wait." or "Skipped (0)"', () => {
  const today = between('function viewToday()', 'function askPlaceholder');
  assert.ok(/wait \? '<p class="pg-sub">The other ' \+ wait \+ ' can wait\.<\/p>' :/.test(today), 'the wait note needs something waiting');
  assert.ok(!/[^?] '<button class="btn ink" type="button" data-show-skipped>/.test(today), 'no unguarded Show skipped button');
  assert.ok(/skipped \? ' · <button type="button" data-show-skipped>Skipped \(' \+ skipped \+ '\)<\/button>' : ''/.test(today), 'Skipped (n) shows only when something was skipped');
  assert.ok(/\(skipped \? '<button class="btn ink" type="button" data-show-skipped>/.test(today), 'the all-clear page shows the skipped button only when there are some');
});

console.log(passed + '/' + total + ' unfinished-parts checks passed');
process.exit(passed === total ? 0 : 1);
