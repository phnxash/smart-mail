// Public Privacy Policy and Terms pages: present, linked from sign-in and Settings, truthful about what is kept and sent. Run with:  node tests/legal.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
let passed = 0, total = 0;
function t(name, fn) { total++; try { fn(); passed++; } catch (e) { console.log('FAIL: ' + name + '\n  ' + (e && e.message)); } }
const dir = path.join(__dirname, '..', 'app');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const privacy = read('privacy.html'), terms = read('terms.html'), app = read('app.js'), sw = read('sw.js');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

t('both pages exist, are plain HTML with no scripts, and use only local styles', () => {
  [privacy, terms].forEach((h) => {
    assert.ok(/^<!DOCTYPE html>/i.test(h), 'doctype');
    assert.ok(!/<script/i.test(h) && !/\son[a-z]+=/i.test(h), 'no scripts (the security policy allows none inline)');
    assert.ok(/<link rel="stylesheet" href="legal\.css">/.test(h) && !/https?:\/\/[^"]+\.css/.test(h), 'local stylesheet only');
  });
});
t('every local link on the pages points to a file that exists', () => {
  [privacy, terms].forEach((h) => (h.match(/(?:href|src)="([^"#:]+)"/g) || []).forEach((m) => {
    const f = m.replace(/^(?:href|src)="|"$/g, '');
    assert.ok(f === './' || fs.existsSync(path.join(dir, f)), 'missing ' + f);
  }));
});
t('the sign-in screen and Settings > About link to both pages', () => {
  assert.ok(/function legalLinks\(cls\)/.test(app) && /href="privacy\.html"/.test(app) && /href="terms\.html"/.test(app));
  assert.ok(/\(split \? '' : legalLinks\('auth-legal'\)\)/.test(app) && /legalLinks\('auth-legal'\) \+ '<\/div>';/.test(app), 'under every sign-in screen');
  assert.ok(/legalLinks\('set-legal'\)/.test(app), 'in Settings > About');
});
t('the Privacy Policy says what is kept and what goes to Claude or Groq', () => {
  const p = text(privacy);
  ['Anthropic (Claude)', 'Groq', 'never deletes mail', 'never sends mail by itself', 'Members list', 'Sign-in history', 'device type', 'newest 1,000',
    'AI counts', 'scrambled ID', 'Codes are hidden', 'OTP mail and attachments are never sent', 'Smart Mail - Data', 'Render', 'myaccount.google.com/permissions',
    'up to 6 matching emails, 600 characters', 'speech recognition', 'do not sell'].forEach((w) => assert.ok(p.indexOf(w) >= 0, 'says: ' + w));
});
t('the facts match the code: the Gmail permission, sign-in history size and the 6-email summary', () => {
  assert.ok(/gmail\.modify/.test(read('google.js')) && /"modify" permission/.test(privacy));
  assert.ok(/if \(sh\.getLastRow\(\) > 1001\) sh\.deleteRows\(1002/.test(fs.readFileSync(path.join(__dirname, '..', 'backend', 'Admin.js'), 'utf8')));
  assert.ok(/up to 6 matching emails goes to the AI/.test(app));
});
t('Settings > Privacy agrees with the policy about the sign-in history', () => {
  assert.ok(/a sign-in history keeps the time and device type/.test(app) && /last active time and sign-in history\./.test(app));
});
t('no page still says [CONTACT EMAIL]; both pages give the contact email', () => {
  fs.readdirSync(dir).filter((x) => /\.html$/.test(x)).forEach((x) => assert.ok(read(x).indexOf('[CONTACT EMAIL]') < 0, x + ' still has [CONTACT EMAIL]'));
  [privacy, terms].forEach((h) => assert.ok(/<a href="mailto:ashishvegeshna@gmail\.com">/.test(h) && !/YOUR EMAIL HERE/.test(h)));
});
const google = read('google.js'), chat = read('chat.js'), assist = read('assistant.js'), aiw = read('aiwrite.js');
const backendChat = fs.readFileSync(path.join(__dirname, '..', 'backend', 'Chat.js'), 'utf8');
const setPriv = app.slice(app.indexOf('function setPrivacy()'), app.indexOf("'</ul></details></section>';"));
const authMain = app.slice(app.indexOf("return '<div class=\"auth-left\">'"), app.indexOf('function showAuth('));
t('review: nothing claims mail changes only when you tap (sorting labels new mail and archives Junk by itself)', () => {
  assert.ok(/removeLabelIds: key === 'junk' \? \['INBOX'\] : \[\]/.test(google) && /addLabelIds: d\.labels\[r\.section\]/.test(google), 'the code still labels and archives Junk');
  [['privacy', text(privacy)], ['terms', text(terms)], ['settings', text(setPriv)]].forEach(([n, x]) => {
    assert.ok(!/only (changes|change) (it|your mail|mail) when you tap|changes your mail only when you tap|changes it only when you tap/i.test(x), n + ' still says mail changes only on a tap');
    assert.ok(/Smart Mail\/…"? label/.test(x) && /out of (your|the) inbox/i.test(x) && /archived/i.test(x), n + ' says sorting adds a label and archives Junk by itself');
  });
});
t('review: the sign-in screen says this before the Sign in with Google button', () => {
  const at = authMain.indexOf('data-auth="google"'), say = authMain.search(/Smart Mail\/… label/);
  assert.ok(say > 0 && say < at && /out of your inbox/.test(authMain.slice(0, at)), 'disclosure before the button');
});
t('review: the AI numbers on the Privacy Policy match the code', () => {
  const p = text(privacy);
  assert.ok(/picked\.length < 12/.test(assist) && /up to 12 emails/.test(p), 'Mail Assistant: up to 12 emails');
  assert.ok(/fullIds = found\.slice\(0, 5\)/.test(chat) && /slice\(0, e\.full \? 3500 : 700\)/.test(backendChat) && /first 5 .{0,40}3,500 characters/.test(p) && /700 characters/.test(p), 'first 5 up to 3,500 characters, the rest 700');
  assert.ok(/composeClip_\(e\.text, 3000\)/.test(backendChat) && /3,000 characters/.test(p), 'Reply with AI: 3,000 characters');
  assert.ok(/composeClip_\(body\.text, 4000\)/.test(backendChat) && /4,000 characters/.test(p), 'Refine: 4,000 characters');
  assert.ok(/\.slice\(0, 6\)/.test(aiw) && /composeClip_\(m\.text, 600\)/.test(backendChat) && /up to 6 matching emails, 600 characters/.test(p), 'summary: 6 emails, 600 characters');
  assert.ok(/history\.slice\(-12\)/.test(chat) && /last 12 messages/.test(p) && /email address/.test(p) && /memory/i.test(p), 'Mail Assistant also sends chat history, your address and saved notes');
  assert.ok(/wantJunk \|\| m\.section !== 'junk'/.test(assist) && !/Junk (is|are) never sent/i.test(p) && /ask (the Mail Assistant )?about junk/i.test(p), 'Junk is sent when you ask about it, so no blanket claim');
});
t('Phase 2: Ask AI on a date is in the Privacy Policy, with the server limit it really has', () => {
  const backendChat = read('../backend/Chat.js');
  assert.ok(/Ask AI on a date/.test(privacy) && /600 characters/.test(privacy));
  assert.ok(/composeClip_\(m\.text, 600\)/.test(backendChat), 'the summary request clips each email to 600 characters');
});
t('review: the Privacy Policy has Google\'s Limited Use statement and the AI training statement', () => {
  assert.ok(/will adhere to the <a href="https:\/\/developers\.google\.com\/terms\/api-services-user-data-policy">Google API Services User Data Policy<\/a>, including the <a href="[^"]+">Limited Use requirements<\/a>/.test(privacy));
  assert.ok(/not used to develop, improve, or train non-personalized AI and\/or ML models/.test(privacy));
});
t('the service worker keeps the pages for offline use', () => {
  ['privacy.html', 'terms.html', 'legal.css'].forEach((f) => assert.ok(sw.indexOf("'" + f + "'") > 0, f));
});
console.log(passed + '/' + total + ' legal page checks passed');
process.exit(passed === total ? 0 : 1);
