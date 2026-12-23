// Tests for the email builder (app/mime.js). Run with:  node tests/mime.test.js
const assert = require('assert');
const M = require('../backend/Mime.js');

let passed = 0, total = 0;
function t(name, fn) {
  total++;
  try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); }
}

// A tiny reader for the messages we build (enough to check structure).
function unfold(s) { return s.replace(/\r\n[ \t]+/g, ' '); }
function split(raw) {
  const i = raw.indexOf('\r\n\r\n');
  const headers = {};
  unfold(raw.slice(0, i)).split('\r\n').forEach((l) => { const k = l.indexOf(':'); headers[l.slice(0, k).toLowerCase()] = l.slice(k + 1).trim(); });
  return { headers, body: raw.slice(i + 4) };
}
function decodeWords(s) { return s.replace(/=\?UTF-8\?B\?([^?]+)\?=\s*/g, (_, b) => Buffer.from(b, 'base64').toString('utf8')); }
function parts(body, boundary) {
  return body.split('--' + boundary).slice(1).filter((p) => !/^--/.test(p)).map((p) => split(p.replace(/^\r\n/, '').replace(/\r\n$/, '')));
}
const dec = (p) => Buffer.from(p.body.replace(/\s+/g, ''), 'base64');

t('plain message: headers and UTF-8 body', () => {
  const r = M.build({ to: 'a@x.in', subject: 'Hello', text: 'Namaste ✓ ünï' });
  const m = split(r.raw);
  assert.strictEqual(m.headers.to, 'a@x.in');
  assert.strictEqual(m.headers.subject, 'Hello');
  assert.match(m.headers['content-type'], /^text\/plain; charset=UTF-8/);
  assert.strictEqual(m.headers['content-transfer-encoding'], 'base64');
  assert.strictEqual(dec(m).toString('utf8'), 'Namaste ✓ ünï');
  assert.ok(/^[\x00-\x7f]*$/.test(r.raw), 'raw must be plain ASCII');
});

t('non-ASCII subject is encoded and decodes back, long ones too', () => {
  const subject = 'Re: Résumé – लिस्ट '.repeat(6);
  const m = split(M.build({ to: 'a@x.in', subject, text: 'x' }).raw);
  assert.ok(/^[\x20-\x7e]*$/.test(m.headers.subject));
  assert.strictEqual(decodeWords(m.headers.subject).trim(), subject.trim());
  const lines = M.build({ to: 'a@x.in', subject, text: 'x' }).raw.split('\r\n');
  assert.ok(lines.every((l) => l.length <= 998));
});

t('Cc and Bcc go in the headers (Gmail removes Bcc when it sends)', () => {
  const m = split(M.build({ to: ['a@x.in', 'b@y.com'], cc: 'c@z.org', bcc: 'd@q.io; e@q.io', subject: 's', text: 'x' }).raw);
  assert.strictEqual(m.headers.to, 'a@x.in, b@y.com');
  assert.strictEqual(m.headers.cc, 'c@z.org');
  assert.strictEqual(m.headers.bcc, 'd@q.io, e@q.io');
});

t('only Bcc is enough to send', () => {
  const m = split(M.build({ bcc: 'd@q.io', subject: 's', text: 'x' }).raw);
  assert.strictEqual(m.headers.bcc, 'd@q.io');
});

t('line breaks in the subject cannot add headers', () => {
  const r = M.build({ to: 'a@x.in', subject: 'Hi\r\nBcc: evil@x.com', text: 'x' });
  const m = split(r.raw);
  assert.strictEqual(m.headers.bcc, undefined);
  assert.strictEqual(m.headers.subject, 'Hi Bcc: evil@x.com');
});

t('bad addresses are refused', () => {
  assert.throws(() => M.build({ to: 'not-an-address', subject: 's', text: 'x' }), /Check this address: not-an-address/);
  assert.throws(() => M.build({ to: 'a@x.in', cc: 'bad@', subject: 's', text: 'x' }), /Check this address/);
  assert.throws(() => M.build({ to: 'a@x.in\r\nBcc: e@x.in', subject: 's', text: 'x' }).raw, /Check this address|^$/);
  assert.throws(() => M.build({ subject: 's', text: 'x' }), /at least one address/);
});

t('too many recipients are refused', () => {
  const many = Array.from({ length: 51 }, (_, i) => 'p' + i + '@x.in');
  assert.throws(() => M.build({ to: many, subject: 's', text: 'x' }), /Too many recipients/);
});

t('reply headers: valid ids only, References keeps the last 10', () => {
  const refs = Array.from({ length: 14 }, (_, i) => '<r' + i + '@x>').join(' ');
  const m = split(M.build({ to: 'a@x.in', subject: 'Re: s', text: 'x', inReplyTo: '<now@x>', references: refs }).raw);
  assert.strictEqual(m.headers['in-reply-to'], '<now@x>');
  const list = m.headers.references.split(' ');
  assert.strictEqual(list.length, 11);
  assert.strictEqual(list[list.length - 1], '<now@x>');
  const none = split(M.build({ to: 'a@x.in', subject: 's', text: 'x', inReplyTo: 'not an id <>' }).raw);
  assert.strictEqual(none.headers['in-reply-to'], undefined);
});

t('text + HTML makes a multipart/alternative with both versions', () => {
  const r = M.build({ to: 'a@x.in', subject: 's', text: 'Hello ✓', html: '<p>Hello <b>✓</b></p>', boundary: 'BND' });
  const m = split(r.raw);
  assert.match(m.headers['content-type'], /^multipart\/alternative; boundary="alt_BND"/);
  const ps = parts(m.body, 'alt_BND');
  assert.strictEqual(ps.length, 2);
  assert.match(ps[0].headers['content-type'], /text\/plain/);
  assert.match(ps[1].headers['content-type'], /text\/html/);
  assert.strictEqual(dec(ps[0]).toString('utf8'), 'Hello ✓');
  assert.strictEqual(dec(ps[1]).toString('utf8'), '<p>Hello <b>✓</b></p>');
});

t('attachments: multipart/mixed, bytes survive, names are safe', () => {
  const bytes = Buffer.from(Array.from({ length: 3000 }, (_, i) => i % 256));
  const r = M.build({ to: 'a@x.in', subject: 's', text: 'see attached', boundary: 'BND',
    attachments: [{ name: 'Rés "final"\r\n.pdf', type: 'application/pdf', data: bytes.toString('base64') }, { name: '../../x.txt', type: 'bad type!', data: Buffer.from('hi').toString('base64') }] });
  const m = split(r.raw);
  assert.match(m.headers['content-type'], /^multipart\/mixed; boundary="BND"/);
  const ps = parts(m.body, 'BND');
  assert.strictEqual(ps.length, 3);
  assert.strictEqual(dec(ps[0]).toString('utf8'), 'see attached');
  assert.ok(dec(ps[1]).equals(bytes));
  assert.match(ps[1].headers['content-disposition'], /^attachment; filename="R_s _final_ ._pdf"|^attachment; filename="R_s _final_/);
  assert.match(ps[1].headers['content-disposition'], /filename\*=UTF-8''R%C3%A9s/);
  assert.strictEqual(ps[2].headers['content-type'].split(';')[0], 'application/octet-stream');
  assert.ok(!/\.\.\//.test(ps[2].headers['content-disposition']) && !/\//.test(ps[2].headers['content-disposition'].replace(/UTF-8''[^;]*/, '')));
  assert.ok(r.raw.split('\r\n').every((l) => l.length <= 998));
});

t('text, HTML and attachments together nest correctly', () => {
  const r = M.build({ to: 'a@x.in', subject: 's', text: 'T', html: '<b>T</b>', boundary: 'BND',
    attachments: [{ name: 'a.txt', type: 'text/plain', data: Buffer.from('A').toString('base64') }] });
  const m = split(r.raw);
  const ps = parts(m.body, 'BND');
  assert.strictEqual(ps.length, 2);
  assert.match(ps[0].headers['content-type'], /^multipart\/alternative/);
  assert.match(ps[0].body, /text\/html/);
  assert.strictEqual(dec(ps[1]).toString(), 'A');
});

t('attachments over 25 MB are refused', () => {
  const big = Buffer.alloc(26 * 1024 * 1024, 1).toString('base64');
  assert.throws(() => M.build({ to: 'a@x.in', subject: 's', text: 'x', attachments: [{ name: 'big.bin', type: 'application/octet-stream', data: big }] }), /25 MB/);
});

t('upload request: media without a thread, multipart with one', () => {
  const raw = 'To: a@x.in\r\n\r\nbody';
  const a = M.uploadRequest(raw, '');
  assert.strictEqual(a.query, 'uploadType=media');
  assert.strictEqual(a.contentType, 'message/rfc822');
  assert.strictEqual(a.body, raw);
  const b = M.uploadRequest(raw, '18c2f0a1b2c3d4e5');
  assert.strictEqual(b.query, 'uploadType=multipart');
  const bnd = /boundary="([^"]+)"/.exec(b.contentType)[1];
  assert.ok(b.contentType.startsWith('multipart/related'));
  assert.ok(b.body.includes('{"threadId":"18c2f0a1b2c3d4e5"}'));
  assert.ok(b.body.includes('message/rfc822\r\n\r\n' + raw));
  assert.ok(b.body.endsWith('--' + bnd + '--'));
  assert.strictEqual(M.uploadRequest(raw, 'x"y').query, 'uploadType=media'); // a bad thread id is ignored
});

t('JSON fallback decodes back to the same message', () => {
  const raw = M.build({ to: 'a@x.in', subject: 'Résumé', text: 'x' }).raw;
  const p = M.jsonPayload(raw, '18c2f0a1b2c3d4e5');
  assert.strictEqual(p.threadId, '18c2f0a1b2c3d4e5');
  assert.ok(!/[+\/=]/.test(p.raw));
  assert.strictEqual(Buffer.from(p.raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'), raw);
});

t('error messages are plain language', () => {
  assert.match(M.explainError(401, ''), /Sign in again/);
  assert.match(M.explainError(403, 'Request had insufficient authentication scopes'), /permission/);
  assert.match(M.explainError(403, 'Rate Limit Exceeded'), /limiting/);
  assert.match(M.explainError(413, ''), /25 MB/);
  assert.match(M.explainError(503, ''), /Gmail had a problem/);
});

console.log(passed + '/' + total + ' mime tests passed');
process.exit(passed === total ? 0 : 1);
