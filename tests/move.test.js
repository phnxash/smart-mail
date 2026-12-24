// B10: "Move to…" asks "this email only" or "all mail from this sender", can be undone, and Gmail's labels
// always match what the app shows. Runs the real app/google.js and the server's move code (backend/Api.js)
// in a sandbox with a fake Gmail.  Run with:  node tests/move.test.js
const fs = require('fs');
const vm = require('vm');
let passed = 0, total = 0;
function check(name, ok, got) { total++; if (ok) passed++; else console.log('FAIL: ' + name + (got !== undefined ? '\n  got: ' + JSON.stringify(got) : '')); }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = (f) => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const LABELS = { 'Exams & Academics': 'L1', 'Opportunities': 'L2', 'Personal': 'L3', 'OTPs & Codes': 'L4', 'Junk': 'L5', 'Other': 'L6' };

// Five emails, in this order: three from the club (one already in Other), one from a friend, one from the club in Junk.
const A1 = 'a1a1a1', A2 = 'a2a2a2', A3 = 'a3a3a3', B1 = 'b1b1b1', A4 = 'a4a4a4';
function mails() {
  return [
    { id: A1, from: 'club@srmap.edu.in', fromName: 'Robotics Club', subject: 'Arduino workshop', section: 'opportunities', reason: 'Opportunity words: workshop', card: '' },
    { id: A2, from: 'club@srmap.edu.in', fromName: 'Robotics Club', subject: 'Club newsletter', section: 'opportunities', reason: 'Opportunity words: club', card: '{"failed":true}' },
    { id: A3, from: 'club@srmap.edu.in', fromName: 'Robotics Club', subject: 'Old notice', section: 'other', reason: 'Not sure', card: '' },
    { id: B1, from: 'friend@gmail.com', fromName: 'Friend', subject: 'hi', section: 'personal', reason: 'A person', card: '' },
    { id: A4, from: 'club@srmap.edu.in', fromName: 'Robotics Club', subject: 'Sale', section: 'junk', reason: 'Junk words', card: '' }
  ];
}
const START = ['opportunities', 'opportunities', 'other', 'personal', 'junk'];
const RULE = 'club@srmap.edu.in';

// ---------- Google sign-in: the real google.js with a fake Gmail ----------
function storage(o) {
  return { getItem: (k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null), setItem: (k, v) => { o[k] = String(v); },
    removeItem: (k) => { delete o[k]; }, key: (i) => Object.keys(o)[i] || null, get length() { return Object.keys(o).length; } };
}
// fail(id) gives an HTTP error code for a label change Gmail refuses; slow makes Gmail's other answers take 40 ms.
function tab(fail, slow) {
  const local = {}, calls = [];
  local['sm-google'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in' });
  local['sm-gtoken'] = JSON.stringify({ token: 'fake', exp: Date.now() + 3600e3 });
  local['sm-g-member'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in', member: 'm', secret: 's', status: 'active', checked: Date.now() });
  local['sm-g-data'] = JSON.stringify({ email: 'ravi.teja@srmap.edu.in', mail: mails(), log: [], corrections: { 'old@x.com': 'Other' }, labels: LABELS, lastSync: Date.now(), histId: '1', personalDone: true });
  const ctx = {
    localStorage: storage(local), sessionStorage: storage({}), console, setTimeout, clearTimeout, TextDecoder, TextEncoder,
    crypto: require('crypto').webcrypto, history: { replaceState() {} }, addEventListener() {}, navigator: { userAgent: 'node' },
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    location: { hash: '#/', origin: 'https://smart-mail.example', pathname: '/', assign() {} },
    fetch: (url, o) => {
      const path = String(url).replace(/^https:\/\/gmail\.googleapis\.com\/gmail\/v1\/users\/me\//, '');
      const m = /^messages\/(\w+)\/modify$/.exec(path);
      if (m) {
        calls.push({ id: m[1], body: JSON.parse(o.body) });
        const code = fail && fail(m[1]);
        return Promise.resolve({ status: code || 200, ok: !code, json: () => Promise.resolve(code ? { error: { message: 'Backend Error' } } : {}) });
      }
      const answer = { status: 200, ok: true, json: () => Promise.resolve(/^history/.test(path) ? { historyId: '2' } : {}) };
      return slow ? new Promise((r) => setTimeout(() => r(answer), 40)) : Promise.resolve(answer);
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('app/rules.js'), ctx); vm.runInContext(read('app/mime.js'), ctx); vm.runInContext(read('app/google.js'), ctx);
  const data = () => JSON.parse(local['sm-g-data']);
  const sec = () => data().mail.map((x) => x.section);
  return { GM: ctx.GM, data, sec, calls };
}

(async () => {
  // This email only.
  const t1 = tab();
  const r1 = await t1.GM.call({ action: 'move', id: A1, section: 'academics', scope: 'one' });
  check('Google: "this email only" moves only that email', r1.ok && same(t1.sec(), ['academics', 'opportunities', 'other', 'personal', 'junk']), [r1, t1.sec()]);
  check('Google: … and makes no rule for the sender', t1.data().corrections[RULE] === undefined, t1.data().corrections);
  check('Google: … and changes that email\'s Gmail labels only', same(t1.calls, [{ id: A1, body: { addLabelIds: ['L1'], removeLabelIds: ['L2'] } }]), t1.calls);
  check('Google: it says what moved and gives an undo id', r1.moved === 1 && r1.failed === 0 && typeof r1.undo === 'string' && r1.undo.length > 4, r1);
  check('Google: the log says it was this email only', /^You moved "Arduino workshop" from Opportunities to Exams & Academics \(this email only\)/.test(t1.data().log[0].text), t1.data().log[0]);
  t1.calls.length = 0;
  const u1 = await t1.GM.call({ action: 'moveBack', undo: r1.undo });
  check('Google: Undo puts it back, with its old reason', u1.ok && same(t1.sec(), START) && t1.data().mail[0].reason === 'Opportunity words: workshop', [u1, t1.data().mail[0]]);
  check('Google: … and puts its Gmail labels back', same(t1.calls, [{ id: A1, body: { addLabelIds: ['L2'], removeLabelIds: ['L1'] } }]), t1.calls);
  check('Google: an undo works once only, and a made-up one does nothing', (await t1.GM.call({ action: 'moveBack', undo: r1.undo })).ok === false && (await t1.GM.call({ action: 'moveBack', undo: 'nope' })).ok === false);

  // All mail from this sender.
  const t2 = tab();
  const r2 = await t2.GM.call({ action: 'move', id: A1, section: 'academics', scope: 'sender' });
  check('Google: "all from this sender" moves every email from them (also from Junk), not others', r2.ok && r2.moved === 4 && same(t2.sec(), ['academics', 'academics', 'academics', 'personal', 'academics']), [r2, t2.sec()]);
  check('Google: … and remembers the sender for new mail', t2.data().corrections[RULE] === 'Exams & Academics');
  check('Google: … with the right Gmail labels for each (out of Junk goes back to the inbox)', same(t2.calls.map((c) => [c.id, c.body]).sort(), [
    [A1, { addLabelIds: ['L1'], removeLabelIds: ['L2'] }], [A2, { addLabelIds: ['L1'], removeLabelIds: ['L2'] }],
    [A3, { addLabelIds: ['L1'], removeLabelIds: ['L6'] }], [A4, { addLabelIds: ['L1', 'INBOX'], removeLabelIds: ['L5', 'SPAM'] }]]), t2.calls);
  check('Google: a card that failed is checked again in the new category', t2.data().mail[1].card === '', t2.data().mail[1].card);
  t2.calls.length = 0;
  await t2.GM.call({ action: 'moveBack', undo: r2.undo });
  check('Google: Undo puts each one back where it was (not all in one place)', same(t2.sec(), START), t2.sec());
  check('Google: … the sender rule is gone again, other rules stay', t2.data().corrections[RULE] === undefined && t2.data().corrections['old@x.com'] === 'Other', t2.data().corrections);
  check('Google: … a card is as it was', t2.data().mail[1].card === '{"failed":true}');
  check('Google: … and the labels went back (Junk leaves the inbox again)', t2.calls.some((c) => c.id === A4 && same(c.body, { addLabelIds: ['L5'], removeLabelIds: ['L1', 'INBOX'] })), t2.calls);

  // A rule that was there before comes back on Undo.
  const t3 = tab();
  await t3.GM.call({ action: 'move', id: B1, section: 'other', scope: 'sender' });
  const r3 = await t3.GM.call({ action: 'move', id: B1, section: 'academics', scope: 'sender' });
  await t3.GM.call({ action: 'moveBack', undo: r3.undo });
  check('Google: undoing a second move brings back the first rule', t3.data().corrections['friend@gmail.com'] === 'Other' && t3.sec()[3] === 'other', [t3.data().corrections, t3.sec()]);

  // Gmail refuses one email: it stays where it was, in the app too, and the app is told.
  const t4 = tab((id) => (id === A2 ? 500 : 0));
  const r4 = await t4.GM.call({ action: 'move', id: A1, section: 'academics', scope: 'sender' });
  check('Google: an email Gmail would not change stays where it was in the app', same(t4.sec(), ['academics', 'opportunities', 'academics', 'personal', 'academics']), t4.sec());
  check('Google: … with its old reason and card', t4.data().mail[1].reason === 'Opportunity words: club' && t4.data().mail[1].card === '{"failed":true}');
  check('Google: … and the app is told how many failed', r4.ok && r4.moved === 3 && r4.failed === 1, r4);
  t4.calls.length = 0;
  await t4.GM.call({ action: 'moveBack', undo: r4.undo });
  check('Google: Undo after that moves back only the ones that moved', same(t4.sec(), START) && !t4.calls.some((c) => c.id === A2), [t4.sec(), t4.calls]);
  const t5 = tab(() => 500);
  const r5 = await t5.GM.call({ action: 'move', id: A1, section: 'academics', scope: 'sender' });
  check('Google: if Gmail moved none of them, nothing moves and no rule is made', same(t5.sec(), START) && t5.data().corrections[RULE] === undefined && r5.failed === 4 && r5.moved === 0 && !r5.undo, [r5, t5.sec(), t5.data().corrections]);
  check('Google: a made-up category is refused', (await tab().GM.call({ action: 'move', id: A1, section: '__proto__', scope: 'one' })).ok === false);
  check('Google: an old app without the choice still moves all from the sender', await (async () => { const t = tab(); await t.GM.call({ action: 'move', id: A1, section: 'academics' }); return t.sec()[1] === 'academics'; })());

  // A move made while a mail check is running is not lost when the check saves.
  const t6 = tab(null, true);
  const checking = t6.GM.call({ action: 'sortNow' });
  await new Promise((r) => setTimeout(r, 10));
  await t6.GM.call({ action: 'move', id: A1, section: 'academics', scope: 'sender' });
  await checking;
  const byId = Object.fromEntries(t6.data().mail.map((x) => [x.id, x.section])); // the check sorts the list again
  check('Google: a move during a mail check keeps its places and its sender rule', [A1, A2, A3, A4].every((id) => byId[id] === 'academics') && byId[B1] === 'personal' && t6.data().corrections[RULE] === 'Exams & Academics', [byId, t6.data().corrections]);
  check('Google: … and its line in the activity log', t6.data().log.some((x) => /^You moved "Arduino workshop"/.test(x.text)), t6.data().log);

  // ---------- Private link: the server's move (backend/Api.js) with a fake sheet and Gmail ----------
  function server(fail) {
    const st = { mail: mails(), corrections: { 'old@x.com': 'Other' }, log: [], calls: [], cache: {} };
    const ctx = { console };
    vm.createContext(ctx);
    vm.runInContext(read('backend/Sorter.js'), ctx); // the real section names
    vm.runInContext(read('backend/Api.js'), ctx);
    Object.assign(ctx, {
      readMail_: () => st.mail.map((x) => Object.assign({}, x)),
      updateMail_: (m) => { st.mail = st.mail.map((x) => (x.id === m.id ? Object.assign({}, m) : x)); },
      readCorrections_: () => Object.assign(Object.create(null), st.corrections),
      saveCorrection_: (s, n) => { st.corrections[s] = n; }, deleteCorrection_: (s) => { delete st.corrections[s]; },
      labelId_: (name) => LABELS[name], log_: (t) => st.log.push(t),
      PropertiesService: { getScriptProperties: () => ({ getProperty: () => '0', setProperty() {} }) },
      CacheService: { getScriptCache: () => ({ get: (k) => (k in st.cache ? st.cache[k] : null), put: (k, v) => { st.cache[k] = v; }, remove: (k) => { delete st.cache[k]; } }) },
      Utilities: { getUuid: () => 'u-' + Math.random().toString(36).slice(2) },
      Gmail: { Users: { Messages: { modify: (body, me, id) => { st.calls.push({ id, body }); if (fail && fail(id)) throw new Error('Backend Error'); } } } }
    });
    return { ctx, st, sec: () => st.mail.map((x) => x.section) };
  }
  const s1 = server();
  const k1 = s1.ctx.move_(A1, 'academics', 'one');
  check('Server: "this email only" moves only that email, no rule', k1.ok && k1.moved === 1 && same(s1.sec(), ['academics', 'opportunities', 'other', 'personal', 'junk']) && s1.st.corrections[RULE] === undefined, [k1, s1.sec()]);
  check('Server: … one Gmail change, the right labels', same(s1.st.calls, [{ id: A1, body: { addLabelIds: ['L1'], removeLabelIds: ['L2'] } }]), s1.st.calls);
  s1.st.calls.length = 0;
  const kb1 = s1.ctx.moveBack_(k1.undo);
  check('Server: Undo puts it back with its reason and labels', kb1.ok && same(s1.sec(), START) && s1.st.mail[0].reason === 'Opportunity words: workshop' && same(s1.st.calls, [{ id: A1, body: { addLabelIds: ['L2'], removeLabelIds: ['L1'] } }]), [kb1, s1.st.calls]);
  check('Server: an undo works once only, and a made-up id does nothing', s1.ctx.moveBack_(k1.undo).ok === false && s1.ctx.moveBack_('nope').ok === false && s1.ctx.moveBack_('').ok === false);
  check('Server: an email id that is not a Gmail id is refused', (() => { try { s1.ctx.move_('../x', 'academics', 'one'); return false; } catch (e) { return /Bad id/.test(e.message); } })());
  check('Server: a made-up category is refused', (() => { try { s1.ctx.move_(A1, '__proto__', 'one'); return false; } catch (e) { return /Bad section/.test(e.message); } })());

  const s2 = server((id) => id === A3);
  const k2 = s2.ctx.move_(A1, 'academics', 'sender');
  check('Server: "all from this sender" moves them all and saves the rule', s2.st.corrections[RULE] === 'Exams & Academics' && s2.sec()[0] === 'academics' && s2.sec()[4] === 'academics', s2.sec());
  check('Server: an email Gmail refused stays where it was (no half-done move), and it is reported', s2.sec()[2] === 'other' && k2.ok && k2.moved === 3 && k2.failed === 1, [k2, s2.sec()]);
  check('Server: … the other emails were still moved (one failure does not stop the rest)', s2.st.calls.length === 4 && s2.sec()[1] === 'academics', s2.st.calls);
  s2.ctx.moveBack_(k2.undo);
  check('Server: Undo puts each back and removes the new rule', same(s2.sec(), START) && s2.st.corrections[RULE] === undefined && s2.st.corrections['old@x.com'] === 'Other' && s2.st.mail[1].card === '{"failed":true}', [s2.sec(), s2.st.corrections]);
  const s3 = server(() => true);
  const k3 = s3.ctx.move_(A1, 'academics', 'sender');
  check('Server: if Gmail moved none, nothing moves, no rule, no undo', same(s3.sec(), START) && s3.st.corrections[RULE] === undefined && k3.moved === 0 && k3.failed === 4 && !k3.undo, [k3, s3.st.corrections]);
  const s4 = server();
  s4.st.corrections[RULE] = 'Other';
  s4.ctx.moveBack_(s4.ctx.move_(A1, 'academics', 'sender').undo);
  check('Server: Undo brings back the rule there was before', s4.st.corrections[RULE] === 'Other', s4.st.corrections);
  const api = read('backend/Api.js');
  check('Server: the move takes the choice, and Undo is a change that waits its turn like the others', /move_\(p\.id, p\.section, p\.scope\)/.test(api) && /moveBack: 1/.test(api) && /moveBack_\(p\.undo\)/.test(api));
  const store = read('backend/Store.js');
  check('Server: a rule can be removed again', /function deleteCorrection_\(sender\)/.test(store) && /deleteRow\(i \+ 1\)/.test(store));

  // ---------- The app: it asks, and offers Undo ----------
  const app = read('app/app.js');
  const mv = app.slice(app.indexOf('function moveDialog'), app.indexOf('// Customize sidebar'));
  check('App: Move to… asks "This email only" or "All mail from" the sender', /This email only/.test(mv) && /All mail from /.test(mv) && /name="move-scope"/.test(mv));
  check('App: "This email only" is the choice already made', /value="one" checked/.test(mv));
  check('App: "Move to Everything else" asks first (no silent move of a whole sender)', /if \(a === 'junk'\) moveDialog\(m\.id, 'else'\)/.test(app) && !/if \(a === 'junk'\) moveMail\(/.test(app));
  check('App: "Move to Everything else" is not offered for mail already there', /a\[0\] !== 'junk' \|\| catOf\(m\) !== 'else'/.test(app));
  check('App: the move sends the choice and offers Undo', /action: 'move', id: m\.id, section: to, scope: /.test(mv) && /action: 'moveBack', undo: /.test(mv) && /toastUndo\(/.test(mv));
  check('App: a check while the server is moving keeps the new places on screen', /pendingFlags\[p\.id \+ '\|' \+ f\]/.test(mv));
  check('App: it says when Gmail did not move some', /could not be moved in Gmail/.test(mv));
  const tester = read('app/tester.js');
  check('Test mode moves the same way, to every category', /scope/.test(tester) && /moveBack/.test(tester) && /academics: 'Exams & Academics'/.test(tester) && /personal: 'Personal'/.test(tester) && /otp: 'OTPs & Codes'/.test(tester));

  console.log(passed + '/' + total + ' move tests passed');
  process.exit(passed === total ? 0 : 1);
})().catch((e) => { console.log('CRASH', e && e.stack); process.exit(1); });
