// A small local web server for the app folder, used by the browser tests (npm run test:browser).
// It sends the same security headers as the live site (read from render.yaml), so a test fails
// if something would be blocked by the Content-Security-Policy in production.
//   node tools/serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'app');
const PORT = +process.argv[2] || +process.env.PORT || 8765;

// Read "name: X / value: Y" pairs for path /* from render.yaml. Simple on purpose: the file is ours.
function headersFromRender() {
  const text = fs.readFileSync(path.join(__dirname, '..', 'render.yaml'), 'utf8');
  const out = {}, re = /- path: (\S+)\s+name: (.+)\s+value: (.+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== '/*' || /Strict-Transport-Security/.test(m[2])) continue; // HSTS means nothing on localhost
    out[m[2].trim()] = m[3].trim().replace(/^"|"$/g, '');
  }
  return out;
}
const HEADERS = headersFromRender();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, HEADERS); return res.end('Not found'); }
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, HEADERS));
    res.end(data);
  });
});
server.listen(PORT, '127.0.0.1', () => console.log('Smart Mail on http://localhost:' + PORT));
