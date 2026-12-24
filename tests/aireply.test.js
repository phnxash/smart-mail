// Tests for how the server reads AI replies: finished, cut-off, empty and refused answers. Run with:  node tests/aireply.test.js
// Nothing here talks to the internet: the fetch, cache and settings services are made up, and the key is fake.
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

let props = {};
let replies = [];
const sent = [];
function reply(code, body) { return { getResponseCode: () => code, getContentText: () => JSON.stringify(body), getHeaders: () => ({}) }; }
const ctx = {
  console,
  UrlFetchApp: {
    fetch(url, opt) {
      sent.push({ url, headers: (opt && opt.headers) || {}, body: opt && opt.payload ? JSON.parse(opt.payload) : null });
      const r = replies.shift();
      if (r instanceof Error) throw r;
      if (!r) throw new Error('no reply queued for ' + url);
      return r;
    }
  },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty() {} }) },
};
vm.createContext(ctx);
['Secrets.js', 'Guide.js', 'Chat.js'].forEach((f) => vm.runInContext(fs.readFileSync(__dirname + '/../backend/' + f, 'utf8'), ctx));
// A signed-in member with questions left today.
ctx.chatWho_ = () => ({ ok: true, role: 'member', email: 'test.student@example.com', canFetch: false });
const realChatCount = ctx.chatCount_; // tested on its own below (A11)
ctx.chatCount_ = () => ({ over: false, left: 39 });

const plain = (x) => JSON.parse(JSON.stringify(x));
const text = (s) => ({ type: 'text', text: s });
const thinking = { type: 'thinking', thinking: '', signature: 'test-signature' };
function msg(stop, content, model) { return reply(200, { id: 'msg_test', type: 'message', role: 'assistant', model: model || 'claude-haiku-5-5', stop_reason: stop, content: content }); }
function ask(deep, ...queue) { replies = queue; sent.length = 0; return plain(ctx.askClaude_('test-key', [{ role: 'user', content: 'When is the fee due?' }], deep)); }
const HALF_DRAFT = 'Here is the email:\n<draft to="office@example.com" subject="Re: Fee">\nDear Sir,\n\nI am wri';

// ---------- Claude ----------
t('a finished answer comes back without its thinking', () => {
  const r = ask(false, msg('end_turn', [thinking, text('The fee is due **Fri 8 Jan** [1].')]));
  assert.deepStrictEqual([r.ok, r.text], [true, 'The fee is due **Fri 8 Jan** [1].']);
});

t('an answer cut off at max_tokens is an error, never a half answer or half draft', () => {
  const r = ask(false, msg('max_tokens', [thinking, text(HALF_DRAFT)]));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'cut_off');
  assert.ok(!r.text, 'no partial text is passed on');
});

t('thinking that used up the whole limit (no text at all) is reported as cut off', () => {
  const r = ask(true, msg('max_tokens', [thinking], 'claude-sonnet-5-5'));
  assert.deepStrictEqual([r.ok, r.error], [false, 'cut_off']);
});

t('an answer stopped by the context window is reported as cut off', () => {
  const r = ask(false, msg('model_context_window_exceeded', [text('The fee is')]));
  assert.deepStrictEqual([r.ok, r.error], [false, 'cut_off']);
});

t('an empty finished answer is an error, not "not found"', () => {
  for (const content of [[], [thinking], [text('   ')]]) {
    const r = ask(false, msg('end_turn', content));
    assert.deepStrictEqual([r.ok, r.error], [false, 'empty'], JSON.stringify(content));
  }
});

t('a refusal gets a short, polite answer', () => {
  const r = ask(true, msg('refusal', [], 'claude-sonnet-5-5'));
  assert.strictEqual(r.ok, true);
  assert.ok(/can't help/i.test(r.text));
});

t('any other stop reason is an error, not a finished answer', () => {
  const r = ask(false, msg('pause_turn', [text('The fee')]));
  assert.deepStrictEqual([r.ok, r.error], [false, 'ai_error']);
});

t('the limit leaves room for thinking as well as the answer', () => {
  ask(false, msg('end_turn', [text('ok')]));
  assert.ok(sent[0].body.max_tokens >= 8000, 'quick: ' + sent[0].body.max_tokens);
  ask(true, msg('end_turn', [text('ok')], 'claude-sonnet-5-5'));
  assert.ok(sent[0].body.max_tokens >= 16000, 'deep: ' + sent[0].body.max_tokens);
});

t('request: current model IDs, API version 2026-10-21, no sampling settings', () => {
  ask(false, msg('end_turn', [text('ok')]));
  const q = sent[0];
  assert.strictEqual(q.body.model, 'claude-haiku-5-5');
  assert.strictEqual(q.headers['anthropic-version'], '2026-10-21');
  ['temperature', 'top_p', 'top_k'].forEach((k) => assert.ok(!(k in q.body), k));
  ask(true, msg('end_turn', [text('ok')], 'claude-sonnet-5-5'));
  assert.strictEqual(sent[0].body.model, 'claude-sonnet-5-5');
});

t('only the deep (Sonnet) request asks for the server-side fallback; Haiku has none', () => {
  ask(false, msg('end_turn', [text('ok')]));
  assert.ok(!('fallbacks' in sent[0].body));
  assert.ok(!sent[0].headers['anthropic-beta']);
  ask(true, msg('end_turn', [text('ok')], 'claude-sonnet-5-5'));
  assert.strictEqual(sent[0].body.fallbacks, 'default');
  assert.strictEqual(sent[0].headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
});

t('an answer that took too long is reported as slow; other network failures as busy', () => {
  assert.strictEqual(ask(true, new Error('Timeout: https://api.anthropic.com/v1/messages')).error, 'slow');
  assert.strictEqual(ask(false, new Error('Address unavailable: https://api.anthropic.com/v1/messages')).error, 'busy');
});

// ---------- The chat and writing-help actions ----------
t('chat: an empty answer is never shown as "I couldn\'t find that in your mail."', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  replies = [msg('end_turn', [thinking])];
  const r = plain(ctx.chat_({ question: 'When is the fee due?', emails: [], history: [] }));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'empty');
});

t('chat: a cut-off answer comes back as an error the app can explain', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  replies = [msg('max_tokens', [text(HALF_DRAFT)])];
  const r = plain(ctx.chat_({ question: 'Write to the office about my fee', emails: [], history: [] }));
  assert.deepStrictEqual([r.ok, r.error], [false, 'cut_off']);
});

t('writing help: same roomy limit, and an empty answer is "empty", not "busy"', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  replies = [msg('end_turn', [text('   ')])];
  sent.length = 0;
  const r = plain(ctx.composeAi_({ mode: 'refine', how: 'shorter', text: 'hello sir i want leave on monday' }));
  assert.ok(sent[0].body.max_tokens >= 8000, 'compose: ' + sent[0].body.max_tokens);
  assert.deepStrictEqual([r.ok, r.error], [false, 'empty']);
});

// ---------- A10: never someone else's name ----------
// A name comes only from an address that looks like one; the prompts ask for "[Your name]" when it is not known.
const NAMES = { 'ashish_vegesna@srmap.edu.in': 'Ashish', 'ravi.teja@srmap.edu.in': 'Ravi', 'om.prakash@srmap.edu.in': 'Om', 'ravi2004@gmail.com': 'Ravi',
  'SNEHA-K@gmail.com': 'Sneha', 'ap22110010123@srmap.edu.in': '', 'info@srmap.edu.in': '', 'test.student@example.com': '', '': '' };
t('A10 the server guesses a name only from an address that looks like one', () => {
  for (const e in NAMES) assert.strictEqual(ctx.firstName_(e), NAMES[e], e || '(no address)');
});
t('A10 the chat instructions give the AI no example name to copy', () => assert.ok(!/Ashish/.test(ctx.CHAT_SYSTEM)));
t('A10 the chat instructions say to sign with [Your name] when the name is unknown', () => assert.ok(/unknown, sign with \[Your name\]/.test(ctx.CHAT_SYSTEM)));
const LAB = { mode: 'reply', tone: 'polite', email: { fromName: 'Dr Rao', from: 'rao@srmap.edu.in', subject: 'Lab record', text: 'Please submit it.' } };
t('A10 an AI reply with no known name signs off with [Your name]', () => {
  const p = ctx.composePrompt_(LAB);
  assert.ok(/\[Your name\]/.test(p.content), p.content);
});
t('A10 an AI reply uses the name from the account when none is saved', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  const who = ctx.chatWho_;
  ctx.chatWho_ = () => ({ ok: true, role: 'member', email: 'ravi.teja@srmap.edu.in', canFetch: false });
  replies = [msg('end_turn', [text('Dear Dr Rao,\n\nI will submit it.\n\nRegards,\nRavi')])];
  sent.length = 0;
  try { ctx.composeAi_(LAB); } finally { ctx.chatWho_ = who; }
  assert.ok(/\(Ravi\)/.test(sent[0].body.messages[0].content), sent[0].body.messages[0].content);
});

// ---------- A11: a question is counted only when the AI has run ----------
function counting(fn) {
  const calls = [], keep = ctx.chatCount_;
  ctx.chatCount_ = (email, role, cost, checkOnly) => { calls.push((checkOnly ? 'check ' : 'count ') + cost); return { over: false, left: 39 }; };
  try { fn(); } finally { ctx.chatCount_ = keep; }
  return calls;
}
const FEE_Q = { question: 'When is the fee due?', emails: [], history: [] };
t('A11 a busy or timed-out AI costs no question; a finished, deep or cut-off answer does', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  const run = (body, ...queue) => counting(() => { replies = queue; sent.length = 0; ctx.chat_(body); });
  assert.deepStrictEqual(run(FEE_Q, new Error('Address unavailable: https://api.anthropic.com/v1/messages')), ['check 1']);
  assert.deepStrictEqual(run(FEE_Q, new Error('Timeout: https://api.anthropic.com/v1/messages')), ['check 1']);
  assert.deepStrictEqual(run(FEE_Q, msg('end_turn', [text('The fee is due on 30 Dec [1].')])), ['check 1', 'count 1']);
  assert.deepStrictEqual(run(Object.assign({ deep: true }, FEE_Q), msg('end_turn', [text('Due on 30 Dec.')], 'claude-sonnet-5-5')), ['check 4', 'count 4']);
  assert.deepStrictEqual(run(FEE_Q, msg('max_tokens', [text('The fee is')])), ['check 1', 'count 1']);
});
t('A11 writing help is counted the same way', () => {
  props = { ANTHROPIC_API_KEY: 'test-key' };
  const run = (...queue) => counting(() => { replies = queue; sent.length = 0; ctx.composeAi_(LAB); });
  assert.deepStrictEqual(run(new Error('Address unavailable: https://api.anthropic.com/v1/messages')), ['check 1']);
  assert.deepStrictEqual(run(msg('end_turn', [text('Dear Dr Rao,\n\nI will submit it.\n\nRegards,\n[Your name]')])), ['check 1', 'count 1']);
});
t('A11 the counter: checking uses no question, counting does, and the daily limit holds', () => {
  const saved = {}, keepProps = ctx.PropertiesService;
  ctx.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  ctx.Utilities = { formatDate: () => '2026-12-24' };
  ctx.hashHex_ = (s) => Buffer.from(String(s)).toString('hex');
  ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => saved[k] || null, setProperty: (k, v) => { saved[k] = v; } }) };
  try {
    assert.deepStrictEqual(plain(realChatCount('a@b.c', 'member', 1, true)), { over: false, left: 40 });
    assert.deepStrictEqual(plain(realChatCount('a@b.c', 'member', 1, true)), { over: false, left: 40 });
    assert.deepStrictEqual(plain(realChatCount('a@b.c', 'member', 1)), { over: false, left: 39 });
    for (let i = 0; i < 39; i++) realChatCount('a@b.c', 'member', 1);
    assert.strictEqual(realChatCount('a@b.c', 'member', 1, true).over, true);
  } finally { ctx.PropertiesService = keepProps; }
});

// ---------- Groq (free key) ----------
function groq(queue) { replies = queue; sent.length = 0; return plain(ctx.askGroq_('gsk_test', [{ role: 'user', content: 'When is the fee due?' }], false)); }
const MODELS = reply(200, { data: [{ id: 'openai/gpt-oss-120b' }, { id: 'openai/gpt-oss-20b' }] });
const done = (s) => reply(200, { choices: [{ finish_reason: 'stop', message: { content: s } }] });
const cut = (s) => reply(200, { choices: [{ finish_reason: 'length', message: { content: s } }] });

t('Groq: a finished answer comes back', () => {
  const r = groq([MODELS, done('The fee is due Fri 8 Jan [1].')]);
  assert.deepStrictEqual([r.ok, r.text], [true, 'The fee is due Fri 8 Jan [1].']);
});

t('Groq: an answer cut off by the length limit is never shown', () => {
  const r = groq([MODELS, cut(HALF_DRAFT), cut('')]);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'cut_off');
});

t('Groq: if one model is cut off, a finished answer from the next one is used', () => {
  const r = groq([MODELS, cut(HALF_DRAFT), done('The fee is due Fri 8 Jan [1].')]);
  assert.deepStrictEqual([r.ok, r.text], [true, 'The fee is due Fri 8 Jan [1].']);
});

// ---------- Groq models (checked against console.groq.com/docs/deprecations on 24 Dec 2026) ----------
const RETIRED = ['llama-3.3-70b-versatile', 'moonshotai/kimi-k2-instruct', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'qwen/qwen3-32b',
  'meta-llama/llama-4-scout-17b-16e-instruct', 'llama-3.1-8b-instant'];
const sentModels = () => sent.filter((s) => /chat\/completions/.test(s.url)).map((s) => s.body.model);

t('Groq: no retired model is in the list, and the live ones come first', () => {
  const list = plain(ctx.GROQ_MODELS);
  RETIRED.forEach((id) => assert.ok(list.indexOf(id) < 0, id + ' is retired'));
  assert.deepStrictEqual(list.slice(0, 2), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
});

t('Groq: when the model list cannot be fetched, the second live model is still tried', () => {
  const r = groq([reply(500, {}), reply(429, { error: { message: 'rate limit' } }), done('The fee is due Fri 8 Jan [1].')]);
  assert.deepStrictEqual(sentModels(), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
  assert.deepStrictEqual([r.ok, r.model], [true, 'openai/gpt-oss-20b']);
});

t('Groq: gpt-oss requests use reasoning_effort and never reasoning_format (not supported there)', () => {
  groq([MODELS, done('ok')]);
  const body = sent.filter((s) => /chat\/completions/.test(s.url))[0].body;
  assert.strictEqual(body.reasoning_effort, 'low');
  assert.ok(!('reasoning_format' in body));
});

console.log(passed + '/' + total + ' AI reply checks passed');
if (passed !== total) process.exit(1);
