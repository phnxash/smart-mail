// Tests for the app guide (backend/Guide.js): it must match the real app, and the Mail Assistant, its basic answers
// and the Help page must all use it. Run with:  node tests/guide.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }

const G = require('../backend/Guide.js');
const read = (f) => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const appJs = read('app/app.js'), chatJs = read('app/chat.js');
const all = G.GUIDE_TOPICS.map((x) => x.title + '\n' + x.text.join('\n')).join('\n');
const topic = (id) => G.GUIDE_TOPICS.filter((x) => x.id === id)[0];
const textOf = (id) => topic(id).text.join('\n');

// Names as the app shows them, read from app/app.js.
function block(name) { const i = appJs.indexOf('var ' + name + ' = '); assert.ok(i >= 0, name + ' not found in app.js'); return appJs.slice(i, appJs.indexOf(';', i)); }
const catNames = [...block('CATS').matchAll(/name: '([^']+)'/g)].map((m) => m[1]);
const navLabels = [...block('NAV').matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
const themeNames = [...block('THEME_NAME').matchAll(/: '([^']+)'/g)].map((m) => m[1]);
const chipLabels = [...block('ASK_CHIPS').matchAll(/'[a-z]+', '([^']+)'/g)].map((m) => m[1]);

t('the six categories are named exactly as in the app', () => {
  assert.deepStrictEqual(catNames, ['Courses', 'Opportunities', 'People', 'OTPs & passwords', 'Possible scams', 'Everything else']);
  catNames.forEach((n) => assert.ok(textOf('about').includes('**' + n + '**'), n));
});

t('every sidebar page, theme and Ask filter in the guide is a real one', () => {
  navLabels.forEach((n) => assert.ok(all.includes(n), 'page ' + n));
  themeNames.forEach((n) => assert.ok(all.includes(n), 'theme ' + n));
  chipLabels.forEach((n) => assert.ok(textOf('today').includes(n), 'filter ' + n));
});

t('no out-of-date claims are left', () => {
  // Old category names may appear only as the Gmail label names (Smart Mail/...).
  ['Exams & Academics', 'Personal', 'OTPs & Codes'].forEach((old) => {
    const loose = all.split('Smart Mail/' + old).join('');
    assert.ok(!loose.includes(old), old + ' used outside a Gmail label name');
  });
  [/Wrong section\?/, /big on \**Home/i, /no paid AI/i, /search bar at the top/i].forEach((re) => assert.ok(!re.test(all), String(re)));
});

t('the moves, OTPs, permissions, Google sign-in limits and AI are described as they are', () => {
  assert.ok(textOf('move').includes('**Move to…**'));
  assert.ok(/OTPs & passwords\*\* page shows the latest code/.test(textOf('otp')));
  const p = textOf('privacy');
  ['archive Junk', 'stars', 'read or unread', 'never deletes'].forEach((w) => assert.ok(p.includes(w), w));
  assert.ok(/Sign in with Google\*\* \(the usual way\) there are no notifications, no 8 PM digest and no Pause/.test(textOf('notify')));
  assert.ok(/Claude/.test(textOf('assistant')) && /Groq/.test(textOf('assistant')));
  assert.ok(/Claude/.test(textOf('cost')) && /Groq/.test(textOf('cost')));
});

t('questions about the app find the right topic', () => {
  const cases = {
    'can admins see my mail?': 'admins', 'how do I turn on notifications?': 'notify', 'is the 8 pm digest on?': 'notify',
    'how do I install the app?': 'install', 'how do I sign out?': 'signin', 'where is my OTP?': 'otp', 'is smart mail free?': 'cost',
    'how do I move an email to another category?': 'move', 'an email is in the wrong section': 'move', 'what is junk?': 'junk',
    'does it delete my emails?': 'junk', 'what does think deeper do?': 'assistant', 'how do I search?': 'search',
    'how do I change the theme?': 'customize', 'how do reminders work?': 'calendar', 'what permissions does it need?': 'privacy',
    'who is in the member list?': 'members', 'how do I pause sorting?': 'notify', 'what can you do?': 'about', 'help': 'about',
    'how do I unsubscribe from a newsletter?': 'reading', 'the app is not working': 'problems', 'what is the galaxy?': 'galaxy'
  };
  Object.keys(cases).forEach((q) => assert.strictEqual(G.guideTopic_(q).id, cases[q], q));
});

t('every topic has a working pattern and appears once in the answer order', () => {
  assert.deepStrictEqual(G.GUIDE_FAQ_ORDER.slice().sort(), G.GUIDE_TOPICS.map((x) => x.id).sort());
  G.GUIDE_TOPICS.forEach((x) => new RegExp(x.match, 'i'));
});

t('the AI gets plain text with every topic; the Help page gets safe HTML', () => {
  const p = G.guidePrompt_();
  G.GUIDE_TOPICS.forEach((x) => assert.ok(p.includes(x.title + ': '), x.title));
  assert.ok(!p.includes('**'));
  const h = G.guideHtml_({ text: ['Hi **there** <script>x</script>', '- one', '- two', 'end'] });
  assert.strictEqual(h, '<p>Hi <strong>there</strong> &lt;script&gt;x&lt;/script&gt;</p><ul><li>one</li><li>two</li></ul><p>end</p>');
});

t('the Mail Assistant\'s instructions include the guide (and not the old one)', () => {
  const ctx = { console };
  vm.createContext(ctx);
  ['Secrets.js', 'Guide.js', 'Chat.js'].forEach((f) => vm.runInContext(read('backend/' + f), ctx));
  const s = ctx.chatSystem_();
  assert.ok(s.includes('<app_guide>\n' + G.guidePrompt_() + '\n</app_guide>'));
  assert.ok(!/Exams & Academics \(exams/.test(s) && !/Wrong section/.test(s) && !/OTP section/.test(s));
});

t('the browser copy (app/guide.js) gives the same guide', () => {
  const win = {};
  vm.runInNewContext(read('app/guide.js'), { window: win });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(win.SMGuide.topics)), JSON.parse(JSON.stringify(G.GUIDE_TOPICS)));
  assert.strictEqual(win.SMGuide.topic('how do I sign out?').id, 'signin');
});

t('the basic answers and the Help page are built from the guide', () => {
  assert.ok(/SMGuide/.test(chatJs) && !/var FAQ = \[/.test(chatJs), 'chat.js uses SMGuide');
  const help = appJs.slice(appJs.indexOf('function viewHelp'), appJs.indexOf('// ---------- Render ----------'));
  assert.ok(/SMGuide\.topics/.test(help), 'viewHelp uses SMGuide');
  assert.ok(!/No paid AI|Wrong section\?|Exams & Academics<\/strong>/.test(help), 'old Help text removed');
  assert.ok(/<script defer src="guide\.js"><\/script>/.test(read('app/index.html')), 'index.html loads guide.js');
  assert.ok(/'guide\.js'/.test(read('app/sw.js')), 'sw.js caches guide.js');
});

console.log(passed + '/' + total + ' guide tests passed');
if (passed !== total) process.exit(1);
