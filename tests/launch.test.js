// Launch pages: the install guide (and, below, the link preview and the poster).
// Static pages with no scripts, kept for offline use. Run with:  node tests/launch.test.js
const assert = require('assert');
const fs = require('fs');
const read = (f) => fs.readFileSync(__dirname + '/../' + f, 'utf8');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }

const install = read('app/install.html');
t('install: a page with no scripts (the security policy allows none inline)', () => { assert.ok(!/<script/i.test(install)); });
t('install: steps for Android, iPhone and laptops', () => {
  ['Android', 'iPhone', 'laptop'].forEach((w) => assert.ok(new RegExp('<h2[^>]*>[^<]*' + w, 'i').test(install), w));
});
t('install: says which browser to use on each', () => { assert.ok(/Chrome/.test(install) && /Safari/.test(install)); });
t('install: tells iPhone users notifications need the app on the Home Screen', () => { assert.ok(/Home Screen[\s\S]{0,200}notification|notification[\s\S]{0,200}Home Screen/i.test(install)); });
t('install: says who can sign in, truthfully', () => { assert.ok(/srmap\.edu\.in/.test(install) && !/any (other )?Google account/i.test(install)); });
t('install: links back to the app and to the privacy policy', () => { assert.ok(/href="\.\/"/.test(install) && /href="privacy\.html"/.test(install)); });
t('install: kept for offline use', () => { assert.ok(/'install\.html'/.test(read('app/sw.js'))); });
t('install: the sign-in screen and Settings link to it', () => {
  assert.ok(/href="install\.html"/.test(read('src/app/signin.js')), 'sign-in');
  assert.ok(/install\.html/.test(read('src/app/settings.js')), 'settings');
});

console.log(fail ? fail + ' launch tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' launch tests passed');
process.exit(fail ? 1 : 0);
