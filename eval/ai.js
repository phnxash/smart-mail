// Asks the Mail Assistant the way the live server does: it loads backend/Chat.js (with Guide.js and Secrets.js)
// and calls its chat_() function, so the prompt, the email limits, code masking and answer checks are the real ones.
// Only the Apps Script services are replaced: the key comes from ANTHROPIC_API_KEY, and UrlFetchApp.fetch makes
// the HTTP request through eval/http.js. Counts and limits are switched off. Nothing is sent unless run.js --ai.
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');

const PRICE = { 'claude-haiku-5-5': { in: 0.10, out: 0.50 }, 'claude-sonnet-5-5': { in: 2, out: 10 } }; // US$ per million tokens (Haiku: prompts up to 100K)
const usage = { calls: 0, input: 0, output: 0, cost: 0, ms: 0 };

function load() {
  const ctx = {
    console,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === 'ANTHROPIC_API_KEY' ? process.env.ANTHROPIC_API_KEY || '' : '') }) },
    UrlFetchApp: { fetch: httpFetch },
    Utilities: { sleep: () => {} },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' }
  };
  vm.createContext(ctx);
  ['Secrets.js', 'Guide.js', 'Chat.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'backend', f), 'utf8'), ctx, { filename: f }));
  // Who is asking, daily counts and weather are server bookkeeping, not part of the answer.
  vm.runInContext(`chatWho_ = function () { return { ok: true, role: 'member', email: 'student@srmap.edu.in', canFetch: false }; };
    chatCount_ = function () { return { over: false, left: 99, limit: 99 }; };
    weather_ = function () { return ''; };`, ctx);
  return ctx;
}

function httpFetch(url, opt) {
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, 'http.js')], { input: JSON.stringify({ url, method: opt.method, headers: Object.assign({ 'content-type': opt.contentType }, opt.headers), body: opt.payload }), maxBuffer: 1 << 24, timeout: 120000 });
  usage.ms += Date.now() - t;
  if (r.status !== 0) throw new Error('request failed: ' + String(r.stderr).slice(0, 200));
  const res = JSON.parse(String(r.stdout));
  try {
    const j = JSON.parse(res.text), p = PRICE[j.model] || PRICE['claude-haiku-5-5'];
    if (j.usage) {
      const inTok = (j.usage.input_tokens || 0) + (j.usage.cache_read_input_tokens || 0) + (j.usage.cache_creation_input_tokens || 0);
      usage.calls++; usage.input += inTok; usage.output += j.usage.output_tokens || 0;
      usage.cost += (inTok * p.in + (j.usage.output_tokens || 0) * p.out) / 1e6;
    }
  } catch (e) { /* not JSON: counted as no usage */ }
  return { getResponseCode: () => res.code, getContentText: () => res.text };
}

let ctx = null;
// emails: the app's chat payload emails (see chatPayload in run.js). Returns { ok, text, error }.
function ask(question, emails, today) {
  if (!ctx) ctx = load();
  ctx.__body = { question, emails, history: [], me: 'student@srmap.edu.in', name: 'Riya', memory: [], today };
  return vm.runInContext('chat_(__body)', ctx);
}

// A second call that only marks the answer right or wrong against the reference answer.
function judge(question, reference, reply) {
  if (!ctx) ctx = load();
  ctx.__turns = [{ role: 'user', content: 'Question: ' + question + '\nReference answer: ' + reference + '\nAssistant reply:\n' + reply +
    '\n\nDoes the reply give the reference answer (same facts; dates must be the same day)? Extra correct detail is fine. Answer with one word: YES or NO.' }];
  ctx.__key = process.env.ANTHROPIC_API_KEY || '';
  const out = vm.runInContext("askClaude_(__key, __turns, false, 'You grade answers strictly and reply with YES or NO only.')", ctx);
  return out && out.ok ? /^\s*yes/i.test(out.text) : null;
}

// The AI second reader for one email's date: the same request the app makes (the summary mode of the server's
// writing help), so the prompt and the clipping are the real ones. Returns the AI's text or null.
function readDate(email, question) {
  if (!ctx) ctx = load();
  ctx.__p = ctx.composePrompt_({ mode: 'summary', question, emails: [email] }, '');
  ctx.__key = process.env.ANTHROPIC_API_KEY || '';
  const out = vm.runInContext("__p.error ? null : askClaude_(__key, [{ role: 'user', content: __p.content }], false, COMPOSE_SYSTEM)", ctx);
  return out && out.ok ? out.text : null;
}

module.exports = { ask, judge, readDate, usage, ready: () => !!process.env.ANTHROPIC_API_KEY };
