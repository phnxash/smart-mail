// Makes the launch pictures: app/images/qr.svg (the QR code on the poster) and app/images/og.png (the picture
// WhatsApp and others show for a shared link, from tools/og-card.html). Run after the address changes:
//   node tools/make-launch-images.js
// tests/launch.test.js makes the QR code again and checks it matches, so it can't point somewhere old.
const PUBLIC = 'https://smart-mail-app-n3nd.onrender.com/';
const QR_OPTIONS = { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#171A17', light: '#FFFFFF' } };
module.exports = { PUBLIC, QR_OPTIONS };

if (require.main === module) {
  const fs = require('fs'), path = require('path');
  const out = path.join(__dirname, '..', 'app', 'images');
  fs.mkdirSync(out, { recursive: true });
  (async () => {
    fs.writeFileSync(path.join(out, 'qr.svg'), await require('qrcode').toString(PUBLIC, QR_OPTIONS));
    const { chromium } = require('playwright');
    const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.goto('file://' + path.join(__dirname, 'og-card.html').replace(/\\/g, '/'));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, 'og.png') });
    await browser.close();
    console.log('Made app/images/qr.svg and app/images/og.png for ' + PUBLIC);
  })();
}
