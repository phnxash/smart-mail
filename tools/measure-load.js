// How long the first visit takes on a slow phone: empty cache, slow 4G (1.6 Mbps, 150 ms delay), processor 4x slower.
// Run: node tools/measure-load.js [address] [runs]      With no address it serves app/ itself, compressed, as Render does.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { chromium } = require('@playwright/test');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

function serve() {
  const s = http.createServer((q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]), f = path.normalize(path.join(APP, p === '/' ? 'index.html' : p));
    if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const e = path.extname(f), small = /woff2|png/.test(e), b = fs.readFileSync(f);
    r.writeHead(200, Object.assign({ 'Content-Type': TYPES[e] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, small ? {} : { 'Content-Encoding': 'gzip' }));
    r.end(small ? b : zlib.gzipSync(b));
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s)));
}
async function once(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 800 }, serviceWorkers: 'block' }), page = await ctx.newPage(), c = await ctx.newCDPSession(page);
  let bytes = 0, files = 0;
  await c.send('Network.enable');
  c.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; files++; });
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForSelector('#auth button', { timeout: 60000 }); // the welcome screen is there and can be pressed
  const t = await page.evaluate(() => ({ ready: performance.now(), paint: (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime }));
  await ctx.close();
  return { paint: t.paint, ready: t.ready, kb: bytes / 1024, files };
}
(async () => {
  const given = process.argv[2] && process.argv[2] !== 'local' ? process.argv[2] : '', runs = Number(process.argv[3]) || 3;
  const s = given ? null : await serve(), url = given || 'http://127.0.0.1:' + s.address().port + '/';
  const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' }), all = [];
  for (let i = 0; i < runs; i++) all.push(await once(browser, url));
  const mid = (k) => all.map((x) => x[k]).sort((a, b) => a - b)[Math.floor(runs / 2)];
  console.log((given || 'local app/') + ': something on screen after ' + (mid('paint') / 1000).toFixed(1) + ' s, ready to use after ' + (mid('ready') / 1000).toFixed(1) + ' s (' + Math.round(mid('kb')) + ' KB, ' + mid('files') + ' files, middle of ' + runs + ' runs)');
  await browser.close(); if (s) s.close();
})();
