// Runs every tests/*.test.js file, one after another, and fails if any fails. npm test runs this, and so does CI,
// so a new test file is never forgotten. Add a file name to run only that one: node tools/run-tests.js dates
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = path.join(__dirname, '..', 'tests');
const only = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => /\.test\.js$/.test(f) && (!only || f.indexOf(only) >= 0)).sort();
let failed = [];
const t0 = Date.now();
files.forEach((f) => {
  const r = spawnSync(process.execPath, [path.join(dir, f)], { encoding: 'utf8', timeout: 300000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const last = out.trim().split('\n').pop() || '';
  if (r.status === 0) console.log('ok    ' + f + '  ' + last.slice(0, 90));
  else { failed.push(f); console.log('FAIL  ' + f + '\n' + out.split('\n').filter((l) => /FAIL|Error|assert/i.test(l)).slice(0, 12).join('\n')); }
});
console.log('\n' + (files.length - failed.length) + '/' + files.length + ' test files passed in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
if (failed.length) { console.log('Failed: ' + failed.join(', ')); process.exit(1); }
