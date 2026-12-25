// Search by meaning vs by words (Phase 3). Ranks the 210 synthetic emails for every question three ways:
//   words   - the app's search today (app/assistant.js)
//   meaning - an embedding model: the emails whose meaning is closest to the question
//   both    - the two lists merged (reciprocal rank fusion)
// and scores each like eval/run.js: is a right email in the top 5? Models are downloaded once into eval/.models
// (not committed; a development tool only, the app never loads them). It needs a library that is not installed by
// default (it is large):  npm install --no-save @huggingface/transformers@4.3.2   then   node eval/meaning.js [--final]
const fs = require('fs'), path = require('path');
const P = require('./pipeline.js');
const Assist = require('../app/assistant.js');

const MODELS = [
  { id: 'Xenova/all-MiniLM-L6-v2', note: 'English, 22 MB (int8)', q: '', d: '' },
  { id: 'Xenova/multilingual-e5-small', note: 'about 100 languages, 113 MB (int8)', q: 'query: ', d: 'passage: ' }
];
const NOW = new Date('2027-01-12T09:00:00+05:30');
const args = process.argv.slice(2), SET = args.includes('--final') ? 'held' : args.includes('--all') ? 'all' : 'dev';
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const emails = read('emails.jsonl'), questions = read('questions.jsonl').filter((q) => !q.no_answer && (SET === 'all' || q.split === SET));
const mailbox = emails.map((e) => { const s = P.sortEmail(e); return P.appMail(e, s.section, P.deadlineFor(e, s.section)); });
const card = (m) => { try { return m.card ? JSON.parse(m.card) : null; } catch (e) { return null; } };
const docText = (m) => (m.subject + '. ' + String(m.body || m.snippet || '').replace(/\s+/g, ' ')).slice(0, 1200);

function fuse(lists, k) { // reciprocal rank fusion: 1 / (60 + rank), summed
  const score = {};
  lists.forEach((l) => l.forEach((id, i) => { score[id] = (score[id] || 0) + 1 / (60 + i); }));
  return Object.keys(score).sort((a, b) => score[b] - score[a]).slice(0, k);
}
function top5(list, q) { return list.slice(0, 5).some((id) => q.emails.includes(id)); }

(async () => {
  const { pipeline, env } = await import('@huggingface/transformers');
  env.cacheDir = path.join(__dirname, '.models');
  const words = questions.map((q) => Assist.search(q.q, mailbox, { now: NOW.getTime(), card }).map((m) => m.id));
  const out = { set: SET, questions: questions.length, words: questions.filter((q, i) => top5(words[i], q)).length, models: [] };
  for (const M of MODELS) {
    const t0 = Date.now();
    const embed = await pipeline('feature-extraction', M.id, { dtype: 'q8' });
    const loadMs = Date.now() - t0;
    const vec = async (texts) => (await embed(texts, { pooling: 'mean', normalize: true })).tolist();
    const t1 = Date.now();
    const docs = [];
    for (let i = 0; i < mailbox.length; i += 16) docs.push(...await vec(mailbox.slice(i, i + 16).map((m) => M.d + docText(m))));
    const perEmail = (Date.now() - t1) / mailbox.length;
    const qv = await vec(questions.map((q) => M.q + q.q));
    const ids = mailbox.map((m) => m.id);
    let meaning = 0, both = 0;
    const misses = { meaning: [], both: [] };
    questions.forEach((q, i) => {
      const ranked = docs.map((d, j) => [ids[j], d.reduce((s, x, k) => s + x * qv[i][k], 0)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      if (top5(ranked, q)) meaning++; else misses.meaning.push(q.id);
      if (top5(fuse([words[i], ranked.slice(0, 12)], 12), q)) both++; else misses.both.push(q.id);
    });
    out.models.push({ model: M.id, note: M.note, meaning, both, loadSeconds: +(loadMs / 1000).toFixed(1), msPerEmail: +perEmail.toFixed(1), misses });
  }
  if (args.includes('--json')) { console.log(JSON.stringify(out, null, 2)); return; }
  console.log('### Search by words, by meaning and both (' + ({ dev: 'development', held: 'held back', all: 'all' })[SET] + ', ' + out.questions + ' questions with an answer)');
  console.log('| Search | Right email in the top 5 | Model download | Time per email (this laptop) |');
  console.log('|---|---|---|---|');
  console.log('| Words (today) | ' + out.words + '/' + out.questions + ' | none | 0.02 ms |');
  out.models.forEach((m) => {
    console.log('| Meaning: ' + m.model + ' | ' + m.meaning + '/' + out.questions + ' | ' + m.note + ' | ' + m.msPerEmail + ' ms |');
    console.log('| Both: words + ' + m.model + ' | ' + m.both + '/' + out.questions + ' | ' + m.note + ' | ' + m.msPerEmail + ' ms |');
  });
})().catch((e) => { console.error(e); process.exit(1); });
