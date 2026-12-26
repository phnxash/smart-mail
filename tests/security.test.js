// Security checks for member joins and AI links. Run: node tests/security.test.js
const fs = require('fs');
const vm = require('vm');
let pass = 0, fail = 0;
function check(name, ok) { if (ok) pass++; else { fail++; console.log('FAIL: ' + name); } }

// A tiny fake of the Apps Script services, enough for join_ and ping_.
function makeServer() {
  const rows = [];   // member rows: [member, secretHash, name, email, joined, lastSeen, status, role]
  const signIns = [];
  const ctx = {
    Utilities: { computeDigest: (a, s) => [...require('crypto').createHash('sha256').update(s).digest()].map(b => b > 127 ? b - 256 : b),
      DigestAlgorithm: {}, Charset: {} },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ScriptApp: { getScriptId: () => 'x' },
    log_: () => {}, safeCell_: v => v, announcement_: () => null, annFields_: () => ({ announcement: null, announcements: [] }), dataSheet_: () => null,
    console
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Api.js', 'utf8').replace(/^function doPost[\s\S]*?^}\n/m, ''), ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Admin.js', 'utf8'), ctx);
  // Replace the sheet with an array.
  ctx.readMembers_ = () => rows.map((r, i) => ({ row: i + 2, member: r[0], secretHash: r[1], name: r[2], email: r[3], joined: r[4], lastSeen: r[5], status: r[6], role: r[7] || '' }));
  ctx.membersSheet_ = () => ({
    appendRow: r => rows.push(r.slice()),
    getRange: (row, col, n, w) => ({ setValues: v => { v[0].forEach((x, k) => { rows[row - 2][col - 1 + k] = x; }); }, setValue: x => { rows[row - 2][col - 1] = x; } }),
    deleteRow: r => rows.splice(r - 2, 1)
  });
  ctx.signIn_ = (name, email, device, first) => signIns.push({ email, first });
  return { ctx, rows, signIns };
}
const hex = n => require('crypto').randomBytes(n).toString('hex');
const dev = () => ({ member: hex(16), secret: hex(32), name: 'x', device: 'Chrome' });

// 1. First sign-in makes a member; signing in again keeps the join date and is not "joined" again.
{
  const s = makeServer();
  const a = s.ctx.join_(dev(), 'ravi@srmap.edu.in');
  check('first join works', a.ok && s.rows.length === 1 && s.signIns[0].first === true);
  const firstJoined = s.rows[0][4];
  const b = s.ctx.join_(dev(), 'ravi@srmap.edu.in');
  check('second device works', b.ok && s.rows.length === 2);
  check('join date kept', s.rows[1][4] === firstJoined);
  check('second sign-in is not "joined"', s.signIns[1].first === false);
}
// 2. Without a Google check, nobody can add a device under an existing member's email.
{
  const s = makeServer();
  s.ctx.join_(dev(), 'ravi@srmap.edu.in');
  const p = dev(); p.email = 'ravi@srmap.edu.in';
  const r = s.ctx.join_(p);
  check('unverified join under existing email refused', !r.ok && s.rows.length === 1);
}
// 3. Blocked stays blocked on a new device.
{
  const s = makeServer();
  s.ctx.join_(dev(), 'ravi@srmap.edu.in');
  s.rows[0][6] = 'blocked';
  const r = s.ctx.join_(dev(), 'ravi@srmap.edu.in');
  check('blocked carries over', r.status === 'blocked' && s.rows[1][6] === 'blocked');
}
// 4. A device can only check in as the person it belongs to.
{
  const s = makeServer();
  const d = dev();
  s.ctx.join_(d, 'ravi@srmap.edu.in');
  check('own ping works', s.ctx.ping_(d, 'ravi@srmap.edu.in').status === 'active');
  check('ping as someone else is unknown', s.ctx.ping_(d, 'priya@srmap.edu.in').status === 'unknown');
  check('wrong secret is unknown', s.ctx.ping_({ member: d.member, secret: hex(32) }, 'ravi@srmap.edu.in').status === 'unknown');
}
// 5. AI answers keep only links that are really in the mail.
{
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Chat.js', 'utf8'), ctx);
  const given = 'Register here: https://forms.gle/abc123 before Friday.';
  const out = ctx.onlyKnownLinks_('Register at https://forms.gle/abc123. Or https://evil.example/login now.', given);
  check('real link kept', out.indexOf('https://forms.gle/abc123') !== -1);
  check('fake link removed', out.indexOf('evil.example') === -1 && out.indexOf('link removed') !== -1);
}
// 6. Code hiding (backend/Secrets.js): hide real one-time codes and passwords, keep everything else.
{
  const S = require('../backend/Secrets.js');
  const keep = ['Course code CSE101 starts Monday', 'Dress code for the 2026 convocation', 'Authorized centres: BLOCK2 and LAB3',
    'Pin code 522240 Amaravati', '<event title="Dress code briefing" start="2026-12-28T16:00">', 'course code CSE204 on 12-12-2026',
    'CSE101 is the course code', 'OTP sent on 12-12-2026', 'OTP valid till 10:30 today', 'The password is incorrect', 'password reset link',
    'Exam on 28 Dec at 10:00 in Hall 3', 'Use promo code SAVE20 at checkout', 'Room B204, exam code ECE2026', 'Your password has been changed',
    '<draft to="hod@srmap.edu.in" subject="Leave on 12-12-2026">Dear Sir, my roll number is AP2411001.</draft>'];
  keep.forEach(t => check('keep: ' + t, S.maskSecrets_(t) === t));
  const hide = { 'Your OTP is 12 34 56': 'Your OTP is •••', 'Your password is Sm@rt2026!': 'Your password is •••', 'Your OTP is 481923.': 'Your OTP is •••.',
    'Your PIN is 4821': 'Your PIN is •••', '482913 is your verification code': '••• is your verification code', 'Use code 482913 to sign in': 'Use code ••• to sign in',
    'verification code: ab12cd': 'verification code: •••', 'Your OTP for the 2026 exam portal is 739201': 'Your OTP for the 2026 exam portal is •••',
    'password: hunter22': 'password: •••', 'Login code for your account is 48-29-13': 'Login code for your account is •••' };
  Object.keys(hide).forEach(t => check('hide: ' + t + ' (got ' + S.maskSecrets_(t) + ')', S.maskSecrets_(t) === hide[t]));
  // OTP subjects (the sorter and the browser use maskCodes_).
  const subj = { 'Your code is 481-923': 'Your code is •••-•••', 'Your code is 481 923': 'Your code is ••• •••', 'ab12cd is your verification code': '•••••• is your verification code',
    'G-482913 is your Google verification code': 'G-•••••• is your Google verification code', '123456 is your Instagram code': '•••••• is your Instagram code',
    'Sign-in alert on Windows 11': 'Sign-in alert on Windows 11' };
  Object.keys(subj).forEach(t => check('subject: ' + t + ' (got ' + S.maskCodes_(t) + ')', S.maskCodes_(t) === subj[t]));
  // Refine with AI keeps the student's own text (apart from real secrets).
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Secrets.js', 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Chat.js', 'utf8'), ctx);
  const r = ctx.composePrompt_({ mode: 'refine', how: 'improve', text: 'course code CSE204 on 12-12-2026' });
  check('Refine keeps course code and date', r.content.indexOf('course code CSE204 on 12-12-2026') !== -1);
  // The browser copy is the same code.
  check('app/rules.js has the same rules', fs.readFileSync(__dirname + '/../app/rules.js', 'utf8').replace(/\r/g, '').indexOf(fs.readFileSync(__dirname + '/../backend/Secrets.js', 'utf8').replace(/\r/g, '').trim()) !== -1);
}
// ---------- B5: the security header lets the PDF preview load, and allows nothing else new ----------
{
  const yaml = fs.readFileSync(__dirname + '/../render.yaml', 'utf8');
  const header = (/name: Content-Security-Policy\s*\n\s*value: "([^"]+)"/.exec(yaml) || [])[1] || '';
  const meta = (/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(fs.readFileSync(__dirname + '/../app/index.html', 'utf8')) || [])[1] || '';
  const rules = (p) => { const o = {}; p.split(';').map((d) => d.trim()).filter(Boolean).forEach((d) => { const w = d.split(/\s+/); o[w[0]] = w.slice(1).join(' '); }); return o; };
  const H = rules(header), M = rules(meta);
  check('B5 the header was found', !!header && !!meta);
  check('B5 the header lets the PDF preview frame (blob:) load', H['frame-src'] === "'self' blob:");
  check('B5 the header and the page agree on frames', H['frame-src'] === M['frame-src']);
  // Nothing else is loosened: the rest of the header is as it was.
  const before = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' https://script.google.com https://script.googleusercontent.com https://gmail.googleapis.com https://oauth2.googleapis.com; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'none'";
  const B = rules(before), others = Object.keys(H).filter((k) => k !== 'frame-src' && k !== 'connect-src');
  check('B5 every other rule of the header is unchanged', others.length === Object.keys(B).length - 1 && others.every((k) => H[k] === B[k]));
  // Calendar sync (the owner said yes, 26 Dec 2026): connect-src gains Google Calendar's address and nothing else.
  const extra = H['connect-src'].split(' ').filter((s) => B['connect-src'].split(' ').indexOf(s) < 0);
  check('Calendar sync adds only www.googleapis.com to connect-src', JSON.stringify(extra) === '["https://www.googleapis.com"]');
  check('connect-src keeps everything it had', B['connect-src'].split(' ').every((s) => H['connect-src'].split(' ').indexOf(s) >= 0));
  check('the page and the header agree on connect-src', H['connect-src'] === M['connect-src']);
}
console.log(fail ? fail + ' security tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' security tests passed');
process.exit(fail ? 1 : 0);
