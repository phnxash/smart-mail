// Tests for drafts (app/drafts.js) and how compose uses them. Run with:  node tests/drafts.test.js
const assert = require('assert');
const fs = require('fs');
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.deepStrictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`); }
}

let D = null;
try { D = require('../app/drafts.js'); } catch (e) { total++; console.log('FAIL app/drafts.js does not load: ' + e.message); }
if (D) {
  check('B6 each message has its own draft', ['new', 'reply', 'replyall', 'forward'].map((k) => D.keyOf({ kind: k, mid: 'm2' })), ['new', 'reply:m2', 'replyall:m2', 'forward:m2']);
  check('B6 plain Compose is the new-message draft', D.keyOf(undefined), 'new');

  // The audit's case: a new mail is saved, then a reply to another mail is written and discarded.
  const all = {};
  all[D.keyOf({ kind: 'new' })] = D.snapshot({ kind: 'new', to: ['a@x.com'], subject: 'Project', atts: [] }, 'Hi team');
  const pickReply = D.choose(all, { kind: 'reply', mid: 'm2', to: ['b@x.com'], subject: 'Re: Lab' });
  check('B6 Reply on another mail starts its own draft', [pickReply.key, pickReply.saved, pickReply.ask], ['reply:m2', null, false]);
  all[pickReply.key] = D.snapshot({ kind: 'reply', mid: 'm2', to: ['b@x.com'], subject: 'Re: Lab', atts: [] }, 'Sure, I will');
  check('B6 the new-mail draft is still there next to the reply', Object.keys(all).sort(), ['new', 'reply:m2']);
  delete all[pickReply.key]; // Discard the reply
  check('B6 discarding the reply leaves the new-mail draft', all.new && all.new.html, 'Hi team');
  check('B6 Compose opens the saved new-mail draft', D.choose(all, undefined).saved.subject, 'Project');

  // Never replace a saved draft without asking.
  check('B6 a prefilled new message asks before replacing the saved one', D.choose(all, { kind: 'new', to: ['c@x.com'] }).ask, true);
  all['reply:m3'] = D.snapshot({ kind: 'reply', mid: 'm3', to: ['d@x.com'], subject: 'Re: Fee', atts: [] }, 'Paid');
  check('B6 Reply again opens the saved reply', D.choose(all, { kind: 'reply', mid: 'm3', to: ['d@x.com'], subject: 'Re: Fee' }).saved.html, 'Paid');
  check('B6 Reply with AI asks before replacing the saved reply', D.choose(all, { kind: 'reply', mid: 'm3', body: 'Dear sir, ...' }).ask, true);
  check('B6 nothing saved: no question', D.choose({}, { kind: 'new', to: ['c@x.com'] }).ask, false);

  // A forward keeps the original's attachments (as links to that email); your own files go to IndexedDB.
  const fwd = D.snapshot({ kind: 'forward', mid: 'm4', to: [], subject: 'Fwd: Rules', atts: [
    { name: 'rules.pdf', size: 900, type: 'application/pdf', remote: { mid: 'm4', att: { id: 'A1', name: 'rules.pdf' } } },
    { name: 'mine.png', size: 50, type: 'image/png', image: true, file: { fake: 'File' } }] }, '');
  check('B6 a forward draft keeps the original attachment', fwd.remote.map((a) => a.name + ' ' + a.remote.mid), ['rules.pdf m4']);
  check('B6 a draft counts the files kept in IndexedDB, without the files themselves', [fwd.files, JSON.stringify(fwd).includes('fake')], [1, false]);
  check('B6 files are kept under the draft key', D.filesKey('forward:m4'), 'draft-files:forward:m4');

  // The single draft from before moves into the list.
  const moved = D.adopt({}, { kind: 'reply', mid: 'm9', html: 'old reply' });
  check('B6 the old single draft is kept, under its own key', moved['reply:m9'] && moved['reply:m9'].html, 'old reply');
  check('B6 it never replaces a newer draft', D.adopt({ new: { html: 'newer' } }, { kind: 'new', html: 'older' }).new.html, 'newer');
}

// How compose uses it.
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const oc = app.slice(app.indexOf('function openCompose('), app.indexOf('function chipHtml('));
check('B6 opening another message keeps the open draft (no discard)', /saveDraft\(\); destroyCompose\(true\)/.test(oc) && !/confirmDiscard\(\)/.test(oc), true);
check('B6 compose asks before replacing a saved draft', /SMDrafts\.choose\(/.test(oc) && /window\.confirm\(/.test(oc), true);
check('B6 no single draft slot is written any more', /store\.set\('sm-draft'/.test(app) || /removeItem\('sm-draft'\)/.test(app.replace(/function adoptOldDraft[\s\S]*?\n  \}/, '')), false);
check('B6 attached files are kept in IndexedDB', /SMDrafts\.filesKey\(/.test(app) && /idbPut\(/.test(app) && /idbGet\(/.test(app), true);
check('B6 sending removes only that draft', /dropDraft\(me\.key\)/.test(app), true);
check('B6 discarding removes only that draft', /dropDraft\(comp\.key\)/.test(app), true);
check('B6 closing says when files could not be kept', /not its attached files/.test(app), true);
const html = fs.readFileSync(__dirname + '/../app/index.html', 'utf8'), sw = fs.readFileSync(__dirname + '/../app/sw.js', 'utf8');
check('B6 index.html loads drafts.js before app.js', html.indexOf('src="drafts.js"') > 0 && html.indexOf('src="drafts.js"') < html.indexOf('src="app.js"'), true);
check('B6 the service worker caches drafts.js', /'drafts\.js'/.test(sw), true);

console.log(`${passed}/${total} draft tests passed`);
process.exit(passed === total ? 0 : 1);
