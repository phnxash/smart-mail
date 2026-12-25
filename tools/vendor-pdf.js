// Copies PDF.js (the npm package pdfjs-dist, a dev dependency) into app/vendor/pdfjs so the app hosts it itself:
// no CDN. Run after changing its version:  node tools/vendor-pdf.js   (npm run build does it too).
const fs = require('fs'), path = require('path');
const from = path.join(__dirname, '..', 'node_modules', 'pdfjs-dist'), to = path.join(__dirname, '..', 'app', 'vendor', 'pdfjs');
if (!fs.existsSync(from)) { console.log('pdfjs-dist is not installed: run npm install first.'); process.exit(1); }
fs.mkdirSync(to, { recursive: true });
// Saved as .js (still ES modules): every web server sends .js with a JavaScript type, not all know .mjs.
[['build/pdf.min.mjs', 'pdf.min.js'], ['build/pdf.worker.min.mjs', 'pdf.worker.min.js'], ['LICENSE', 'LICENSE']].forEach((f) => fs.copyFileSync(path.join(from, f[0]), path.join(to, f[1])));
fs.writeFileSync(path.join(to, 'VERSION'), require(path.join(from, 'package.json')).version + '\n');
console.log('PDF.js ' + require(path.join(from, 'package.json')).version + ' copied to app/vendor/pdfjs');
