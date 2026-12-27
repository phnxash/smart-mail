// Smart Mail - the app guide. One source for three places:
//   - the Mail Assistant's <app_guide> (chatSystem_ in Chat.js),
//   - its answers about the app when no AI is set up (FAQ in app/chat.js),
//   - the Help page (viewHelp in app/app.js).
// tools/build-web.js copies this file into app/guide.js. When the app changes, change the text here and run the build.
// tests/guide.test.js checks it against the real UI names in app/app.js.
//
// Each topic: id, title, match (words that pick it for an answer without the AI) and text.
// Text format: one line per paragraph, "- " starts a bullet, **bold**. No HTML.

var GUIDE_TOPICS = [
  { id: 'about', title: 'What Smart Mail does',
    match: '\\b(sections?|categor\\w*|smart ?mail|this app|the app|what can you do|who are you|what are you|help|features?|how (?:does|do) (?:it|this|you) work)\\b',
    text: [
      'Smart Mail reads your college Gmail and sorts every email into one of six categories:',
      '- **Courses**: classes, exams, timetables, results and notices from your teachers and the college.',
      '- **Opportunities**: internships, hackathons, contests, scholarships and registrations, each with a smart card (date, deadline, venue, cost, prizes).',
      '- **People**: mail written by real people, like friends, classmates and teachers.',
      '- **OTPs & passwords**: one-time codes and account security mail.',
      '- **Possible scams**: mail that asks you to pay, or for bank details, for a job, internship or prize.',
      '- **Everything else**: newsletters, orders, apps, anything the sorter was not sure about, and Junk.',
      'In Gmail the same mail gets a label: Smart Mail/Exams & Academics (Courses), Smart Mail/Opportunities, Smart Mail/Personal (People), Smart Mail/OTPs & Codes, Smart Mail/Possible scams, and Smart Mail/Other or Smart Mail/Junk (Everything else).',
      'More → **Activity log** shows what was sorted where, and why.'
    ] },
  { id: 'today', title: 'Today and Ask',
    match: '\\b(today|home ?page|needs you|skip\\w*|ask box|filters?|activity)\\b',
    text: [
      '**Today** shows what needs you (deadlines, replies and important mail), each with **Done** and **Skip**. Skipped items wait under Skipped. Below that is what is coming up.',
      'The **Ask** box on Today searches the newest emails kept on this device (OTP mail is never searched). Type in your own words, like "deadlines this week" or "when does the hackathon close?", or tap a filter: Has deadline, From faculty, This week or Needs reply. Words and filters mean the same: "deadlines this week" finds what Has deadline and This week find.',
      'With **Smart search** on (Settings → Privacy, on by default), only the words you type go to the AI, so it understands what you mean. Your emails, the results and attachments are never sent. Dates like "next Friday" are worked out on your device, in your time zone.'
    ] },
  { id: 'calendar', title: 'Calendar and reminders',
    match: '\\b(calendar|reminders?|remind\\w*|events?|tasks?)\\b',
    text: [
      '**Calendar** shows deadlines and events from your mail together with your own reminders, tasks and events. They can repeat daily, weekly or monthly.',
      'From an email, use **Add to calendar**. Reminders pop up while Smart Mail is open.'
    ] },
  { id: 'reading', title: 'Reading and replying',
    match: '\\b(read(?:ing)? (?:an? |the )?e?mails?|open (?:an? )?e?mail|repl\\w*|forward\\w*|star\\w*|pin\\w*|unread|pictures?|images?|unsubscrib\\w*|undo)\\b',
    text: [
      'Tap an email to read all of it inside Smart Mail, with pictures, links and attachments. Pictures stay hidden until you tap **Show images** (or **Always for this sender**).',
      '**Reply**, **Reply all** and **Forward** work right there, and replies stay in the same Gmail conversation. After you tap Send you have 5 seconds to **Undo**.',
      'You can also star, pin, mark unread and, for mailing lists, **Unsubscribe**. Stars and read status stay in sync with Gmail.'
    ] },
  { id: 'move', title: 'Fixing a wrong category (Move to…)',
    match: '\\b(wrong (?:section|category)|move\\w*|correct\\w*|fix\\w*|re-?sort\\w*)\\b',
    text: [
      'Open the email and tap **Move to…** (it is also in the ⋯ menu of a list). Choose **This email only** or **All mail from** the sender, then pick the right category. It moves in Gmail too.',
      'With **All mail from** the sender, all their mail moves there, and new mail from them goes there from now on. **Move to Everything else** asks the same question first.',
      'Changed your mind? Tap **Undo** on the note that shows after the move: each email goes back to where it was. If Gmail could not move an email, it stays where it was and the note says so.',
      'With Google sign-in the sender rule is kept on this device. Nobody else sees it.'
    ] },
  { id: 'otp', title: 'OTPs & passwords',
    match: '\\b(otps?|one[- ]time|verification codes?|codes?)\\b',
    text: [
      'The **OTPs & passwords** page shows the latest code big, with a **Copy** button, and hides it after 10 minutes.',
      'Codes are never saved, never shown in notifications and never sent to the AI. Account security mail (recovery codes, sign-in alerts, password resets) stays on this page. It always stays in the sidebar.'
    ] },
  { id: 'scam', title: 'Possible scams',
    match: '\\b(scams?|frauds?|fake|phishing|asks? (?:me )?(?:to pay|for money))\\b',
    text: [
      'Mail that asks you to pay, or for bank details, for a job, internship or prize goes to **Possible scams**. It stays in your Gmail Inbox and is never deleted. It gets no reminders and no deadline.',
      'Other odd job mail stays in Opportunities with a **Be careful** mark. Smart Mail cannot catch every fake: never pay for an internship, and check on the company\'s own website first.',
      'If a real email lands there, open it and tap **Not a scam**.'
    ] },
  { id: 'junk', title: 'Junk',
    match: '\\b(junk|spam|delet\\w*|archiv\\w*)\\b',
    text: [
      'Junk is only obvious promotions. Smart Mail archives it in Gmail (takes it out of the Inbox) and **never deletes** anything. You find Junk inside **Everything else**.',
      'If something important lands there, open it and use **Move to…**: it goes back to your Inbox.'
    ] },
  { id: 'search', title: 'Search and keyboard shortcuts',
    match: '\\b(search\\w*|shortcuts?|keyboard|hotkeys?)\\b',
    text: [
      'Each list (All mail and every category) has its own search box at the top. On Today, the **Ask** box searches the mail on this device, in your own words.',
      'On a computer: **/** jumps to the search box, **c** starts a new email, **j** and **k** go to the next and previous email, **Ctrl+K** opens Mail Assistant and **Ctrl+M** asks by voice.'
    ] },
  { id: 'assistant', title: 'Mail Assistant',
    match: '\\b(mail assistant|assistant|ai|chat\\w*|think (?:deeper|longer)|mic|voice|questions? (?:a|per) day)\\b',
    text: [
      'Tap **Ask your mail** at the bottom right (or press Ctrl+K). Ask about your mail, deadlines or the app, or ask it to write an email or a reply.',
      'A draft appears as a card you can edit. It is sent from your account only when you tap **Send** and confirm. The assistant never sends mail by itself.',
      'Tap the mic to speak. **Think longer** (the clock) gives slower, more careful answers and counts as 4 questions. Each person gets 10 questions a day, and everyone together shares the free AI, so late in the day it can be used up. Everything else keeps working without it.',
      'The AI is Anthropic\'s Claude or Groq\'s free AI, whichever the owner set up. Without it you get a basic answer worked out on your device. In Compose, **Refine with AI** and **Reply with AI** help you write.'
    ] },
  { id: 'notify', title: 'Notifications, the 8 PM digest and Pause',
    match: '\\b(notif\\w*|digest|alerts?|pause\\w*|resume|stop sorting)\\b',
    text: [
      'With **Sign in with Google** (the usual way) there are no notifications, no 8 PM digest and no Pause yet. Smart Mail sorts new mail while it is open.',
      'With the owner\'s private link: Settings → **Turn on notifications** on each device and choose which categories notify you; at **8 PM** a short digest of the day arrives (also on the Digest page); Settings → **Pause sorting** stops sorting until you tap Resume.',
      'Notifications never show OTP codes.'
    ] },
  { id: 'galaxy', title: 'Mail Galaxy (3D)',
    match: '\\b(galaxy|3d|planets?)\\b',
    text: [
      '**Galaxy** (first in the sidebar, or in the bar at the bottom on a phone) shows your mail as a galaxy: each category is a planet and every email orbits it.',
      'Drag to turn, scroll or pinch to zoom, and use two fingers (or the right mouse button, or the W A S D keys) to move. **Change angle** shows it from above, from the side and from below.',
      'Tap an email to fly to it, then **Pin** to keep it on the Pinned planet. Pinned emails are also on the **Pinned** page.'
    ] },
  { id: 'install', title: 'Install as an app',
    match: '\\b(install\\w*|download\\w*|home screen|taskbar|app icon)\\b',
    text: [
      'Settings → **Install as an app** shows the steps for your device.',
      '- Computer: in Chrome or Edge, click the install icon at the right end of the address bar.',
      '- Android: in Chrome, tap ⋮ → **Install app**.',
      '- iPhone or iPad: open it in Safari, tap Share → **Add to Home Screen**.'
    ] },
  { id: 'customize', title: 'Sidebar and theme',
    match: '\\b(themes?|dark|light|colou?rs?|customi[sz]\\w*|sidebar|appearance)\\b',
    text: [
      '**Customize sidebar…** (at the bottom of the sidebar, or More on a phone) shows, hides and reorders pages. OTPs & passwords always stays.',
      'Three themes: Light, Grey and Dark, or **Auto** to follow your device.'
    ] },
  { id: 'signin', title: 'Signing in and out',
    match: '\\b(sign ?(?:in|out)|log ?(?:in|out)|logout|remove access|disconnect\\w*|accounts?)\\b',
    text: [
      'Tap **Sign in with Google**, choose your SRM account (…@srmap.edu.in) and press **Allow**. Gmail accounts from outside the college can\'t sign in.',
      'Your password is typed only on Google\'s own page; Smart Mail never sees it.',
      'To sign out: Settings → **Sign out**. To remove access completely, open myaccount.google.com/permissions and remove Smart Mail.'
    ] },
  { id: 'privacy', title: 'Privacy and permissions',
    match: '\\b(access|permissions?|privacy|private|safe|secure|security|password|data|stored?|scopes?|(?:see|read) (?:my|our) (?:e?mails?|inbox))\\b',
    text: [
      'Smart Mail asks Google for one permission (Gmail "modify"). It uses it to read your mail, add Smart Mail labels, archive Junk, change stars and read or unread, and send an email only when you tap Send and confirm. It never deletes mail.',
      'Your mail stays in your Google account. With Google sign-in your browser talks to Gmail directly, and a copy of your mail list is kept only on this device so the app opens fast.',
      'The AI sees mail only when you ask it something: the few emails it needs are sent then, with codes hidden. OTP mail and attachments are never sent.',
      'Admins never see your mail. You can remove access any time at myaccount.google.com/permissions.'
    ] },
  { id: 'members', title: 'Members',
    match: '\\b(members?|member list)\\b',
    text: [
      'Everyone who signs in joins the member list once: name, email, when they joined and when they were last active. Signing in again or on a new device never adds a second entry.',
      'Your mail is never shared, not even with admins. Every member can use every feature for their own mail.'
    ] },
  { id: 'admins', title: 'Admins',
    match: '\\b(admins?|owner|block\\w*|announce\\w*)\\b',
    text: [
      'The owner (who set up Smart Mail) and anyone they make admin can open **Admin**: see members, approve or decline people who joined with a private link, block or remove them, allow them back, make or remove admins, and post announcements everyone sees.',
      'The owner can never be blocked or removed. Admins can never see anyone\'s mail.'
    ] },
  { id: 'cost', title: 'Cost',
    match: '\\b(cost\\w*|price|free|pay\\w*|paid|money|charges?)\\b',
    text: [
      'Smart Mail is free for students. It runs on free plans of Google, Cloudflare and Render.',
      'Its AI is either Anthropic\'s Claude (a paid service the owner sets up) or Groq\'s free AI.'
    ] },
  { id: 'problems', title: 'Something not working?',
    match: '\\b(not working|broken|bugs?|problems?|issues?|errors?|stuck|crash\\w*)\\b',
    text: [
      'Reload the page or reopen the app. If mail stops updating, sign out and sign in again from Settings.',
      'Problems and ideas go to the owner.'
    ] }
];

// Order for answers without the AI: the first topic whose words match wins; "about" is the fallback.
var GUIDE_FAQ_ORDER = ['members', 'admins', 'privacy', 'move', 'otp', 'scam', 'junk', 'notify', 'install', 'galaxy', 'cost', 'signin',
  'search', 'assistant', 'calendar', 'today', 'reading', 'customize', 'problems', 'about'];

function guideTopicById_(id) {
  for (var i = 0; i < GUIDE_TOPICS.length; i++) if (GUIDE_TOPICS[i].id === id) return GUIDE_TOPICS[i];
  return null;
}
function guideText_(topic) { return topic.text.join('\n'); }

// The topic for a question about the app (never null).
function guideTopic_(question) {
  var q = String(question || '');
  for (var i = 0; i < GUIDE_FAQ_ORDER.length; i++) {
    var t = guideTopicById_(GUIDE_FAQ_ORDER[i]);
    if (t && new RegExp(t.match, 'i').test(q)) return t;
  }
  return guideTopicById_('about');
}

// Plain text for the AI's <app_guide>: one line per topic.
function guidePrompt_() {
  return GUIDE_TOPICS.map(function (t) {
    return t.title + ': ' + t.text.map(function (line) { return line.replace(/^- /, '• '); }).join(' ').replace(/\*\*/g, '');
  }).join('\n');
}

// HTML for the Help page (escaped; **bold** and "- " bullets only).
function guideHtml_(topic) {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function inline(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'); }
  var out = [], inList = false;
  topic.text.forEach(function (line) {
    var bullet = /^- (.*)$/.exec(line);
    if (bullet && !inList) { out.push('<ul>'); inList = true; }
    if (!bullet && inList) { out.push('</ul>'); inList = false; }
    out.push(bullet ? '<li>' + inline(bullet[1]) + '</li>' : '<p>' + inline(line) + '</p>');
  });
  if (inList) out.push('</ul>');
  return out.join('');
}

if (typeof module !== 'undefined') module.exports = { GUIDE_TOPICS: GUIDE_TOPICS, GUIDE_FAQ_ORDER: GUIDE_FAQ_ORDER, guideTopic_: guideTopic_, guideText_: guideText_, guidePrompt_: guidePrompt_, guideHtml_: guideHtml_ };
