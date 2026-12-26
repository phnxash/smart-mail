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
const labels = { 'Exams & Academics': 'L1', 'Opportunities': 'L2', 'Personal': 'L3', 'OTPs & Codes': 'L4', 'Junk': 'L5', 'Other': 'L6', 'Possible scams': 'L7' };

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
  const hid = '500';
  await t1.GM.call({ action: 'sortNow' });
  const d1 = t1.data();
  check('F36 the first round is small: the 40 newest', [d1.mail.length, g1.got.slice().sort()[0], g1.got.slice().sort()[39]], [40, 'm000', 'm039']);
  check('L1 the other 80 wait their turn, not counted as failed', [d1.retry.length, d1.retry.every((r) => r.tries === 0)], [80, true]);
  check('L1 the app is told how many are still coming', [waiting, /GM\.onWaiting\s*=/.test(read('app.js'))], [80, true]);
  check('B8 it asks for the next pages', g1.listed, [0, 50, 100]);
  check('B8 it shows progress, out of all of them', seen.length > 0 && seen[seen.length - 1], [40, 120]);
  await t1.GM.call({ action: 'quick', hid });
  check('L1 the first minute reads 70 in all', t1.data().mail.length, 70);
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
  for (let i = 0; i < 12; i++) { await t4.GM.call({ action: 'sortNow' }).catch((e) => { if (!e.over) throw e; }); t4.skip(61e3); }
  const d4 = t4.data();
  check('L1 a rate-limit 403 is never counted as a failed try', [d4.mail.length, d4.retry.length, d4.retry.every((r) => r.tries === 0)], [5, 7, true]);
  // It leaves Google alone for longer and longer: 12 checks in 12 minutes, but only a few of them ask for mail.
  const asked = g4.got.length;
  check('F36 it stops asking for a while instead of trying every minute', asked < 12 * 6 * 4 && asked > 5, true);
  busy = false;
  t4.skip(15 * 60e3);
  await t4.GM.call({ action: 'sortNow' });
  check('L1 and every email comes in once Google has room', t4.data().mail.length, 12);

  // Everyone signs in at once: Google answers 429 or 403 rateLimitExceeded to every call, the very first one too.
  for (const [name, code, body] of [['429', 429, { error: { code: 429, message: 'Too many requests' } }],
    ['403 rateLimitExceeded', 403, { error: { code: 403, message: 'Quota exceeded', errors: [{ reason: 'rateLimitExceeded' }] } }]]) {
    let limited = true, calls = 0, told = 0;
    const g = gmailWith(60), plain = g.answer;
    g.answer = (path, method) => { calls++; return limited ? json(code, body) : plain(path, method); };
    const t = tab(g);
    t.GM.onBusy = () => { told++; };
    const r = await t.GM.call({ action: 'list' });
    check('F36 ' + name + ': the app still opens, says it is still loading, and nothing is lost', [r.ok, r.loading, told > 0, t.data().lastSync], [true, true, true, 0]);
    calls = 0;
    await t.GM.call({ action: 'quick', hid: '' });
    check('F36 ' + name + ': while Google is busy the app leaves it alone', calls, 0);
    // Google has room, but only for a while: it carries on from where it stopped.
    limited = false; t.skip(3 * 60e3);
    await t.GM.call({ action: 'quick', hid: '' });
    const n1 = t.data().mail.length;
    limited = true; t.skip(61e3);
    const r2 = await t.GM.call({ action: 'list' });
    check('F36 ' + name + ': mail already loaded stays on screen', [n1, r2.mail.length, r2.loading], [40, 40, true]);
    limited = false; t.skip(20 * 60e3); g.got.length = 0;
    await t.GM.call({ action: 'quick', hid: '' });
    check('F36 ' + name + ': it carries on with the ones still missing', [t.data().mail.length, g.got.length], [60, 20]);
    const r3 = await t.GM.call({ action: 'list' });
    check('F36 ' + name + ': then it is done loading', r3.loading, false);
  }
  // The waits grow, and differ from phone to phone, so 2,500 phones do not all come back in the same second.
  const holds = new Set();
  for (let i = 0; i < 8; i++) holds.add(tab(gmailWith(0)).GM.holdFor(1));
  const h = tab(gmailWith(0)).GM.holdFor;
  check('F36 the wait is random, and grows up to about 8 minutes', [holds.size > 1, h(1) >= 60e3 && h(1) <= 90e3, h(3) >= 240e3 && h(3) <= 360e3, h(9) <= 720e3], [true, true, true, true]);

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

  // New sorting rules: mail already on the device is sorted again, except mail you moved and mail in Junk or codes.
  const old = (id, section, reason) => ({ id, threadId: 't' + id, date: new Date().toISOString(), from: 'erp@srmap.edu.in', fromName: 'ERP', subject: 'Your account', snippet: 'Password: Xy7#kp21', section, reason, read: true, starred: false, pinned: false, deadline: '', deadlineLabel: '', card: '' });
  const g5 = gmailWith(0), plain = g5.answer, labelled = [];
  g5.answer = (path, method) => {
    const m = /^messages\/(m\d+)\?format=full/.exec(path), l = /^messages\/(m\d+)\/modify/.exec(path);
    if (l) labelled.push(l[1]);
    if (!m) return plain(path, method);
    const body = m[1] === 'm004' ? 'Fill the hostel renewal form by 31 December.' : 'Username: AP22110 Password: Xy7#kp21';
    return json(200, { id: m[1], threadId: 't' + m[1], labelIds: ['INBOX'], snippet: body, internalDate: String(Date.now()),
      payload: { mimeType: 'text/plain', headers: [{ name: 'From', value: m[1] === 'm004' ? 'Hostel Office <hostel@srmap.edu.in>' : 'ERP <erp@srmap.edu.in>' }, { name: 'Subject', value: 'Your account' }], body: { data: b64u(body) } } });
  };
  const t5 = tab(g5, { email: 'ravi.teja@srmap.edu.in', log: [], corrections: {}, labels, lastSync: Date.now(), personalDone: true,
    mail: [old('m001', 'personal', 'Written by a person: ERP'), old('m002', 'personal', 'You moved this email here'), old('m003', 'junk', 'Marketing signs'), old('m004', 'other', 'Not sure, so kept safe in Other')] });
  await t5.GM.call({ action: 'sortNow' });
  const by5 = {};
  t5.data().mail.forEach((m) => { by5[m.id] = m; });
  check('re-sort: a password mail leaves People and its preview is hidden', [by5.m001.section, /kp21/.test(by5.m001.snippet)], ['otp', false]);
  check('re-sort: mail you moved and Junk stay where they are', [by5.m002.section, by5.m003.section], ['personal', 'junk']);
  check('re-sort: an office notice moves to Courses and gets its date', [by5.m004.section, !!by5.m004.deadline], ['academics', true]);
  check('re-sort: only the moved mail gets a new Gmail label', labelled.sort(), ['m001', 'm004']);
  g5.got.length = 0; labelled.length = 0;
  await t5.GM.call({ action: 'sortNow' });
  check('re-sort: done once, not at every check', labelled, []);

  // Someone who used the app before Possible scams existed: the new Gmail label is made, a fake internship moves
  // there, and so does a scam that older rules had put in Junk. Nothing else about the mail changes.
  const g6 = gmailWith(0), plain6 = g6.answer, made = [], oldLabels = Object.assign({}, labels);
  delete oldLabels['Possible scams'];
  g6.answer = (path, method, body) => {
    const m = /^messages\/(m\d+)\?format=full/.exec(path);
    if (path === 'labels' && method === 'POST') { made.push(1); return json(200, { id: 'LNEW' }); }
    if (path === 'labels') return json(200, { labels: [{ name: 'Smart Mail', id: 'L0' }].concat(Object.keys(oldLabels).map((k) => ({ name: 'Smart Mail/' + k, id: oldLabels[k] }))) });
    if (!m) return plain6(path, method, body);
    const text = 'You have been selected for our summer internship. Pay a refundable security deposit of Rs 1500 to receive your offer letter.';
    return json(200, { id: m[1], threadId: 't' + m[1], labelIds: ['INBOX'], snippet: text, internalDate: String(Date.now()),
      payload: { mimeType: 'text/plain', headers: [{ name: 'From', value: 'Talent Team <offers@brightintern.example>' }, { name: 'Subject', value: 'Internship offer letter' }], body: { data: b64u(text) } } });
  };
  const t6 = tab(g6, { email: 'ravi.teja@srmap.edu.in', log: [], corrections: {}, labels: oldLabels, lastSync: Date.now(), personalDone: true,
    mail: [old('m001', 'opportunities', 'Opportunity words: internship'), old('m002', 'junk', 'Looks like a scam: asks for money or bank details'), old('m003', 'opportunities', 'You moved this email here')] });
  await t6.GM.call({ action: 'sortNow' });
  const by6 = {};
  t6.data().mail.forEach((m) => { by6[m.id] = m; });
  check('scams: old mail moves to Possible scams, except mail you moved', [by6.m001.section, by6.m002.section, by6.m003.section], ['scam', 'scam', 'opportunities']);
  check('scams: no deadline on a scam', [by6.m001.deadline, by6.m002.deadline], ['', '']);
  check('scams: only the one new Gmail label is made, and it is remembered', [made.length, t6.data().labels['Possible scams']], [1, 'LNEW']);

  // The app shows the progress of a big check.
  check('B8 the app shows "Sorting your mail: N of M"', /GM\.onProgress\s*=/.test(read('app.js')) && /Sorting your mail: /.test(read('app.js')), true);

  console.log(`${passed}/${total} sync tests passed`);
  process.exit(passed === total ? 0 : 1);
})();
