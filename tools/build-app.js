// Builds app/app.js from the parts in src/app/, in the order below.
// The parts are one program: they share the app's state (the mail list, the settings, the open screen),
// so they are joined inside one function, exactly as the app was written before it was split.
// Edit the files in src/app/, then run "npm run build". "node tools/build-app.js --check" fails if
// app/app.js is not what the parts make (CI runs it, so nobody edits app/app.js by hand).
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src', 'app'), OUT = path.join(__dirname, '..', 'app', 'app.js');

const PARTS = [
  'categories',        // the five categories and the sections behind them
  'basics',            // small helpers, saved data
  'connection',        // talking to the Smart Mail server or to Gmail
  'today-data',        // what needs you: deadlines, actions, done and skipped
  'calendar-items',    // your own calendar items and reminders
  'calendar-sync',     // Google Calendar sync (Settings > Google Calendar)
  'courses',
  'theme',
  'sidebar',           // sidebar, bottom bar, your name and address
  'assistant-bridge',  // what chat.js may use (window.SM)
  'views',             // Today and the mail lists
  'ask',               // Ask Smart Mail on Today
  'reader',            // reading an email
  'dialogs',           // dialogs, popovers, bottom sheets
  'done-skip-remind',
  'mail-actions',      // reply, forward, send, move
  'compose',
  'drafts',
  'session',           // when the Google sign-in runs out
  'calendar',          // the Calendar screen
  'settings',          // Settings, digest, help, and render()
  'invite',            // Invite a classmate (share sheet, WhatsApp, Copy link)
  'galaxy',            // the 3D view
  'members',           // Admin: members, announcements, log
  'signin',            // the sign-in and blocked screens
  'events'             // clicks, keys and start-up
];

function build() {
  const head = '// Smart Mail - the app\n' +
    '// BUILT FILE: do not edit. It is made from src/app/*.js by tools/build-app.js (npm run build).\n' +
    '(function () {\n  \'use strict\';\n\n';
  const body = PARTS.map((p) => fs.readFileSync(path.join(SRC, p + '.js'), 'utf8').replace(/\r\n/g, '\n')).join('');
  return head + body + '})();\n';
}

if (require.main === module) {
  const out = build();
  if (process.argv.includes('--check')) {
    const now = fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n');
    if (now !== out) { console.log('app/app.js is not up to date with src/app/. Run: npm run build'); process.exit(1); }
    console.log('app/app.js matches src/app/ (' + PARTS.length + ' parts)');
  } else {
    fs.writeFileSync(OUT, out);
    console.log('Built app/app.js from ' + PARTS.length + ' parts in src/app/');
  }
}
module.exports = { build, PARTS };
