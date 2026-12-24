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
  assert.ok(/authScreen\(mode, status\) \+ legalLinks\('auth-legal'\)/.test(app), 'under every sign-in screen');
  assert.ok(/legalLinks\('set-legal'\)/.test(app), 'in Settings > About');
});
t('the Privacy Policy says what is kept and what goes to Claude or Groq', () => {
  const p = text(privacy);
  ['Anthropic (Claude)', 'Groq', 'never deletes mail', 'never sends mail by itself', 'Members list', 'Sign-in history', 'device type', 'newest 1,000',
    'AI question count', 'scrambled ID', 'Codes are hidden', 'Attachments, OTP mail and Junk are never sent', 'Smart Mail - Data', 'Render', 'myaccount.google.com/permissions',
    'first part of up to 6 matching emails', 'speech recognition', 'do not sell'].forEach((w) => assert.ok(p.indexOf(w) >= 0, 'says: ' + w));
});
t('the facts match the code: the Gmail permission, sign-in history size and the 6-email summary', () => {
  assert.ok(/gmail\.modify/.test(read('google.js')) && /"modify" permission/.test(privacy));
  assert.ok(/if \(sh\.getLastRow\(\) > 1001\) sh\.deleteRows\(1002/.test(fs.readFileSync(path.join(__dirname, '..', 'backend', 'Admin.js'), 'utf8')));
  assert.ok(/up to 6 matching emails goes to the AI/.test(app));
});
t('Settings > Privacy agrees with the policy about the sign-in history', () => {
  assert.ok(/a sign-in history keeps the time and device type/.test(app) && /last active time and sign-in history\./.test(app));
});
t('a placeholder is left for the contact email', () => {
  [privacy, terms].forEach((h) => assert.ok(/<span class="todo">\[CONTACT EMAIL\]<\/span>/.test(h)));
});
t('the service worker keeps the pages for offline use', () => {
  ['privacy.html', 'terms.html', 'legal.css'].forEach((f) => assert.ok(sw.indexOf("'" + f + "'") > 0, f));
});
console.log(passed + '/' + total + ' legal page checks passed');
process.exit(passed === total ? 0 : 1);
