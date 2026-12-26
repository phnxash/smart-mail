// The public case study (app/case-study.html) must only show numbers that are in eval/RESULTS.md.
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const page = read('app/case-study.html'), results = read('eval/RESULTS.md');
// The scores: section 4 (the table), and section 6, where scores are quoted again.
const scored = (page.slice(page.indexOf('<h2>4.'), page.indexOf('<h2>5.')) + page.slice(page.indexOf('<h2>6.'), page.indexOf('<h2>7.')))
  .replace(/<[^>]+>/g, ' ').replace(/split 60% for development and 40% held back/, '');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + e.message); } }

t('every "a/b" score on the page is in RESULTS.md', () => {
  const scores = [...new Set(scored.match(/\b\d{1,3}\/\d{1,3}\b/g))];
  assert.ok(scores.length >= 10, 'expected the score table');
  const missing = scores.filter((s) => results.indexOf(s) < 0 && s !== '22/22' && s !== '0/22');
  assert.deepStrictEqual(missing, []);
  assert.ok(/0\/22/.test(results) && /22\/22/.test(results));
});
t('every percentage on the page is in RESULTS.md', () => {
  const pcts = [...new Set(scored.match(/\b\d{1,3}(\.\d)?%/g))];
  const missing = pcts.filter((p) => results.indexOf(p) < 0 && results.indexOf('(' + p) < 0);
  assert.deepStrictEqual(missing, []);
});
t('it says the emails are made up, and links the test version', () => {
  assert.ok(/made-up but realistic student emails/.test(page) && /never real people/.test(page));
  assert.ok(/href="\.\/#tester"/.test(page));
});
t('no scripts and no outside files (it must load under the strict security policy)', () => {
  assert.ok(!/<script/i.test(page)); assert.ok(!/(src|href)="https?:/i.test(page));
});
t('the page is kept for offline use', () => { assert.ok(/'case-study\.html'/.test(read('app/sw.js'))); });

console.log(passed + '/' + total + ' case study tests passed');
if (passed !== total) process.exit(1);
