// One HTTP request for eval/ai.js (which must wait for the answer, like Apps Script's UrlFetchApp).
// Reads { url, method, headers, body } on stdin and prints { code, text }. The key is in the headers and is never printed.
let input = '';
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', async () => {
  const q = JSON.parse(input);
  if (process.env.EVAL_MOCK) { // tests: a canned answer, no network
    const body = JSON.parse(q.body);
    const last = body.messages[body.messages.length - 1].content;
    const text = /reference answer/i.test(last) ? 'YES' : (/no matching emails/.test(last) ? "I couldn't find that in your mail." : 'It is on **Mon 5 Jan** [1].');
    process.stdout.write(JSON.stringify({ code: 200, text: JSON.stringify({ model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 1000, output_tokens: 50 } }) }));
    return;
  }
  try {
    const r = await fetch(q.url, { method: (q.method || 'post').toUpperCase(), headers: q.headers, body: q.body });
    process.stdout.write(JSON.stringify({ code: r.status, text: await r.text() }));
  } catch (e) {
    process.stderr.write(String(e && e.message || e).slice(0, 200));
    process.exit(1);
  }
});
