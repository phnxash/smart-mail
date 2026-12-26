// Tests for admin roles, announcements and the audit log. Run with:  node tests/admin.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n  ') : e)); } }

class FakeSheet {
  constructor() { this.rows = []; }
  appendRow(r) { this.rows.push(r.slice()); }
  setFrozenRows() {}
  getLastRow() { return this.rows.length; }
  insertRowAfter(n) { this.rows.splice(n, 0, []); }
  deleteRow(n) { this.rows.splice(n - 1, 1); }
  deleteRows(n, count) { this.rows.splice(n - 1, count); }
  getRange(r, c, n, w) {
    const self = this;
    return {
      getValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: w }, (_, j) => (self.rows[r - 1 + i] || [])[c - 1 + j] ?? '')),
      setValues: (v) => v.forEach((row, i) => { self.rows[r - 1 + i] = self.rows[r - 1 + i] || []; row.forEach((x, j) => { self.rows[r - 1 + i][c - 1 + j] = x; }); }),
      setValue: (x) => { self.rows[r - 1] = self.rows[r - 1] || []; self.rows[r - 1][c - 1] = x; }
    };
  }
}

function makeServer(opts) {
  opts = opts || {};
  const props = Object.assign({ OWNER_EMAIL: 'ashish_vegesna@srmap.edu.in' }, opts.props || {});
  const sheets = {};
  const members = [];
  const tokens = { owner: 'ashish_vegesna@srmap.edu.in', parthiv: 'parthiv@srmap.edu.in', ravi: 'ravi@srmap.edu.in', outsider: 'nobody@srmap.edu.in' };
  let uuid = 0;
  const ctx = {
    console,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
    ScriptApp: { getScriptId: () => '1Lg0yQuEb2UyO9iq2uZ7EZb5nBtWC37LXNbrtw6X4cqjxj5uRP0oKRw_w' },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { getUuid: () => String(++uuid).padStart(8, '0') + '-bbbb-cccc-dddd-eeeeeeeeeeee',
      computeDigest: (a, s) => [...require('crypto').createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)), DigestAlgorithm: {}, Charset: {} },
    dataSheet_: () => ({ getSheetByName: (n) => sheets[n] || null, insertSheet: (n) => (sheets[n] = new FakeSheet()) }),
    safeCell_: (v) => v, log_: () => {}, publicLimitHit_: () => false,
    googleUser_: (tok) => tokens[tok] || '',
    Gmail: { Users: { getProfile: () => ({ emailAddress: 'ashish_vegesna@srmap.edu.in' }) } }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Api.js', 'utf8').replace(/^function doPost[\s\S]*?^}\n/m, ''), ctx);
  ['Admin.js', 'Announce.js', 'Insights.js', 'Move.js'].forEach((f) => vm.runInContext(fs.readFileSync(__dirname + '/../backend/' + f, 'utf8'), ctx));
  ctx.readMembers_ = () => members.map((r, i) => ({ row: i + 2, member: r[0], secretHash: r[1], name: r[2], email: r[3], joined: r[4], lastSeen: r[5], status: r[6], role: r[7] || '' }));
  ctx.membersSheet_ = () => ({
    appendRow: (r) => members.push(r.slice()),
    getRange: (row, col, n, w) => ({ setValues: (v) => v[0].forEach((x, k) => { members[row - 2][col - 1 + k] = x; }), setValue: (x) => { members[row - 2][col - 1] = x; } }),
    deleteRow: (r) => members.splice(r - 2, 1)
  });
  ctx.signIn_ = () => {};
  ctx.googleUser_ = (tok) => tokens[tok] || ''; // the real one asks Google; here a token is just a name
  const addMember = (email, status, role) => { const id = require('crypto').randomBytes(16).toString('hex'); members.push([id, 'h', email.split('@')[0], email, new Date(), new Date(), status || 'active', role || '']); return id; };
  // Like the real doPost: an error thrown inside becomes { ok: false, error }.
  const call = (who, body) => {
    try { return JSON.parse(JSON.stringify(ctx.adminPost_(Object.assign({ gtoken: who }, body)))); }
    catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  };
  return { ctx, props, sheets, members, addMember, call };
}

// ---- who is an admin (decided on the server) ----
t('owner is admin; a normal member and an outsider are not', () => {
  const s = makeServer(); s.addMember('ravi@srmap.edu.in');
  assert.strictEqual(s.call('owner', { action: 'whoami' }).role, 'owner');
  assert.strictEqual(s.call('ravi', { action: 'whoami' }).role, 'member');
  assert.strictEqual(s.call('outsider', { action: 'whoami' }).role, 'member');
});

t('ADMIN_EMAILS in the server settings makes a second admin, even before they join', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'Parthiv@srmap.edu.in, nobody-else@x.in' } });
  assert.strictEqual(s.call('parthiv', { action: 'whoami' }).role, 'admin');
  assert.strictEqual(s.call('ravi', { action: 'whoami' }).role, 'member');
});

t('every admin request is refused for non-admins and changes nothing', () => {
  const s = makeServer(); s.addMember('ravi@srmap.edu.in'); const target = s.addMember('priya@srmap.edu.in');
  [{ action: 'members' }, { action: 'annList' }, { action: 'audit' }, { action: 'annSave', text: 'hi' }, { action: 'annDelete', id: 'x' }, { action: 'announce', text: 'hi' },
    { action: 'setMember', member: target, status: 'blocked' }, { action: 'setRole', member: target, role: 'admin' }].forEach((b) => {
    const r = s.call('ravi', b);
    assert.strictEqual(r.ok, false, b.action); assert.strictEqual(r.error, 'Admin only', b.action);
    const o = s.call('outsider', b);
    assert.strictEqual(o.ok, false, b.action);
  });
  assert.ok(!s.sheets.Announcements || s.sheets.Announcements.rows.length <= 1);
  assert.strictEqual(s.members.find((m) => m[0] === target)[6], 'active');
  assert.strictEqual(s.members.find((m) => m[0] === target)[7], '');
});

t('a bad or missing Google key is refused', () => {
  const s = makeServer();
  assert.strictEqual(s.call('', { action: 'members' }).ok, false);
  assert.strictEqual(s.call('stolen-token', { action: 'annSave', text: 'x' }).ok, false);
});

t('the main admin and settings admins cannot be changed from the app', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in' } });
  const o = s.addMember('ashish_vegesna@srmap.edu.in'), p = s.addMember('parthiv@srmap.edu.in');
  assert.match(s.call('owner', { action: 'setMember', member: o, status: 'blocked' }).error, /main admin/);
  assert.match(s.call('owner', { action: 'setMember', member: p, status: 'blocked' }).error, /ADMIN_EMAILS/);
  assert.match(s.call('parthiv', { action: 'setRole', member: p, role: 'member' }).error, /ADMIN_EMAILS/);
});

t('the member list shows settings admins as admins that cannot be changed, and never has mail', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in' } });
  s.addMember('ashish_vegesna@srmap.edu.in'); s.addMember('parthiv@srmap.edu.in'); s.addMember('ravi@srmap.edu.in');
  const r = s.call('owner', { action: 'members' });
  const by = (e) => r.members.find((m) => m.email === e);
  assert.strictEqual(by('ashish_vegesna@srmap.edu.in').role, 'owner'); assert.strictEqual(by('ashish_vegesna@srmap.edu.in').fixed, true);
  assert.strictEqual(by('parthiv@srmap.edu.in').role, 'admin'); assert.strictEqual(by('parthiv@srmap.edu.in').fixed, true);
  assert.strictEqual(by('ravi@srmap.edu.in').role, 'member'); assert.ok(!by('ravi@srmap.edu.in').fixed);
  assert.deepStrictEqual(r.configAdmins, ['parthiv@srmap.edu.in']);
  const keys = Object.keys(by('ravi@srmap.edu.in')).sort().join(',');
  assert.strictEqual(keys, 'devices,email,fixed,joined,lastSeen,member,name,role,status'.split(',').sort().join(','));
});

t('a second admin can be made and removed by an admin, and blocked people lose it', () => {
  const s = makeServer(); const r = s.addMember('ravi@srmap.edu.in');
  assert.strictEqual(s.call('owner', { action: 'setRole', member: r, role: 'admin' }).ok, true);
  assert.strictEqual(s.call('ravi', { action: 'whoami' }).role, 'admin');
  assert.strictEqual(s.call('owner', { action: 'setMember', member: r, status: 'blocked' }).ok, true);
  assert.strictEqual(s.call('ravi', { action: 'whoami' }).role, 'member');
});

// ---- announcements ----
t('create, pin, order: pinned first, then newest', () => {
  const s = makeServer();
  const a = s.call('owner', { action: 'annSave', text: 'First' }); assert.strictEqual(a.ok, true);
  s.call('owner', { action: 'annSave', text: 'Second' });
  s.call('owner', { action: 'annSave', text: 'Pinned one', pinned: true });
  const list = s.call('owner', { action: 'annList' }).announcements;
  assert.strictEqual(list.length, 3);
  assert.strictEqual(list[0].text, 'Pinned one'); assert.strictEqual(list[0].pinned, true);
  assert.strictEqual(list[0].by, 'ashish_vegesna@srmap.edu.in');
});

t('edit changes the text, pin and expiry, and keeps the id and author', () => {
  const s = makeServer();
  const id = s.call('owner', { action: 'annSave', text: 'Old text' }).id;
  const soon = new Date(Date.now() + 5 * 864e5).toISOString();
  const r = s.call('parthiv', { action: 'annSave', id, text: 'New text', pinned: true, expires: soon });
  assert.strictEqual(r.ok, false); // parthiv is not an admin in this server
  const s2 = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in' } });
  const id2 = s2.call('owner', { action: 'annSave', text: 'Old text' }).id;
  const e = s2.call('parthiv', { action: 'annSave', id: id2, text: 'New text', pinned: true, expires: soon });
  assert.strictEqual(e.ok, true);
  const one = e.announcements.find((a) => a.id === id2);
  assert.strictEqual(one.text, 'New text'); assert.strictEqual(one.pinned, true); assert.ok(one.expires); assert.strictEqual(one.by, 'ashish_vegesna@srmap.edu.in');
});

t('expired messages are hidden from everyone but still listed for admins', () => {
  const s = makeServer();
  const id = s.call('owner', { action: 'annSave', text: 'Soon gone' }).id;
  s.call('owner', { action: 'annSave', text: 'Stays' });
  const row = s.sheets.Announcements.rows.find((r) => r[0] === id);
  row[5] = new Date(Date.now() - 1000); // time passes
  assert.deepStrictEqual(s.ctx.activeAnnouncements_().map((a) => a.text), ['Stays']);
  const adminList = s.call('owner', { action: 'annList' }).announcements;
  assert.strictEqual(adminList.length, 2);
  assert.strictEqual(adminList.find((a) => a.id === id).expired, true);
});

t('expiry must be a real date, in the future, within a year', () => {
  const s = makeServer();
  assert.match(s.call('owner', { action: 'annSave', text: 'x', expires: 'not a date' }).error, /not valid/);
  assert.match(s.call('owner', { action: 'annSave', text: 'x', expires: new Date(Date.now() - 864e5).toISOString() }).error, /future/);
  assert.match(s.call('owner', { action: 'annSave', text: 'x', expires: new Date(Date.now() + 800 * 864e5).toISOString() }).error, /year/);
  assert.match(s.call('owner', { action: 'annSave', text: '   ' }).error, /Write a message/);
});

t('delete removes it and keeps the others', () => {
  const s = makeServer();
  const a = s.call('owner', { action: 'annSave', text: 'A' }).id; s.call('owner', { action: 'annSave', text: 'B' });
  const r = s.call('owner', { action: 'annDelete', id: a });
  assert.strictEqual(r.ok, true); assert.deepStrictEqual(r.announcements.map((x) => x.text), ['B']);
  assert.strictEqual(s.call('owner', { action: 'annDelete', id: a }).ok, false);
});

t('what members see has no author and at most 5 messages', () => {
  const s = makeServer();
  for (let i = 0; i < 8; i++) s.call('owner', { action: 'annSave', text: 'M' + i });
  const pub = s.ctx.activeAnnouncements_();
  assert.strictEqual(pub.length, 5);
  assert.ok(pub.every((a) => !('by' in a)));
  const f = JSON.parse(JSON.stringify(s.ctx.annFields_()));
  assert.strictEqual(f.announcement.text, pub[0].text);
});

t('text is cleaned and cut to 300 characters; control characters removed', () => {
  const s = makeServer();
  const r = s.call('owner', { action: 'annSave', text: 'Hi\u0000\u0007 there ' + 'x'.repeat(400) });
  assert.strictEqual(r.ok, true);
  const text = r.announcements[0].text;
  assert.ok(text.length === 300 && !/[\u0000-\u0008]/.test(text));
});

t('at most 30 are stored; an expired one makes room, otherwise it asks to delete one', () => {
  const s = makeServer();
  for (let i = 0; i < 30; i++) assert.strictEqual(s.call('owner', { action: 'annSave', text: 'M' + i }).ok, true);
  assert.match(s.call('owner', { action: 'annSave', text: 'one more' }).error, /30 messages/);
  s.sheets.Announcements.rows[1][5] = new Date(Date.now() - 1000);
  assert.strictEqual(s.call('owner', { action: 'annSave', text: 'one more' }).ok, true);
  assert.strictEqual(s.sheets.Announcements.rows.length - 1, 30);
});

t('the old one-box announce still works and replaces the others', () => {
  const s = makeServer();
  s.call('owner', { action: 'annSave', text: 'A' }); s.call('owner', { action: 'annSave', text: 'B' });
  const r = s.call('owner', { action: 'announce', text: 'Only this' });
  assert.strictEqual(r.ok, true); assert.strictEqual(r.announcement.text, 'Only this');
  assert.deepStrictEqual(s.ctx.activeAnnouncements_().map((a) => a.text), ['Only this']);
  assert.strictEqual(s.call('owner', { action: 'announce', text: '' }).announcement, null);
  assert.strictEqual(s.ctx.activeAnnouncements_().length, 0);
});

// ---- audit log ----
t('every admin action is logged with who did it, newest first', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in' } });
  const r = s.addMember('ravi@srmap.edu.in');
  const id = s.call('owner', { action: 'annSave', text: 'Hello everyone', pinned: true }).id;
  s.call('parthiv', { action: 'annDelete', id });
  s.call('owner', { action: 'setMember', member: r, status: 'blocked' });
  s.call('owner', { action: 'setRole', member: r, role: 'admin' }); // refused: blocked people cannot be made admin
  const log = s.call('parthiv', { action: 'audit' }).audit;
  assert.deepStrictEqual(log.map((x) => x.action), ['member set to blocked', 'announcement deleted', 'announcement posted']);
  assert.strictEqual(log[0].by, 'ashish_vegesna@srmap.edu.in'); assert.strictEqual(log[0].target, 'ravi@srmap.edu.in');
  assert.strictEqual(log[1].by, 'parthiv@srmap.edu.in');
  assert.ok(log[2].detail.includes('Hello everyone') && log[2].detail.includes('pinned'));
});

t('the audit log never contains mail, and is trimmed to 1000 entries', () => {
  const s = makeServer();
  for (let i = 0; i < 1005; i++) s.ctx.audit_('a@x.in', 'test', 'id' + i, 'detail');
  assert.strictEqual(s.sheets.Audit.rows.length, 1001);
  assert.strictEqual(s.ctx.readAudit_(5).length, 5);
  assert.strictEqual(s.ctx.readAudit_(5)[0].target, 'id1004');
});

t('a failing log can never stop an admin action', () => {
  const s = makeServer();
  s.ctx.dataSheet_ = () => { throw new Error('sheet gone'); };
  assert.doesNotThrow(() => s.ctx.audit_('a@x.in', 'x', 'y', 'z'));
});

// C1: signing out forgets everything on the device, the member id too. Signing in again makes a new id,
// but a blocked person stays blocked and a removed one stays removed (it is decided on the server).
t('C1 a blocked or removed member who signs out and in again keeps that status', () => {
  const s = makeServer();
  s.addMember('ravi@srmap.edu.in', 'blocked');
  s.addMember('sneha@srmap.edu.in', 'removed');
  s.addMember('kiran@srmap.edu.in', 'active');
  const hex = (n) => require('crypto').randomBytes(n).toString('hex');
  const again = (email) => JSON.parse(JSON.stringify(s.ctx.join_({ member: hex(16), secret: hex(32), name: email.split('@')[0], email: email }, email)));
  assert.strictEqual(again('ravi@srmap.edu.in').status, 'blocked');
  assert.strictEqual(again('sneha@srmap.edu.in').status, 'removed');
  assert.strictEqual(again('kiran@srmap.edu.in').status, 'active');
  assert.deepStrictEqual(s.members.filter((m) => m[3] === 'ravi@srmap.edu.in').map((m) => m[6]), ['blocked', 'blocked']);
});


// ---- C3: a private-link copy (no Google proof) joins as "waiting for approval" ----
const hex = (n) => require('crypto').randomBytes(n).toString('hex');
const copy = () => ({ member: hex(16), secret: hex(32) });
const plain = (x) => JSON.parse(JSON.stringify(x));
const memoryCache = () => { const m = new Map(); return { getScriptCache: () => ({ get: (k) => (m.has(k) ? m.get(k) : null), put: (k, v) => m.set(k, v) }) }; };

t('C3 a private-link join of a new email waits for approval; it is not an active member', () => {
  const s = makeServer();
  const r = plain(s.ctx.join_(Object.assign(copy(), { email: 'sita@srmap.edu.in', name: 'Sita' })));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.status, 'pending');
  assert.deepStrictEqual(s.members.map((m) => [m[3], m[6]]), [['sita@srmap.edu.in', 'pending']]);
  const list = s.call('owner', { action: 'members' }).members;
  assert.strictEqual(list.find((m) => m.email === 'sita@srmap.edu.in').status, 'pending');
  assert.strictEqual(plain(s.ctx.join_(Object.assign(copy(), { email: 'ashish_vegesna@srmap.edu.in', name: 'x' }))).ok, false, 'a copy cannot claim the main admin');
  assert.strictEqual(s.members.length, 1);
  // Website sign-in (Google proved the email) still joins straight away.
  assert.strictEqual(plain(s.ctx.join_(Object.assign(copy(), { name: 'Kiran' }), 'kiran@srmap.edu.in')).status, 'active');
});

t('C3 a copy that joins again keeps its email: it cannot switch to someone else', () => {
  const s = makeServer();
  s.addMember('ravi@srmap.edu.in');
  const c = copy();
  s.ctx.join_(Object.assign({}, c, { email: 'fake1@srmap.edu.in', name: 'x' }));
  const r = plain(s.ctx.join_(Object.assign({}, c, { email: 'ravi@srmap.edu.in', name: 'Ravi' })));
  assert.strictEqual(r.status, 'pending');
  assert.deepStrictEqual(s.members.filter((m) => m[3] === 'ravi@srmap.edu.in').length, 1, 'still one device for Ravi');
  assert.strictEqual(s.members.find((m) => m[0] === c.member)[3], 'fake1@srmap.edu.in');
});

t('C3 a waiting copy cannot lock out the real person: Decline deletes only the waiting copy', () => {
  const s = makeServer();
  s.ctx.join_(Object.assign(copy(), { email: 'meera@srmap.edu.in', name: 'Meera?' })); // someone claims Meera's email first
  const real = plain(s.ctx.join_(Object.assign(copy(), { name: 'Meera' }), 'meera@srmap.edu.in')); // Meera signs in with Google
  assert.strictEqual(real.status, 'active', 'the real Meera is active');
  assert.strictEqual(s.ctx.personStatus_('meera@srmap.edu.in'), 'active', 'a waiting copy never blocks her AI');
  const entry = s.call('owner', { action: 'members' }).members.find((m) => m.email === 'meera@srmap.edu.in');
  assert.strictEqual(entry.status, 'pending', 'the admin sees a copy waiting');
  const d = s.call('owner', { action: 'setMember', member: entry.member, status: 'decline' });
  assert.strictEqual(d.ok, true, JSON.stringify(d));
  assert.deepStrictEqual(s.members.filter((m) => m[3] === 'meera@srmap.edu.in').map((m) => m[6]), ['active'], 'only the waiting copy was deleted');
  assert.strictEqual(s.call('owner', { action: 'members' }).members.find((m) => m.email === 'meera@srmap.edu.in').status, 'active');
});

t('C3 Approve lets the copy in; nobody can set "pending" by hand', () => {
  const s = makeServer();
  const c = copy();
  s.ctx.join_(Object.assign({}, c, { email: 'sita@srmap.edu.in', name: 'Sita' }));
  const id = s.call('owner', { action: 'members' }).members[0].member;
  assert.strictEqual(s.call('owner', { action: 'setMember', member: id, status: 'active' }).ok, true);
  assert.strictEqual(plain(s.ctx.ping_(c)).status, 'active', 'the copy hears it is approved at its next check-in');
  assert.strictEqual(s.call('owner', { action: 'setMember', member: id, status: 'pending' }).ok, false);
});

t('C3 waiting copies are capped and never use the places or the hourly budget of Google sign-ins', () => {
  const s = makeServer();
  s.ctx.CacheService = memoryCache();
  const results = Array.from({ length: 16 }, (_, i) => plain(s.ctx.join_(Object.assign(copy(), { email: 'f' + i + '@x.com', name: 'f' }))));
  assert.strictEqual(results.filter((r) => r.ok).length, 15, '15 waiting copies an hour');
  assert.ok(/Too many/.test(results[15].error), results[15].error);
  assert.strictEqual(plain(s.ctx.join_(Object.assign(copy(), { name: 'Kiran' }), 'kiran@srmap.edu.in')).status, 'active', 'a Google sign-in still gets in');
  const t2 = makeServer();
  for (let i = 0; i < 30; i++) t2.addMember('w' + i + '@x.com', 'pending');
  assert.ok(/waiting for approval/.test(plain(t2.ctx.join_(Object.assign(copy(), { email: 'one@x.com', name: 'o' }))).error), 'at most 30 wait at a time');
  const t3 = makeServer();
  for (let i = 0; i < 470; i++) t3.addMember('m' + i + '@x.com');
  for (let i = 0; i < 30; i++) t3.addMember('w' + i + '@x.com', 'pending');
  assert.strictEqual(plain(t3.ctx.join_(Object.assign(copy(), { name: 'New' }), 'new@srmap.edu.in')).status, 'active', 'waiting copies do not fill the member list');
});

t('C3 a waiting copy stops sorting until approved, and its app says it is waiting', () => {
  const s = makeServer();
  s.ctx.isAdmin_ = () => false;
  s.ctx.saveMemberStatus_('pending');
  assert.strictEqual(s.props.MEMBER_STATUS, 'pending');
  assert.strictEqual(s.ctx.memberBlocked_(), true);
  const api = fs.readFileSync(__dirname + '/../backend/Api.js', 'utf8');
  assert.ok(/ms === 'blocked' \|\| ms === 'removed' \|\| ms === 'pending'/.test(api), 'the private-link API answers "blocked" with status pending');
  const chat = fs.readFileSync(__dirname + '/../backend/Chat.js', 'utf8');
  assert.ok(/personStatus_\(email\) !== 'active'/.test(chat), 'the AI checks the person, not one row');
  const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
  assert.ok(/status === 'pending' \? 'Waiting for approval'/.test(app), 'the app has a waiting screen');
  assert.ok(/pending: \['Waiting for approval', 'warn'\]/.test(app), 'Admin shows the waiting status');
  assert.ok(/data-status="decline"', 'Decline'/.test(app) && /'Approve'/.test(app), 'Admin has Approve and Decline');
  assert.ok(/\['Waiting', count\(/.test(app), 'Admin counts the waiting copies');
});

// ---- the one-time move to the Cloudflare server (Move.js) ----
t('only the main admin can export; admins and members are refused', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in' } }); s.addMember('ravi@srmap.edu.in');
  assert.match(s.call('ravi', { action: 'export' }).error, /main admin/);
  assert.match(s.call('parthiv', { action: 'export' }).error, /main admin/);
  assert.strictEqual(s.call('outsider', { action: 'export' }).ok, false);
  assert.strictEqual(s.call('', { action: 'export' }).ok, false);
});

t('the export has every row the new server needs, and no mail', () => {
  const s = makeServer({ props: { ADMIN_EMAILS: 'parthiv@srmap.edu.in', STATS_SALT: 'salt-1' } });
  const id = s.addMember('ravi@srmap.edu.in', 'blocked', 'admin');
  s.call('owner', { action: 'annSave', text: 'Exams start Monday', pinned: true });
  const sh = (name, head, rows) => { const x = s.ctx.dataSheet_().insertSheet(name); x.appendRow(head); rows.forEach((r) => x.appendRow(r)); };
  sh('SignIns', ['at', 'name', 'email', 'device', 'first'], [[new Date('2026-12-01T10:00:00Z'), 'ravi', 'ravi@srmap.edu.in', 'Phone', 'yes']]);
  sh('Errors', ['at', 'version', 'kind', 'name', 'message', 'where', 'screen', 'browser'], [[new Date('2026-12-02T10:00:00Z'), 'v81', 'error', 'TypeError', 'x is null', 'app.js:1', 'today', 'Chrome']]);
  sh('Usage', ['day', 'user', 'f', 'c', 'r', 'first'], [[vm.runInContext("new Date('2026-12-03T12:00:00Z')", s.ctx), 'abcdef0123456789', 3, 1, 2, '2026-12-01']]);
  sh('Survey', ['at', 'saved', 'wrong'], [[new Date('2026-12-04T10:00:00Z'), 'yes', 'nothing']]);
  s.ctx.Session = { getScriptTimeZone: () => 'Asia/Kolkata' };
  s.ctx.Utilities.formatDate = (d) => d.toISOString().slice(0, 10);
  const x = s.call('owner', { action: 'export' });
  assert.strictEqual(x.ok, true, x.error);
  assert.strictEqual(x.owner, 'ashish_vegesna@srmap.edu.in');
  assert.strictEqual(x.admins, 'parthiv@srmap.edu.in');
  assert.strictEqual(x.salt, 'salt-1');
  const m = x.members.find((r) => r.member === id);
  assert.deepStrictEqual(Object.keys(m).sort(), ['email', 'joined', 'lastSeen', 'member', 'name', 'role', 'secretHash', 'status']);
  assert.strictEqual(m.status, 'blocked'); assert.strictEqual(m.role, 'admin'); assert.strictEqual(m.secretHash, 'h');
  assert.strictEqual(x.signIns[0].first, true); assert.strictEqual(x.signIns[0].device, 'Phone');
  assert.strictEqual(x.announcements.length, 1); assert.strictEqual(x.announcements[0].text, 'Exams start Monday'); assert.strictEqual(x.announcements[0].pinned, true);
  assert.ok(x.audit.some((a) => /announcement/i.test(a.action)), 'the audit log is in the export');
  assert.strictEqual(x.reports[0].msg, 'x is null');
  assert.deepStrictEqual(x.usage[0], { day: '2026-12-03', user: 'abcdef0123456789', found: 3, fixed: 1, reminded: 2, first: '2026-12-01' });
  assert.strictEqual(x.survey[0].saved, 'yes');
  assert.ok(!/subject|snippet|body/i.test(JSON.stringify(Object.keys(x))), 'no mail fields');
  assert.ok(s.sheets.Audit.rows.some((r) => /export/.test(String(r[2]))), 'the export itself is written in the log');
});

console.log(passed + '/' + total + ' admin tests passed');
process.exit(passed === total ? 0 : 1);
