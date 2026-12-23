// Tests for app/mailtext.js (forwarded mail, unsubscribe, cleanup). Run with: node tests/mailtext.test.js
const assert = require('assert');
const T = require('../app/mailtext.js');
let n = 0;
function t(name, fn) { fn(); n++; }

const ieee = [
  '---------- Forwarded message ---------',
  'From: IEEE ITherm - Communications <communications@ieee-itherm.net>',
  'Date: Sat, Dec 19, 2026 at 1:14 AM',
  'Subject: [IEEE-ITherm] Call for Submission: ITherm 2027 Art-in-Science Competition',
  'To: <IEEE-ITHERM@listserv.ieee.org>',
  '',
  '',
  'Dear ITherm Community:',
  '',
  'We invite you to submit your artwork in the following themes:',
  '',
  '- Computer generated (non-AI; Eg - CFD/FEA)',
  '- Computer generated (with AI use/support)',
  '- Non computer generated (Eg - Experiments)',
  '',
  '- Submission link: https://www.xcdsystem.com/itherm/abstract/index.cfm?ID=p0ckNOj',
  '- Deadline: Monday, March 8, 2027',
  '',
  'Best Regards,',
  'Prof. Jack Maddox, General Chair, general-chair@ieee-itherm.net',
  '<general-chair@ieee-itherm.net>',
  'Dr. Pritish Parida, Program Chair, program-chair@ieee-itherm.net',
  '<program-chair@ieee-itherm.net>',
  '________________________________________',
  '',
  'To unsubscribe from the IEEE-ITHERM list, click the following link: https://listserv.ieee.org/cgi-bin/wa?SUBED1=IEEE-ITHERM&A=1'
].join('\n');

t('forwarded block is found with its headers', () => {
  const f = T.parseForwarded(ieee);
  assert.ok(f);
  assert.strictEqual(f.before, '');
  assert.strictEqual(T.splitAddress(f.headers.from).name, 'IEEE ITherm - Communications');
  assert.strictEqual(T.splitAddress(f.headers.from).email, 'communications@ieee-itherm.net');
  assert.ok(/Art-in-Science/.test(f.headers.subject));
  assert.ok(/^Dear ITherm/.test(f.inner));
});
t('text above a forward is kept', () => {
  const f = T.parseForwarded('FYI, see below.\n\n---------- Forwarded message ---------\nFrom: A <a@x.com>\nSubject: Hi\n\nBody');
  assert.strictEqual(f.before, 'FYI, see below.');
  assert.strictEqual(f.inner, 'Body');
});
t('no forward means null', () => assert.strictEqual(T.parseForwarded('Hello\nthere'), null));
t('unsubscribe link and list name from a listserv footer', () => {
  const u = T.findUnsubscribe(ieee);
  assert.strictEqual(u.url, 'https://listserv.ieee.org/cgi-bin/wa?SUBED1=IEEE-ITHERM&A=1');
  assert.strictEqual(u.list, 'IEEE-ITHERM');
});
t('unsubscribe from HTML links; javascript: links are never used', () => {
  assert.strictEqual(T.findUnsubscribe('', [{ href: 'javascript:alert(1)', text: 'Unsubscribe' }]), null);
  assert.strictEqual(T.findUnsubscribe('', [{ href: 'https://n.example.com/u?x=1', text: 'Unsubscribe' }]).url, 'https://n.example.com/u?x=1');
  assert.strictEqual(T.findUnsubscribe('', [{ href: 'mailto:leave@list.org', text: 'Leave list' }]), null);
  assert.strictEqual(T.findUnsubscribe('', [{ href: 'mailto:unsubscribe@list.org', text: 'here' }]).url, 'mailto:unsubscribe@list.org');
});
t('render: lists, signature, footer, collapsed addresses, short link labels', () => {
  const r = T.render(T.parseForwarded(ieee).inner);
  assert.ok(/<ul><li>Computer generated \(non-AI/.test(r.html), 'bullets become a list');
  assert.ok(/<div class="sig">/.test(r.html), 'signature separated');
  assert.ok(!/unsubscribe/i.test(r.html), 'footer removed from the body');
  assert.ok(/unsubscribe/i.test(r.footer));
  assert.ok(!/&lt;general-chair/.test(r.html), 'duplicated address collapsed');
  assert.ok(/>xcdsystem\.com\/itherm\/…<\/a>/.test(r.html), 'readable link label');
  assert.ok(/href="https:\/\/www\.xcdsystem\.com\/itherm\/abstract\/index\.cfm\?ID=p0ckNOj"/.test(r.html), 'real href kept');
  assert.ok(!/_{5,}/.test(r.html), 'rule line removed');
});
t('render escapes HTML in text mail', () => {
  const r = T.render('<script>alert(1)</script> <img src=x onerror=alert(1)>');
  assert.ok(!/<script|<img/i.test(r.html));
});
t('safeUrl allows only http, https and mailto', () => {
  assert.strictEqual(T.safeUrl('javascript:alert(1)'), '');
  assert.strictEqual(T.safeUrl('data:text/html,x'), '');
  assert.strictEqual(T.safeUrl('https://a.com/x'), 'https://a.com/x');
  assert.strictEqual(T.safeUrl('mailto:a@b.com'), 'mailto:a@b.com');
});
t('subject prefixes are softened', () => {
  assert.deepStrictEqual(T.splitSubject('[IEEE-ITherm] Call for Submission'), { pre: '[IEEE-ITherm]', rest: 'Call for Submission' });
  assert.deepStrictEqual(T.splitSubject('Fwd: Fwd: [X] [X] Hello'), { pre: 'Fwd: [X]', rest: 'Hello' });
  assert.deepStrictEqual(T.splitSubject('Plain subject'), { pre: '', rest: 'Plain subject' });
});
t('very long URLs and many lines do not throw', () => {
  const r = T.render('https://example.com/' + 'a/'.repeat(400) + '\n' + 'line\n'.repeat(2000));
  assert.ok(r.html.length > 0);
});
t('hard-wrapped lines join; short lines keep their breaks', () => {
  const r = T.render('We are pleased to invite you to participate in the ITherm 2027\nArt-in-Science Competition.\n\nRavi\nRoom 12');
  assert.ok(/ITherm 2027 Art-in-Science/.test(r.html));
  assert.ok(/Ravi<br>Room 12/.test(r.html));
});
t('List-Unsubscribe header: https, mailto, one-click', () => {
  const h = '<https://news.example.com/u?id=1>, <mailto:unsub@example.com?subject=unsubscribe>';
  assert.deepStrictEqual(T.parseListUnsubscribe(h, 'List-Unsubscribe=One-Click'),
    { https: 'https://news.example.com/u?id=1', http: '', mailto: 'mailto:unsub@example.com?subject=unsubscribe', oneClick: true });
  assert.strictEqual(T.parseListUnsubscribe(h, '').oneClick, false);
  assert.strictEqual(T.parseListUnsubscribe('<http://a.com/u>', 'List-Unsubscribe=One-Click').oneClick, false, 'one-click needs https');
  assert.strictEqual(T.parseListUnsubscribe('<mailto:u@x.com>', '').mailto, 'mailto:u@x.com');
});
t('List-Unsubscribe header ignores unsafe addresses', () => {
  assert.strictEqual(T.parseListUnsubscribe('<javascript:alert(1)>, <data:text/html,x>, <ftp://x.com/a>', ''), null);
  assert.strictEqual(T.parseListUnsubscribe('', ''), null);
  assert.strictEqual(T.parseListUnsubscribe('<https://a.com/u>', '').https, 'https://a.com/u');
});
t('List-Id gives the list name', () => {
  assert.strictEqual(T.listIdName('"IEEE ITherm" <itherm.ieee.org>'), 'IEEE ITherm');
  assert.strictEqual(T.listIdName('Coding Club <club.srmap.edu.in>'), 'Coding Club');
  assert.strictEqual(T.listIdName('<club.srmap.edu.in>'), '');
});
console.log(n + '/' + n + ' mailtext tests passed');
