// The evaluation (eval/run.js) and its dataset. Run with:  node tests/eval.test.js
// Checks the scorer on a small fixture (including the --ai path with a canned answer, no network), and checks the
// real dataset's shape: enough emails and questions, a fixed 60/40 split, chains kept in one part, and no real mail.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const root = path.join(__dirname, '..');
const run = (args, env) => execFileSync(process.execPath, [path.join(root, 'eval', 'run.js')].concat(args), { env: Object.assign({}, process.env, { EVAL_DATA: path.join(__dirname, 'fixtures', 'eval') }, env || {}), encoding: 'utf8' });

t('the scorer counts sorting, deadlines and a changed deadline on the fixture', () => {
  const r = JSON.parse(run(['--json']));
  assert.strictEqual(r.set, 'dev');
  assert.strictEqual(r.emails, 3, 'only the development part by default');
  assert.strictEqual(r.sorting.right, 3);
  assert.strictEqual(r.deadlines.real, 2);
  assert.strictEqual(r.deadlines.found, 2, 'both fee dates are found');
  assert.strictEqual(r.chains.chains, 1);
  assert.strictEqual(r.chains.right, 1, 'the extension replaces the first date: one item, the new date');
  assert.strictEqual(r.chains.moreThanOne, 0);
  assert.strictEqual(r.chains.wronglyHidden.length, 0);
  assert.strictEqual(r.search.top5, 1);
});
t('--final scores only the held-back part', () => {
  const r = JSON.parse(run(['--final', '--json']));
  assert.strictEqual(r.set, 'held');
  assert.strictEqual(r.emails, 1);
});
t('--ai runs the server chat code and the grader (canned answers, no network)', () => {
  const r = JSON.parse(run(['--ai', '--json'], { EVAL_MOCK: '1', ANTHROPIC_API_KEY: 'test-not-a-key' }));
  assert.strictEqual(r.answers.asked, 2);
  assert.strictEqual(r.answers.correct, 1);
  assert.ok(r.answers.costPerQuestion > 0, 'cost comes from the token counts');
});
t('--ai without a key says it was skipped and invents nothing', () => {
  const r = JSON.parse(run(['--ai', '--json'], { ANTHROPIC_API_KEY: '' }));
  assert.ok(/not set/.test(r.answers.skipped));
});

const dataFile = path.join(root, 'eval', 'emails.jsonl');
const read = (f) => fs.readFileSync(path.join(root, 'eval', f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
if (fs.existsSync(dataFile)) {
  const emails = read('emails.jsonl'), qs = read('questions.jsonl'), ids = new Set(emails.map((e) => e.id));
  const CATS = ['academics', 'opportunities', 'personal', 'otp', 'other', 'junk'];
  t('at least 200 labelled emails, unique ids, valid labels', () => {
    assert.ok(emails.length >= 200, emails.length + ' emails');
    assert.strictEqual(ids.size, emails.length, 'unique ids');
    emails.forEach((e) => {
      assert.ok(CATS.includes(e.label.category), e.id + ' category');
      assert.ok(!isNaN(new Date(e.date)), e.id + ' date');
      if (e.label.deadline) assert.ok(/^\d{4}-\d\d-\d\d$/.test(e.label.deadline.date) && (e.label.deadline.time === null || /^\d\d:\d\d$/.test(e.label.deadline.time)), e.id + ' deadline');
      if (e.label.replaces) assert.ok(ids.has(e.label.replaces) && new Date(emails.find((x) => x.id === e.label.replaces).date) < new Date(e.date), e.id + ' replaces an earlier email');
      if (e.label.change === 'cancelled') assert.strictEqual(e.label.deadline, null, e.id + ' cancelled has no deadline');
    });
  });
  t('a fixed split close to 60/40, with every chain in one part', () => {
    const held = emails.filter((e) => e.split === 'held').length;
    assert.ok(emails.every((e) => e.split === 'dev' || e.split === 'held'));
    assert.ok(held / emails.length > 0.35 && held / emails.length < 0.45, held + ' held back');
    emails.filter((e) => e.label.replaces).forEach((e) => assert.strictEqual(e.split, emails.find((x) => x.id === e.label.replaces).split, e.id + ' same part as the email it replaces'));
  });
  t('at least 60 questions, at least 15 with no answer, and their emails exist', () => {
    assert.ok(qs.length >= 60, qs.length + ' questions');
    assert.ok(qs.filter((q) => q.no_answer).length >= 15);
    qs.forEach((q) => { assert.ok(q.no_answer ? q.emails.length === 0 : q.emails.length > 0 && q.emails.every((id) => ids.has(id)), q.id); assert.ok(q.split === 'dev' || q.split === 'held', q.id + ' split'); });
  });
  t('the dataset says it is synthetic and holds no real student addresses from the repo', () => {
    assert.ok(/synthetic/i.test(fs.readFileSync(path.join(root, 'eval', 'README.md'), 'utf8')));
    const all = fs.readFileSync(dataFile, 'utf8');
    assert.ok(!/ashishvegesna|ashishvegeshna|nirmalvarmaa|parthiv/i.test(all), 'no real people from this project');
  });
}

console.log(passed + '/' + total + ' eval checks passed');
process.exit(passed === total ? 0 : 1);
