// Runs every tests/*.test.js file, four at a time (each is its own program), and fails if any fails. npm test runs this, and so does CI,
// so a new test file is never forgotten. Add a file name to run only that one: node tools/run-tests.js dates
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const dir = path.join(__dirname, '..', 'tests');
const only = process.argv[2];
const files = fs.readdirSync(dir).filter((f) => /\.test\.js$/.test(f) && (!only || f.indexOf(only) >= 0)).sort();
let failed = [];
const t0 = Date.now();
const waiting = files.slice();
const next = () => {
  const f = waiting.shift();
  return f ? run(f).then(next) : Promise.resolve();
};
const run = (f) => new Promise((done) => execFile(process.execPath, [path.join(dir, f)], { encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26 }, (err, stdout, stderr) => {
  const out = (stdout || '') + (stderr || '');
  const last = out.trim().split('\n').pop() || '';
  if (!err) console.log('ok    ' + f + '  ' + last.slice(0, 90));
  else { failed.push(f); console.log('FAIL  ' + f + '\n' + out.split('\n').filter((l) => /FAIL|Error|assert/i.test(l)).slice(0, 12).join('\n')); }
  done();
}));
Promise.all([next(), next(), next(), next()]).then(() => {
  console.log('\n' + (files.length - failed.length) + '/' + files.length + ' test files passed in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  if (failed.length) { console.log('Failed: ' + failed.join(', ')); process.exit(1); }
});
