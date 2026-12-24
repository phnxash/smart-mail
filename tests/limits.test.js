// C2: nobody can lock everyone out. Signed-in people each have their own request count (after Google says who
// they are); checking new Google keys and key-less member check-ins have their own counts, so a flood of either
// never stops people who are signed in. Runs backend/Admin.js, Api.js and Chat.js in a sandbox.
// Run with:  node tests/limits.test.js
const fs = require('fs');
const vm = require('vm');
const crypto = require('crypto');
let passed = 0, total = 0;
function check(name, ok, got) { total++; if (ok) passed++; else console.log('FAIL: ' + name + (got !== undefined ? '\n  got: ' + JSON.stringify(got) : '')); }
const read = (f) => fs.readFileSync(__dirname + '/../backend/' + f, 'utf8');

function server() {
  const cache = {}, fetched = [];
  const people = { 'tok-ravi-0000000000000000': 'ravi@srmap.edu.in', 'tok-sita-0000000000000000': 'sita@srmap.edu.in', 'tok-owner-000000000000000': 'owner@srmap.edu.in' };
  const ctx = {
    console, JSON, Date, Math, String, Number, Object, Array, Error, RegExp,
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()].map((b) => (b > 127 ? b - 256 : b)), DigestAlgorithm: {}, Charset: {}, getUuid: () => crypto.randomUUID() },
    // Google: tokeninfo then Gmail profile. A made-up key fails at tokeninfo.
    UrlFetchApp: { fetch: (url, o) => {
      fetched.push(url);
      const tok = /access_token=([^&]+)/.test(url) ? decodeURIComponent(RegExp.$1) : String((o && o.headers && o.headers.Authorization) || '').replace('Bearer ', '');
      const email = people[tok];
      if (/tokeninfo/.test(url)) return { getResponseCode: () => (email ? 200 : 400), getContentText: () => JSON.stringify({ aud: 'CLIENT', expires_in: 3000 }) };
      return { getResponseCode: () => (email ? 200 : 401), getContentText: () => JSON.stringify({ emailAddress: email }) };
    } }
  };
  vm.createContext(ctx);
  ['Sorter.js', 'Store.js', 'Admin.js', 'Api.js', 'Chat.js'].forEach((f) => vm.runInContext(read(f), ctx));
  Object.assign(ctx, {
    WEB_CLIENT_ID: 'CLIENT', isAdmin_: () => true, ownerEmail_: () => 'owner@srmap.edu.in', adminEmails_: () => [],
    readMembers_: () => [{ email: 'ravi@srmap.edu.in', status: 'active', role: '' }, { email: 'sita@srmap.edu.in', status: 'active', role: '' }],
    join_: () => ({ ok: true, status: 'active' }), ping_: () => ({ ok: true, status: 'active' }), json_: (o) => o, memberStatus_: () => 'active'
  });
  return { ctx, fetched, who: (tok) => ctx.adminPost_({ action: 'whoami', gtoken: tok }) };
}

// A flood of made-up Google keys.
const s1 = server();
s1.who('tok-ravi-0000000000000000'); // Ravi's key is checked once, before the flood
let busy = 0;
for (let i = 0; i < 1000; i++) { const r = s1.who('fake-' + i + '-xxxxxxxxxxxxxxxxxxxx'); if (r.error === 'Busy, try again later') busy++; }
check('a flood of made-up keys is held back after its own count (300 new keys per 10 minutes; Ravi\'s used one)', busy === 701, busy);
check('… and Google is not asked for each of them', s1.fetched.length < 400 * 2, s1.fetched.length);
const r1 = s1.who('tok-ravi-0000000000000000');
check('… but someone already signed in still gets in', r1.ok && r1.email === 'ravi@srmap.edu.in', r1);
const c1 = s1.ctx.chatWho_({ gtoken: 'tok-ravi-0000000000000000' });
check('… also for the Mail Assistant and search', c1.ok && c1.email === 'ravi@srmap.edu.in', c1);

// One person sends far too many requests: only they wait.
const s2 = server();
let mine = 0;
for (let i = 0; i < 400; i++) { const r = s2.who('tok-ravi-0000000000000000'); if (r.error === 'Busy, try again later') mine++; }
check('one person over their count waits', mine === 100, mine);
const r2 = s2.who('tok-sita-0000000000000000');
check('… another person does not', r2.ok && r2.email === 'sita@srmap.edu.in', r2);
const c2 = s2.ctx.chatWho_({ gtoken: 'tok-ravi-0000000000000000' });
check('… and the busy one gets "busy" from the Mail Assistant too', c2.ok === false && c2.error === 'busy', c2);
check('a key Google refuses still says sign in again', s2.who('nope-not-a-real-key-xxxxxxxx').error === 'Sign in again');

// Key-less member check-ins (doGet join/ping) have their own small count.
const s3 = server();
let gets = 0;
for (let i = 0; i < 300; i++) { const r = s3.ctx.doGet({ parameter: { action: 'ping', member: 'm' + i } }); if (r.error === 'Busy, try again later') gets++; }
check('a flood of key-less check-ins is held back after their own count', gets === 100, gets);
const r3 = s3.who('tok-ravi-0000000000000000');
check('… and does not stop signed-in people', r3.ok && r3.email === 'ravi@srmap.edu.in', r3);

// Nothing uses the old shared counter any more.
const all = ['Admin.js', 'Api.js', 'Chat.js'].map(read).join('\n');
check('the one shared counter is gone', !/publicLimitHit_/.test(all));
check('the person count is kept after Google says who it is', /var email = known \|\| googleUser_\(gtoken\);\s*\n\s*if \(!email\) return \{ error: 'Sign in again' \};\s*\n\s*if \(limitHit_\('P_'/.test(read('Admin.js')));

console.log(passed + '/' + total + ' limit tests passed');
process.exit(passed === total ? 0 : 1);
