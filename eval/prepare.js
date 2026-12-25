// Builds the evaluation files from the written parts in eval/raw/ and locks the 60/40 split. Run once:
//   node eval/prepare.js
// - eval/emails.jsonl and eval/questions.jsonl get a "split" field: "dev" (60%) or "held" (40%).
//   The split uses a fixed seed, is drawn per category, and keeps every chain of changed deadlines in one part.
//   Once written it is never drawn again: if emails.jsonl already has splits, they are kept.
// - eval/review.csv: one row per email for checking the labels (opens in Excel or Google Sheets). The emails listed
//   in eval/unsure.json (most unsure first) go to the top.
const fs = require('fs'), path = require('path');
const dir = __dirname, rawDir = path.join(dir, 'raw');
const readJsonl = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const writeJsonl = (f, rows) => fs.writeFileSync(path.join(dir, f), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

// A small seeded random generator (mulberry32), so the split is the same on every computer.
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(list, rand) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let emails, questions;
if (fs.existsSync(path.join(dir, 'emails.jsonl'))) {
  emails = readJsonl(path.join(dir, 'emails.jsonl'));
  questions = readJsonl(path.join(dir, 'questions.jsonl'));
} else {
  emails = fs.readdirSync(rawDir).filter((f) => /^emails-\d+\.jsonl$/.test(f)).sort((a, b) => parseInt(a.slice(7), 10) - parseInt(b.slice(7), 10)).flatMap((f) => readJsonl(path.join(rawDir, f)));
  questions = readJsonl(path.join(rawDir, 'questions.jsonl'));
}

if (!emails.every((e) => e.split)) {
  const rand = rng(20270112);
  const byId = Object.fromEntries(emails.map((e) => [e.id, e]));
  const rootOf = (e) => { let x = e; while (x.label.replaces && byId[x.label.replaces]) x = byId[x.label.replaces]; return x.id; };
  const units = {};
  emails.forEach((e) => { (units[rootOf(e)] = units[rootOf(e)] || []).push(e); });
  const strata = {};
  Object.keys(units).forEach((root) => { const c = byId[root].label.category; (strata[c] = strata[c] || []).push(units[root]); });
  Object.keys(strata).sort().forEach((c) => {
    const size = strata[c].reduce((n, u) => n + u.length, 0), want = Math.round(size * 0.4);
    let held = 0;
    shuffle(strata[c], rand).forEach((u) => {
      const part = held + u.length <= want + 1 && held < want ? 'held' : 'dev';
      if (part === 'held') held += u.length;
      u.forEach((e) => { e.split = part; });
    });
  });
  const qRand = rng(1201);
  [true, false].forEach((none) => {
    const list = shuffle(questions.filter((q) => !!q.no_answer === none), qRand), want = Math.round(list.length * 0.4);
    list.forEach((q, i) => { q.split = i < want ? 'held' : 'dev'; });
  });
}
// Field order: split right after id, so it is easy to see.
emails = emails.map((e) => Object.assign({ id: e.id, split: e.split }, e));
questions = questions.map((q) => Object.assign({ id: q.id, split: q.split }, q));
writeJsonl('emails.jsonl', emails);
writeJsonl('questions.jsonl', questions);

// ---------- review.csv ----------
const unsure = fs.existsSync(path.join(dir, 'unsure.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'unsure.json'), 'utf8')) : [];
const rank = Object.fromEntries(unsure.map((u, i) => [u.id, { n: i + 1, why: u.why }]));
const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const head = ['unsure_rank', 'why_unsure', 'id', 'split', 'category', 'deadline_date', 'deadline_time', 'other_dates', 'action', 'kind', 'replaces', 'change', 'lang', 'student', 'sent', 'from', 'subject', 'body', 'your_fix'];
const rows = emails.slice().sort((a, b) => (rank[a.id] ? rank[a.id].n : 1e9) - (rank[b.id] ? rank[b.id].n : 1e9) || (a.id < b.id ? -1 : 1)).map((e) => {
  const l = e.label, d = l.deadline;
  return [rank[e.id] ? rank[e.id].n : '', rank[e.id] ? rank[e.id].why : (l.unsure ? l.unsure_why : ''), e.id, e.split, l.category, d ? d.date : '', d && d.time ? d.time : '',
    (l.also || []).map((a) => a.date + (a.time ? ' ' + a.time : '')).join('; '), l.action, l.kind, l.replaces || '', l.change || '', l.lang, e.student, e.date, e.from, e.subject, e.body.replace(/\n+/g, ' / ').slice(0, 600), ''];
});
fs.writeFileSync(path.join(dir, 'review.csv'), '﻿' + [head].concat(rows).map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n');
const held = emails.filter((e) => e.split === 'held').length;
console.log('emails: ' + emails.length + ' (' + held + ' held back), questions: ' + questions.length + ' (' + questions.filter((q) => q.split === 'held').length + ' held back). Wrote emails.jsonl, questions.jsonl, review.csv.');
