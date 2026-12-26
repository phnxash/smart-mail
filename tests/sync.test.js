// B8: a check never misses mail. Runs the real app/google.js in a sandbox with a fake Gmail.
// Run with:  node tests/sync.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}
const read = (f) => fs.readFileSync(__dirname + '/../app/' + f, 'utf8');
const SRC = { rules: read('rules.js'), mime: read('mime.js'), google: read('google.js') };
function storage(o) {
  return { getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), setItem: (k, v) => { o[k] = String(v); },
    removeItem: (k) => { delete o[k]; }, key: (i) => Object.keys(o)[i] || null, get length() { return Object.keys(o).length; } };
}
const json = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) });
const b64u = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const labels = { 'Exams & Academics': 'L1', 'Opportunities': 'L2', 'Personal': 'L3', 'OTPs & Codes': 'L4', 'Junk': 'L5', 'Other': 'L6' };

// A Gmail with n emails spread over the last 29 days, newest first. Search honours "after:" like Gmail does,
// so an older email that failed once is not listed again. fail(id) can make a download fail.
function gmailWith(n, fail) {
  const now = Date.now(), all = [], at = {};
  for (let i = 0; i < n; i++) { const id = 'm' + String(i).padStart(3, '0'); all.push(id); at[id] = now - i * Math.floor(29 * 86400e3 / n); }
  let ids = all;
  const listed = [], got = [];
  return {
    listed, got,
    answer(path) {
      if (/^profile/.test(path)) return json(200, { emailAddress: 'ravi.teja@srmap.edu.in', historyId: '500' });
      if (/^history/.test(path)) return json(200, { historyId: '500', history: [] });
      if (/^messages\?/.test(path)) {
        if (/maxResults=500&q=is/.test(path) || /q=is:/.test(path)) return json(200, { messages: [] }); // stars and unread
        const after = Number((/after:(\d+)/.exec(path) || [])[1] || 0) * 1000;
        ids = all.filter((id) => at[id] > after);
        const size = Math.min(50, Number((/maxResults=(\d+)/.exec(path) || [])[1]) || 50);
        const start = Number((/pageToken=p(\d+)/.exec(path) || [])[1] || 0);
        listed.push(start);
        const page = ids.slice(start, start + size).map((id) => ({ id, threadId: 't' + id }));
        return json(200, Object.assign({ messages: page, resultSizeEstimate: n }, start + size < n ? { nextPageToken: 'p' + (start + size) } : {}));
      }
      const m = /^messages\/(m\d+)\?format=full/.exec(path);
      if (m) {
        got.push(m[1]);
        const f = fail && fail(m[1]);
        if (f === 'rate') return json(403, { error: { code: 403, message: 'User rate limit exceeded', errors: [{ reason: 'userRateLimitExceeded' }] } });
        if (f) return json(f, { error: { message: 'Backend Error' } });
        const i = all.indexOf(m[1]), body = 'Hello from mail ' + m[1];
        return json(200, { id: m[1], threadId: 't' + m[1], labelIds: ['INBOX'], snippet: body, internalDate: String(at[m[1]]),
          payload: { mimeType: 'text/plain', headers: [{ name: 'From', value: 'Friend <friend' + i + '@gmail.com>' }, { name: 'Subject', value: 'Mail ' + m[1] }], body: { data: b64u(body) } } });
      }
      return json(200, {});
    }
  };
}
function tab(gmail, data) {
  const local = {};
  let ahead = 0; // the test can move the clock on
  const Clock = class extends Date { constructor(...a) { if (a.length) super(...a); else super(Date.now() + ahead); } static now() { return Date.now() + ahead; } };
  local['sm-google'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in' });
  local['sm-gtoken'] = JSON.stringify({ token: 'fake', exp: Date.now() + 3600e3 });
  local['sm-g-member'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in', member: 'm', secret: 's', status: 'active', checked: Date.now() });
  local['sm-g-data'] = JSON.stringify(data || { email: 'ravi.teja@srmap.edu.in', mail: [], log: [], corrections: {}, labels, lastSync: 0, personalDone: true });
  const ctx = {
    localStorage: storage(local), sessionStorage: storage({}), console, Date: Clock, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout, TextDecoder, TextEncoder,
    crypto: require('crypto').webcrypto, history: { replaceState() {} }, addEventListener() {},
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    location: { hash: '#/', origin: 'https://smart-mail.example', pathname: '/', assign() {} },
    fetch: (url, o) => gmail.answer(decodeURIComponent(String(url).replace(/^https:\/\/gmail\.googleapis\.com\/(upload\/)?gmail\/v1\/users\/me\//, '')), (o && o.method) || 'GET')
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC.rules, ctx); vm.runInContext(SRC.mime, ctx); vm.runInContext(SRC.google, ctx);
  return { GM: ctx.GM, skip: (ms) => { ahead += ms; }, data: () => JSON.parse(local['sm-g-data']) };
}

(async () => {
  // The first check: 120 emails from the last 30 days, 50 to a page.
  // It reads at most 70 full emails a minute (Google's limit is 6,000 units a minute, 60 for each full email).
  const g1 = gmailWith(120), t1 = tab(g1);
  const seen = [];
  let waiting = 0;
  t1.GM.onWaiting = (n) => { waiting = n; };
  t1.GM.onProgress = (done, all) => seen.push([done, all]);
  await t1.GM.call({ action: 'sortNow' });
  const d1 = t1.data();
  check('L1 the first minute reads the 70 newest', [d1.mail.length, g1.got.slice().sort()[0], g1.got.slice().sort()[69]], [70, 'm000', 'm069']);
  check('L1 the other 50 wait their turn, not counted as failed', [d1.retry.length, d1.retry.every((r) => r.tries === 0)], [50, true]);
  check('L1 the app is told how many are still coming', [waiting, /GM\.onWaiting\s*=/.test(read('app.js'))], [50, true]);
  check('B8 it asks for the next pages', g1.listed, [0, 50, 100]);
  check('B8 it shows progress, out of all of them', seen.length > 0 && seen[seen.length - 1], [70, 120]);
  const hid = '500';
  g1.got.length = 0;
  await t1.GM.call({ action: 'quick', hid });
  check('L1 in the same minute it reads no more', g1.got.length, 0);
  t1.skip(61e3);
  const q1 = await t1.GM.call({ action: 'quick', hid });
  const d1b = t1.data();
  check('L1 a minute later the next check goes on by itself, though nothing changed in Gmail', [d1b.mail.length, (d1b.retry || []).length, q1.changed], [120, 0, true]);

  // Google says "too many requests" (it sends a 403 for this, not only a 429): nothing is lost, however often.
  let busy = true;
  const g4 = gmailWith(12, (id) => (busy && Number(id.slice(1)) >= 5 ? 'rate' : 0)), t4 = tab(g4);
  for (let i = 0; i < 12; i++) { await t4.GM.call({ action: 'sortNow' }); t4.skip(61e3); }
  const d4 = t4.data();
  check('L1 a rate-limit 403 is never counted as a failed try', [d4.mail.length, d4.retry.length, d4.retry.every((r) => r.tries === 0)], [5, 7, true]);
  busy = false;
  await t4.GM.call({ action: 'sortNow' });
  check('L1 and every email comes in once Google has room', t4.data().mail.length, 12);

  // Gmail fails for one email (a 500): it is kept on a retry list, and the next check gets it.
  let broken = true;
  const g2 = gmailWith(30, (id) => (id === 'm007' && broken ? 500 : id === 'm009' ? 404 : 0)), t2 = tab(g2);
  await t2.GM.call({ action: 'sortNow' });
  const d2 = t2.data();
  check('B8 the email that failed is not in the list yet', d2.mail.some((m) => m.id === 'm007'), false);
  check('B8 it is kept to try again (an email deleted in Gmail, 404, is not)', (d2.retry || []).map((r) => r.id), ['m007']);
  broken = false;
  g2.got.length = 0;
  await t2.GM.call({ action: 'sortNow' });
  const d2b = t2.data();
  check('B8 the next check gets it, although the check moved on', [d2b.mail.some((m) => m.id === 'm007'), (d2b.retry || []).length], [true, 0]);
  check('B8 it does not read the others again', g2.got.filter((id) => id !== 'm007' && id !== 'm009'), []);

  // An email that keeps failing is not tried forever.
  const g3 = gmailWith(5, (id) => (id === 'm002' ? 500 : 0)), t3 = tab(g3);
  for (let i = 0; i < 12; i++) await t3.GM.call({ action: 'sortNow' });
  const d3 = t3.data();
  check('B8 after many failed tries it stops asking for that email', [(d3.retry || []).length, g3.got.filter((id) => id === 'm002').length <= 10], [0, true]);
  check('B8 and says so in the activity log', d3.log.some((l) => /could not be read from Gmail/.test(l.text)), true);

  // The app shows the progress of a big check.
  check('B8 the app shows "Sorting your mail: N of M"', /GM\.onProgress\s*=/.test(read('app.js')) && /Sorting your mail: /.test(read('app.js')), true);

  console.log(`${passed}/${total} sync tests passed`);
  process.exit(passed === total ? 0 : 1);
})();
