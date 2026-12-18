// Builds the one-file version of the backend that new users paste into script.new.
// Run: node tools/build-setup.js   (do this after every backend change, before pushing)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'backend');
const out = path.join(__dirname, '..', 'app', 'setup');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
const code = '// Smart Mail - paste this whole file into your Apps Script project (Code.gs).\n' +
  '// Then run "setup", deploy as a Web app, and run "connectLink". Full steps: ' +
  'https://smart-mail-app-n3nd.onrender.com/ (Create my Smart Mail)\n\n' +
  files.map((f) => '// ===== ' + f + ' =====\n' + fs.readFileSync(path.join(dir, f), 'utf8').trim() + '\n').join('\n');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'code.txt'), code);
fs.copyFileSync(path.join(dir, 'appsscript.json'), path.join(out, 'appsscript.txt'));
console.log('setup files built from', files.join(', '));
