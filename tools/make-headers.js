// Makes app/_headers (the security headers for the Cloudflare server) from render.yaml, so both servers send
// the same Content-Security-Policy and the rest. render.yaml stays the one place to change a header.
// Run: node tools/make-headers.js        Check (CI): node tools/make-headers.js --check
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'app', '_headers');

// render.yaml lists headers as "- path: /x" then "name: N" then "value: V" (value may be in double quotes).
function readRender(text) {
  const list = [];
  const re = /- path:\s*(\S+)\s*\n\s*name:\s*(\S+)\s*\n\s*value:\s*(.+)/g;
  let m;
  while ((m = re.exec(text))) {
    let value = m[3].trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    list.push({ path: m[1], name: m[2], value: value });
  }
  return list;
}

function make(list) {
  const byPath = new Map();
  list.forEach((h) => {
    if (!byPath.has(h.path)) byPath.set(h.path, []);
    byPath.get(h.path).push('  ' + h.name + ': ' + h.value);
  });
  let out = '# BUILT FILE: made from render.yaml by tools/make-headers.js. Change render.yaml, then run it.\n';
  byPath.forEach((lines, p) => { out += p + '\n' + lines.join('\n') + '\n'; });
  return out;
}

function build() { return make(readRender(fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8'))); }

if (require.main === module) {
  const want = build();
  if (process.argv.includes('--check')) {
    const have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
    if (have !== want) { console.error('app/_headers is out of date: run node tools/make-headers.js'); process.exit(1); }
    console.log('app/_headers matches render.yaml');
  } else {
    fs.writeFileSync(OUT, want);
    console.log('Wrote app/_headers');
  }
}

module.exports = { readRender, make, build };
