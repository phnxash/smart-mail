// Safe releases: no push straight to main, and the site goes live only after the tests pass (docs/releases.md).
const fs = require('fs'), path = require('path'), assert = require('assert'), { spawnSync } = require('child_process');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
let n = 0; const t = (name, fn) => { fn(); n++; };
const push = (ref) => spawnSync(process.execPath, [path.join(__dirname, '..', '.githooks', 'pre-push')], { input: ref ? 'refs/heads/x ' + 'a'.repeat(40) + ' ' + ref + ' ' + 'b'.repeat(40) + '\n' : '' }).status;
t('a push to main is stopped', () => assert.strictEqual(push('refs/heads/main'), 1));
t('a push to another branch goes through', () => { assert.strictEqual(push('refs/heads/fix/main'), 0); assert.strictEqual(push(''), 0); });
t('npm ci turns the hook on', () => assert.ok(/core\.hooksPath \.githooks/.test(JSON.parse(read('package.json')).scripts.prepare)));
t('Render waits for the tests', () => assert.ok(/^\s+autoDeployTrigger: checksPass\b/m.test(read('render.yaml'))));
t('the tests run on pull requests and on main', () => { const y = read('.github/workflows/test.yml'); assert.ok(/pull_request:/.test(y) && /branches: \[main[,\]]/.test(y)); });
console.log(n + '/5 release tests passed');
