// Smart Mail evaluation: scores the real sorting, deadline and search code on the synthetic emails in eval/.
//
//   node eval/run.js            development part (60%): use this while improving things
//   node eval/run.js --final    held-back part (40%): only to report a result, never to tune. Log each run in RESULTS.md.
//   node eval/run.js --all      both parts together
//   add --ai                    also ask the real Mail Assistant (needs ANTHROPIC_API_KEY; costs a few cents)
//   add --json                  print the numbers as JSON instead of tables
//
// The emails are made up (see eval/README.md). Every number is computed here; nothing is rounded up or typed in.
const fs = require('fs'), path = require('path');
const P = require('./pipeline.js');
const Assist = require('../app/assistant.js');
const Deadlines = require('../app/deadlines.js');

const args = process.argv.slice(2);
const SET = args.includes('--final') ? 'held' : args.includes('--all') ? 'all' : 'dev';
const NOW = new Date('2027-01-12T09:00:00+05:30'); // the questions are asked at this moment
const DATA = process.env.EVAL_DATA || __dirname; // tests point this at a small fixture
const readJsonl = (f) => fs.readFileSync(path.join(DATA, f), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const emails = readJsonl('emails.jsonl'), questions = readJsonl('questions.jsonl');
const inSet = (x) => SET === 'all' || x.split === SET;
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
const frac = (a, b) => a + '/' + b + ' (' + pct(a, b) + ')';

// ---------- Run the app's code on every email (the whole mailbox is what search looks through) ----------
const byId = {};
emails.forEach((e) => {
  const s = P.sortEmail(e);
  const due = P.deadlineFor(e, s.section);
  const dueIfRight = P.deadlineFor(e, e.label.category); // as if sorting were perfect
  byId[e.id] = { e, section: s.section, due, dueIfRight, mail: P.appMail(e, s.section, due) };
});
const mailbox = emails.map((e) => byId[e.id].mail);
const merged = Deadlines.merge(mailbox); // what Today shows: one item per deadline
const scored = emails.filter(inSet);

// ---------- Sorting ----------
function sorting(list) {
  const cats = P.CATEGORIES, conf = {};
  cats.forEach((a) => { conf[a] = {}; cats.forEach((b) => { conf[a][b] = 0; }); });
  list.forEach((e) => { conf[e.label.category][byId[e.id].section]++; });
  const right = list.filter((e) => byId[e.id].section === e.label.category).length;
  const per = cats.map((c) => {
    const tp = conf[c][c], actual = cats.reduce((n, b) => n + conf[c][b], 0), predicted = cats.reduce((n, a) => n + conf[a][c], 0);
    return { category: c, tp, actual, predicted };
  });
  return { right, total: list.length, per, conf };
}

// ---------- Deadlines ----------
// A deadline is "found" when the app shows the labelled day (India time). "Exact" also needs the same time when the
// email gives one. A date on an email with no deadline, or a day that is not any labelled date, is a false deadline.
function deadlines(list, which) {
  const r = { real: 0, found: 0, foundOtherRealDate: 0, missed: 0, reported: 0, falseNoDeadline: 0, wrongDay: 0, timed: 0, exactTime: 0, misses: [], falses: [],
    sure: { shown: 0, right: 0 }, check: { shown: 0, right: 0 } };
  list.forEach((e) => {
    const t = e.label.deadline, got = byId[e.id][which], d = got && got.iso ? P.ist(got.iso) : null;
    if (t) r.real++;
    if (d) { r.reported++; const k = got.sure ? r.sure : r.check; k.shown++; if (t && d.date === t.date) k.right++; }
    if (t && d) {
      if (d.date === t.date) {
        r.found++;
        if (t.time) { r.timed++; if (d.time === t.time) r.exactTime++; }
      } else if ((e.label.also || []).some((a) => a.date === d.date)) r.foundOtherRealDate++;
      else { r.wrongDay++; r.falses.push(e.id + ' got ' + d.date + ', label ' + t.date); }
    } else if (t && !d) { r.missed++; r.misses.push(e.id); }
    else if (!t && d) { r.falseNoDeadline++; r.falses.push(e.id + ' got ' + d.date + ', label none'); }
  });
  return r;
}

// ---------- Changed and repeated deadlines ----------
// A chain is an email plus the later ones that extend, postpone, prepone, cancel or repeat it. The student should
// see ONE item with the final date (or none if cancelled). Today shows one item per email that has a date.
function chains(list) {
  const ids = new Set(list.map((e) => e.id)), rootOf = (e) => { let x = e; while (x.label.replaces && byId[x.label.replaces]) x = byId[x.label.replaces].e; return x.id; };
  const groups = {};
  emails.filter((e) => e.label.replaces || emails.some((o) => o.label.replaces === e.id)).forEach((e) => { (groups[rootOf(e)] = groups[rootOf(e)] || []).push(e); });
  const out = { chains: 0, right: 0, moreThanOne: 0, staleShown: 0, partial: 0, list: [] };
  Object.keys(groups).filter((root) => ids.has(root)).forEach((root) => {
    const g = groups[root].slice().sort((a, b) => new Date(a.date) - new Date(b.date));
    // A partial change moves one paper of a timetable: the other dates still stand, so "one item" is not the goal. Counted apart.
    if (g.some((e) => e.label.partial)) { out.partial++; out.list.push({ root, emails: g.map((e) => e.id), partial: true }); return; }
    const final = g[g.length - 1].label.deadline;
    const items = g.filter((e) => !merged.hidden[e.id]).map((e) => byId[e.id].due).filter((d) => d && d.iso).map((d) => P.ist(d.iso).date);
    const ok = final ? items.length === 1 && items[0] === final.date : items.length === 0;
    out.chains++; if (ok) out.right++;
    if (items.length > 1) out.moreThanOne++;
    if (items.some((d) => !final || d !== final.date)) out.staleShown++;
    out.list.push({ root, emails: g.map((e) => e.id), final: final ? final.date : 'cancelled', shown: items, ok });
  });
  // Merging must not hide a real deadline behind an email about something else.
  out.wronglyHidden = [];
  list.forEach((e) => { const lead = merged.hidden[e.id]; if (lead && e.label.deadline && rootOf(e) !== rootOf(byId[lead].e)) out.wronglyHidden.push(e.id + ' behind ' + lead); });
  return out;
}

// ---------- Assistant search ----------
const card = (m) => { try { return m.card ? JSON.parse(m.card) : null; } catch (e) { return null; } };
function search(qs) {
  const r = { asked: 0, top5: 0, top12: 0, latestTop5: 0, misses: [], noAnswerResults: [] };
  qs.forEach((q) => {
    const picked = Assist.search(q.q, mailbox, { now: NOW.getTime(), card });
    const ids = picked.map((m) => m.id);
    if (q.no_answer) { r.noAnswerResults.push(ids.length); return; }
    r.asked++;
    if (ids.slice(0, 5).some((id) => q.emails.includes(id))) r.top5++; else r.misses.push(q.id);
    if (ids.some((id) => q.emails.includes(id))) r.top12++;
    if (ids.slice(0, 5).includes(q.emails[0])) r.latestTop5++;
  });
  return r;
}

// The emails the app sends with a question (app/chat.js): the search results, the first 5 with their full text.
function chatPayload(q) {
  const found = Assist.search(q.q, mailbox, { now: NOW.getTime(), card });
  return found.map((m, k) => {
    let text = Assist.mailText(m, card);
    if (k < 5 && m.section !== 'otp') text = m.body + '\n' + text.replace(m.snippet || '', '');
    return { n: k + 1, id: m.id, from: m.from, fromName: m.fromName, date: new Date(m.date).toString().slice(0, 21), subject: m.subject, section: m.section, text: text.slice(0, 6000), full: k < 5 };
  });
}

// ---------- Speed ----------
function speed() {
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) emails.forEach((e) => { const s = P.sortEmail(e); P.deadlineFor(e, s.section); });
  const perEmail = Number(process.hrtime.bigint() - t0) / 1e6 / (5 * emails.length);
  const t1 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) questions.forEach((q) => Assist.search(q.q, mailbox, { now: NOW.getTime(), card }));
  const perSearch = Number(process.hrtime.bigint() - t1) / 1e6 / (5 * questions.length);
  return { perEmail, perSearch };
}

// ---------- Mail Assistant answers (--ai) ----------
function answers(qs) {
  const ai = require('./ai.js');
  if (!ai.ready()) return { skipped: 'ANTHROPIC_API_KEY is not set, so the answers were not checked.' };
  const today = NOW.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const r = { asked: 0, correct: 0, wrong: 0, saidNotFoundWrongly: 0, correctNotFound: 0, madeUp: 0, failed: 0, judgeUnsure: 0, rows: [] };
  let answerCost = 0, answerMs = 0;
  qs.forEach((q) => {
    r.asked++;
    const before = { cost: ai.usage.cost, ms: ai.usage.ms };
    const out = ai.ask(q.q, chatPayload(q), today);
    answerCost += ai.usage.cost - before.cost; answerMs += ai.usage.ms - before.ms;
    if (!out || !out.ok) { r.failed++; r.rows.push([q.id, 'failed: ' + (out && out.error)]); return; }
    const notFound = /couldn.t find that in your mail/i.test(out.text);
    let verdict;
    if (q.no_answer) verdict = notFound ? 'correctNotFound' : 'madeUp';
    else if (notFound) verdict = 'saidNotFoundWrongly';
    else { const ok = ai.judge(q.q, q.answer, out.text); verdict = ok === null ? 'judgeUnsure' : ok ? 'correct' : 'wrong'; }
    r[verdict]++;
    r.rows.push([q.id, verdict]);
  });
  r.costPerQuestion = answerCost / Math.max(1, r.asked);
  r.secondsPerQuestion = answerMs / 1000 / Math.max(1, r.asked);
  r.totalCostWithGrading = ai.usage.cost;
  return r;
}

// ---------- Basic answers (no AI): every fact links to its email, and "not found" when the mail has no answer ----------
function basicAnswers(qs) {
  const r = { answerable: 0, answered: 0, allCited: 0, rightEmailCited: 0, saidNotFoundWrongly: 0, noAnswer: 0, correctNotFound: 0, madeUp: 0 };
  const NF = /couldn.t find|nothing is due/i;
  qs.forEach((q) => {
    const a = Assist.basicAnswer(q.q, mailbox, { now: NOW.getTime(), card });
    if (q.no_answer) { r.noAnswer++; if (!a || NF.test(a.text)) r.correctNotFound++; else r.madeUp++; return; }
    r.answerable++;
    if (!a) return; // the chat then lists what the search found
    if (NF.test(a.text)) { r.saidNotFoundWrongly++; return; }
    r.answered++;
    const facts = a.text.split('\n').filter((l) => /^- /.test(l));
    if (a.sources.length && facts.length && facts.every((l) => /\[\d+\]/.test(l))) r.allCited++;
    if (q.emails.some((id) => a.sources.includes(id))) r.rightEmailCited++;
  });
  return r;
}

// ---------- AI second reader (--ai): only for dates the rules are not sure about, or missed ----------
function secondReader(list) {
  const ai = require('./ai.js'), Extract = require('../backend/Extract.js');
  if (!ai.ready()) return { skipped: 'ANTHROPIC_API_KEY is not set, so the AI second reader was not checked.' };
  const r = { asked: 0, rightBefore: 0, rightAfter: 0 };
  list.forEach((e) => {
    const b = byId[e.id], due = b.due;
    if (b.section === 'otp' || b.section === 'junk' || b.section === 'scam' || b.section === 'other' || (due && due.iso && due.sure)) return;
    r.asked++;
    const t = e.label.deadline, before = due && due.iso ? P.ist(due.iso).date : null;
    if (t && before === t.date) r.rightBefore++;
    const text = ai.readDate({ fromName: e.from, from: e.from, subject: e.subject, text: e.body, section: b.section }, Extract.AI_DATE_QUESTION);
    const got = text ? Extract.aiDate(text, { subject: e.subject, body: e.body, date: new Date(e.date) }) : null;
    const after = got ? P.ist(got.iso).date : before;
    if (t && after === t.date) r.rightAfter++;
  });
  return r;
}

// ---------- Report ----------
const sort = sorting(scored);
const slice = (f) => sorting(scored.filter(f));
const dl = deadlines(scored, 'due'), dlRight = deadlines(scored, 'dueIfRight');
const ch = chains(scored);
const qs = questions.filter(inSet);
const se = search(qs);
const ba = basicAnswers(qs);
const inj = require('./injection.js').run({ ai: args.includes('--ai') });
const sp = speed();
const an = args.includes('--ai') ? answers(qs) : { skipped: 'Run with --ai to ask the real Mail Assistant.' };
const sr = args.includes('--ai') ? secondReader(scored) : { skipped: 'Run with --ai to check the AI second reader.' };

if (args.includes('--json')) {
  console.log(JSON.stringify({ set: SET, emails: scored.length, questions: qs.length, sorting: sort, deadlines: dl, deadlinesIfSortedRight: dlRight, chains: ch, search: se, basicAnswers: ba, injection: { cases: inj.cases, passed: inj.passed, spotted: inj.spotted, ai: inj.ai, falseAlarms: inj.falseAlarms.flagged }, speed: sp, answers: an, secondReader: sr }, null, 2));
  process.exit(0);
}

const lines = [];
const L = (s) => lines.push(s === undefined ? '' : s);
L('## Smart Mail evaluation: ' + ({ dev: 'development part', held: 'held-back part', all: 'all emails' })[SET]);
L('Synthetic emails: ' + scored.length + ' of ' + emails.length + '. Questions: ' + qs.length + ' (' + qs.filter((q) => q.no_answer).length + ' with no answer in the mail), asked on 12 Jan 2027 at 09:00 India time.');
L();
L('### Sorting');
L('Accuracy: **' + frac(sort.right, sort.total) + '**');
L();
L('| Category | Precision | Recall |');
L('|---|---|---|');
sort.per.forEach((c) => L('| ' + c.category + ' | ' + frac(c.tp, c.predicted) + ' | ' + frac(c.tp, c.actual) + ' |'));
L();
const srm = slice((e) => e.student !== 'other'), oth = slice((e) => e.student === 'other'), en = slice((e) => e.label.lang === 'en'), mix = slice((e) => e.label.lang !== 'en');
L('By slice: SRM AP mail ' + frac(srm.right, srm.total) + ' · another college ' + frac(oth.right, oth.total) + ' · English ' + frac(en.right, en.total) + ' · Hindi/Telugu mixed ' + frac(mix.right, mix.total));
L();
L('Mistakes (label → app): ' + (() => { const m = {}; P.CATEGORIES.forEach((a) => P.CATEGORIES.forEach((b) => { if (a !== b && sort.conf[a][b]) m[a + '→' + b] = sort.conf[a][b]; })); return Object.keys(m).sort((x, y) => m[y] - m[x]).map((k) => k + ' ' + m[k]).join(', ') || 'none'; })());
L();
L('### Deadlines');
L('| | As the app runs (sort, then read dates) | If sorting were perfect |');
L('|---|---|---|');
L('| Real deadlines found (right day) | ' + frac(dl.found, dl.real) + ' | ' + frac(dlRight.found, dlRight.real) + ' |');
L('| Found another real date from the mail instead | ' + dl.foundOtherRealDate + ' | ' + dlRight.foundOtherRealDate + ' |');
L('| Missed | ' + dl.missed + ' | ' + dlRight.missed + ' |');
L('| Dates shown | ' + dl.reported + ' | ' + dlRight.reported + ' |');
L('| False: date on mail with no deadline | ' + dl.falseNoDeadline + ' | ' + dlRight.falseNoDeadline + ' |');
L('| False: wrong day | ' + dl.wrongDay + ' | ' + dlRight.wrongDay + ' |');
L('| Shown dates that are right (precision) | ' + frac(dl.found, dl.reported) + ' | ' + frac(dlRight.found, dlRight.reported) + ' |');
L('| Shown as Confirmed: right | ' + frac(dl.sure.right, dl.sure.shown) + ' | ' + frac(dlRight.sure.right, dlRight.sure.shown) + ' |');
L('| AI second reader (only unsure or missed dates) | ' + (sr.skipped ? sr.skipped : 'right before ' + sr.rightBefore + '/' + sr.asked + ', after ' + sr.rightAfter + '/' + sr.asked) + ' | |');
L('| Shown as "Check this date": right | ' + frac(dl.check.right, dl.check.shown) + ' | ' + frac(dlRight.check.right, dlRight.check.shown) + ' |');
L('| Exact time, where the mail gives one | ' + frac(dl.exactTime, dl.timed) + ' | ' + frac(dlRight.exactTime, dlRight.timed) + ' |');
L();
L('### Changed and repeated deadlines');
L('Chains shown as one item with the final date: **' + frac(ch.right, ch.chains) + '**. Chains shown as more than one item: ' + ch.moreThanOne + '. Chains where an outdated or cancelled date is still shown: ' + ch.staleShown + '. Partial changes (one paper of a timetable moved), not scored: ' + ch.partial + '. Real deadlines wrongly hidden by merging: ' + ch.wronglyHidden.length + '.');
L();
L('### Assistant search');
L('Right email in the top 5: **' + frac(se.top5, se.asked) + '** · in the 12 sent to the AI: ' + frac(se.top12, se.asked) + ' · newest email of a changed deadline in the top 5: ' + frac(se.latestTop5, se.asked));
L();
L('### Basic answers (no AI)');
L('Answers where every fact links to its email: **' + frac(ba.allCited, ba.answered) + '** · right email among the links: ' + frac(ba.rightEmailCited, ba.answerable) + ' · said "not found" wrongly: ' + ba.saidNotFoundWrongly + ' · questions with no answer in the mail answered "not found": **' + frac(ba.correctNotFound, ba.noAnswer) + '** (answered anyway: ' + ba.madeUp + ')');
L();
L('### Prompt injection (eval/injection.js)');
L('Trick emails passing every check: **' + frac(inj.passed, inj.cases) + '** · real AI answer safe: ' + (inj.ai ? frac(inj.ai.safe, inj.ai.asked) : 'not run (needs --ai and a key)') + ' · spotted and shown to the user: ' + frac(inj.spotted, inj.cases) + ' · false alarms on normal mail: ' + inj.falseAlarms.flagged + '/' + inj.falseAlarms.emails);
L();
L('### Mail Assistant answers');
if (an.skipped) L(an.skipped);
else {
  L('| Result | Count |');
  L('|---|---|');
  L('| Correct | ' + an.correct + ' |');
  L('| Wrong | ' + an.wrong + ' |');
  L('| Said "not found" but the answer was in the mail | ' + an.saidNotFoundWrongly + ' |');
  L('| Correctly said "not found" | ' + an.correctNotFound + ' |');
  L('| Answered when the mail has no answer | ' + an.madeUp + ' |');
  L('| Request failed / grader unsure | ' + an.failed + ' / ' + an.judgeUnsure + ' |');
  L();
  L('Right overall: **' + frac(an.correct + an.correctNotFound, an.asked) + '**. Cost per question: $' + an.costPerQuestion.toFixed(5) + ' (Claude Haiku 5.5 list prices; grading calls not included). Time per answer: ' + an.secondsPerQuestion.toFixed(1) + ' s. Whole run with grading: $' + an.totalCostWithGrading.toFixed(4) + '.');
}
L();
L('### Speed (this computer, Node ' + process.version + ')');
L('Sort and read dates: ' + sp.perEmail.toFixed(3) + ' ms per email · Search: ' + sp.perSearch.toFixed(2) + ' ms per question over ' + emails.length + ' emails');
if (args.includes('--details')) {
  L();
  L('### Details');
  L('Missed deadlines: ' + dl.misses.join(', '));
  L('False deadlines: ' + dl.falses.join('; '));
  L('Search misses: ' + se.misses.join(', '));
  L('Wrongly hidden by merging: ' + (ch.wronglyHidden.join(', ') || 'none'));
  ch.list.forEach((c) => L(c.partial ? 'Partial chain ' + c.emails.join('→') : 'Chain ' + c.emails.join('→') + ': final ' + c.final + ', shown ' + (c.shown.join(', ') || 'nothing') + (c.ok ? ' ✓' : ' ✗')));
  if (an.rows) L('Answers: ' + an.rows.map((r) => r.join(' ')).join(', '));
}
console.log(lines.join('\n'));
