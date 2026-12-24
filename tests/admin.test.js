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
  ['Admin.js', 'Announce.js'].forEach((f) => vm.runInContext(fs.readFileSync(__dirname + '/../backend/' + f, 'utf8'), ctx));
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

console.log(passed + '/' + total + ' admin tests passed');
process.exit(passed === total ? 0 : 1);
