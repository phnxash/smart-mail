// Review item 1: Sign out always finishes and always clears the device, even when a step fails or hangs. Run with:  node tests/signout.test.js
const assert = require('assert');
const fs = require('fs');
const S = require('../app/signout.js');
let passed = 0, total = 0;
async function t(name, fn) { total++; try { await fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const never = () => new Promise(() => {});
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8').replace(/\r\n/g, '\n');

(async () => {
  await t('withTimeout gives the value, or the fallback after the time limit, and never throws', async () => {
    assert.strictEqual(await S.withTimeout(Promise.resolve(5), 50, 0), 5);
    assert.strictEqual(await S.withTimeout(never(), 30, 'late'), 'late');
    assert.strictEqual(await S.withTimeout(() => { throw new Error('x'); }, 30, 'f'), 'f');
    assert.strictEqual(await S.withTimeout(Promise.reject(new Error('x')), 30, null), null);
  });
  await t('a step that hangs (no service worker: ready never resolves) or fails cannot stop the device being cleared', async () => {
    let cleared = false; const t0 = Date.now();
    await S.run([[never, 60], [() => { throw new Error('Google is down'); }, 60], [() => Promise.reject(new Error('IndexedDB')), 60], [() => { cleared = true; }, 60]]);
    assert.ok(cleared, 'the last step ran');
    assert.ok(Date.now() - t0 < 1000, 'finished quickly: ' + (Date.now() - t0) + ' ms');
  });
  await t('the steps run in order', async () => {
    const seen = [];
    await S.run([[() => new Promise((r) => setTimeout(() => { seen.push(1); r(); }, 20)), 200], [() => { seen.push(2); }, 200]]);
    assert.deepStrictEqual(seen, [1, 2]);
  });
  await t('the app never waits on navigator.serviceWorker.ready, and Sign out uses the time-limited steps', async () => {
    assert.ok(!/serviceWorker\.ready\s*\./.test(app), 'no .ready.then left');
    const so = app.slice(app.indexOf("if (what === 'disconnect')"), app.indexOf("if (what === 'disconnect')") + 700);
    assert.ok(/SMSignOut\.run\(\[[\s\S]*disablePush[\s\S]*GM\.signOut\(\)[\s\S]*forgetDevice/.test(so), 'push, Google, then the device, each limited');
    assert.ok(/getRegistration\(\)/.test(app.slice(app.indexOf('function swReg('), app.indexOf('function swReg(') + 400)), 'uses getRegistration()');
  });
  await t('signout.js is loaded before app.js and kept for offline use', async () => {
    const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
    assert.ok(html.indexOf('src="signout.js"') > 0 && html.indexOf('src="signout.js"') < html.indexOf('src="app.js"'));
    assert.ok(/'signout\.js'/.test(sw));
  });
  console.log(passed + '/' + total + ' sign-out checks passed');
  process.exit(passed === total ? 0 : 1);
})();
