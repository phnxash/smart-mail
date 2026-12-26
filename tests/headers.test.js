// The Cloudflare server sends the same security headers as Render: app/_headers is made from render.yaml.
const assert = require('assert'), fs = require('fs'), path = require('path');
const { readRender, make, build } = require('../tools/make-headers.js');
const ROOT = path.join(__dirname, '..');
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok', name); }

const render = readRender(fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8'));
const file = fs.readFileSync(path.join(ROOT, 'app', '_headers'), 'utf8').replace(/\r\n/g, '\n');

t('render.yaml headers are all read', () => {
  const names = render.map((h) => h.name);
  ['Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy',
    'Permissions-Policy', 'Strict-Transport-Security', 'Cache-Control'].forEach((x) => assert.ok(names.includes(x), x));
  assert.ok(render.every((h) => !h.value.startsWith('"')), 'quotes are taken off');
});

t('app/_headers is what render.yaml makes', () => assert.strictEqual(file, build()));

t('app/_headers carries the whole Render policy', () => {
  const csp = render.find((h) => h.name === 'Content-Security-Policy').value;
  assert.ok(file.includes('  Content-Security-Policy: ' + csp + '\n'));
  assert.match(csp, /frame-ancestors 'none'/);
});

t('make groups headers by path, in order', () => {
  const out = make([{ path: '/*', name: 'A', value: '1' }, { path: '/x', name: 'B', value: '2' }, { path: '/*', name: 'C', value: '3' }]);
  assert.ok(out.endsWith('/*\n  A: 1\n  C: 3\n/x\n  B: 2\n'));
});

t('the server serves files by their own names and serves / itself', () => {
  const cfg = fs.readFileSync(path.join(ROOT, 'worker', 'wrangler.jsonc'), 'utf8');
  assert.match(cfg, /"html_handling": "none"/);
  assert.match(cfg, /"run_worker_first": \["\/", "\/api\/\*"\]/);
  const index = fs.readFileSync(path.join(ROOT, 'worker', 'src', 'index.ts'), 'utf8');
  assert.match(index, /pathname === '\/'/);
  assert.match(index, /'\/index\.html'/);
});

console.log(n + ' headers tests passed');
