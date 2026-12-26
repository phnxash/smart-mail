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

// ---------- Link preview: what WhatsApp shows when someone shares the link ----------
const PUBLIC = 'https://smart-mail-app-n3nd.onrender.com/';
const index = read('app/index.html');
const meta = (p) => ((new RegExp('<meta (?:property|name)="' + p + '" content="([^"]*)"')).exec(index) || [])[1];
t('preview: a title, a description and the address', () => {
  assert.ok(/Smart Mail/.test(meta('og:title') || ''), 'og:title');
  assert.ok((meta('og:description') || '').length > 40, 'og:description');
  assert.strictEqual(meta('og:url'), PUBLIC);
});
t('preview: a large picture, by its full address', () => {
  assert.strictEqual(meta('og:image'), PUBLIC + 'images/og.png');
  assert.strictEqual(meta('twitter:card'), 'summary_large_image');
  assert.ok(/srmap|SRM/.test(meta('og:description')), 'says it is for SRM students');
});
t('preview: the picture is a 1200 x 630 PNG', () => {
  const b = fs.readFileSync(__dirname + '/../app/images/og.png');
  assert.strictEqual(b.toString('ascii', 1, 4), 'PNG');
  assert.deepStrictEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [1200, 630]);
});

// ---------- Poster: printable, with a QR code to the app ----------
const poster = read('app/poster.html');
t('poster: no scripts', () => { assert.ok(!/<script/i.test(poster)); });
t('poster: shows the QR code with the address written out too', () => {
  assert.ok(/<img[^>]+src="images\/qr\.svg"[^>]+alt="[^"]*smart-mail-app-n3nd\.onrender\.com/.test(poster), 'QR image with the address in alt');
  assert.ok(/smart-mail-app-n3nd\.onrender\.com/.test(poster.replace(/<img[^>]*>/g, '')), 'address as text');
});
t('poster: says it is free and for SRM accounts', () => { assert.ok(/free/i.test(poster) && /srmap\.edu\.in/.test(poster)); });
t('poster: prints on one A4 page', () => { assert.ok(/@page\s*{[^}]*A4/.test(read('app/poster.css'))); });
const qrNow = fs.readFileSync(__dirname + '/../app/images/qr.svg', 'utf8');
require('qrcode').toString(PUBLIC, require('../tools/make-launch-images.js').QR_OPTIONS).then((svg) => {
  t('poster: the QR code in the repo is the one for ' + PUBLIC, () => { assert.strictEqual(qrNow.trim(), svg.trim()); });
  finish();
});
function finish() {
console.log(fail ? fail + ' launch tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' launch tests passed');
process.exit(fail ? 1 : 0);
}
