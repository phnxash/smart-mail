// Packs the backend into signup/Bundle.js. "Create account" copies this into each new
// person's own Google account. Run after every backend change: node tools/build-setup.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'backend');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
const code = '// Smart Mail (made for you by the Smart Mail sign-up). Do not share this project.\n\n' +
  files.map((f) => '// ===== ' + f + ' =====\n' + fs.readFileSync(path.join(dir, f), 'utf8').trim() + '\n').join('\n');
const manifest = fs.readFileSync(path.join(dir, 'appsscript.json'), 'utf8');
fs.writeFileSync(path.join(root, 'signup', 'Bundle.js'),
  '// Built by tools/build-setup.js from backend/. Do not edit by hand.\n' +
  'var BUNDLE_CODE = ' + JSON.stringify(code) + ';\n' +
  'var BUNDLE_MANIFEST = ' + JSON.stringify(manifest) + ';\n');
console.log('signup/Bundle.js built from', files.join(', '));
