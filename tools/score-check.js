// Runs the evaluation on both parts (development and held back) and compares the scores with eval/baseline.json.
// It fails if any score drops by more than 2 points, or if any trick-email test fails. CI runs it on every push.
//   node tools/score-check.js            check
//   node tools/score-check.js --update   save today's scores as the new baseline (only after a real improvement)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FILE = path.join(__dirname, '..', 'eval', 'baseline.json');
const ALLOWED_DROP = 2; // points (percentage points)

function pct(a, b) { return b ? Math.round((1000 * a) / b) / 10 : 0; }
// The numbers we promise not to lose. Each one is "higher is better", in percent.
function scores(r) {
  return {
    sorting: pct(r.sorting.right, r.sorting.total),
    deadlinesFound: pct(r.deadlines.found, r.deadlines.real),
    deadlinePrecision: pct(r.deadlines.found, r.deadlines.reported),
    exactTime: pct(r.deadlines.exactTime, r.deadlines.timed),
    changeChains: pct(r.chains.right, r.chains.chains),
    searchTop5: pct(r.search.top5, r.search.asked),
    answersCited: pct(r.basicAnswers.allCited, r.basicAnswers.answered),
    notFoundRight: pct(r.basicAnswers.correctNotFound, r.basicAnswers.noAnswer),
    injection: pct(r.injection.passed, r.injection.cases)
  };
}
function run(set) {
  const args = [path.join(__dirname, '..', 'eval', 'run.js'), '--json'].concat(set === 'final' ? ['--final'] : []);
  return scores(JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 64 << 20 })));
}

const now = { dev: run('dev'), final: run('final') };
if (process.argv.includes('--update')) {
  fs.writeFileSync(FILE, JSON.stringify(now, null, 2) + '\n');
  console.log('Saved the new baseline to eval/baseline.json');
  process.exit(0);
}
const base = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const bad = [];
console.log('score               set     baseline   now');
for (const set of ['dev', 'final']) {
  for (const k of Object.keys(base[set])) {
    const b = base[set][k], n = now[set][k];
    const drop = n == null ? Infinity : b - n;
    const flag = drop > ALLOWED_DROP ? '  DROPPED' : '';
    console.log(k.padEnd(20) + set.padEnd(8) + String(b).padStart(8) + String(n).padStart(8) + flag);
    if (flag) bad.push(set + ' ' + k + ' fell from ' + b + ' to ' + n);
  }
  if (now[set].injection !== 100) bad.push(set + ': a trick-email test failed (' + now[set].injection + '%)');
}
if (bad.length) { console.log('\nFAIL\n' + bad.join('\n')); process.exit(1); }
console.log('\nAll scores are within ' + ALLOWED_DROP + ' points of the baseline, and every trick-email test passes.');
