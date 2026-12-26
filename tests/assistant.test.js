// How the Mail Assistant reads questions (app/assistant.js). Run: node tests/assistant.test.js
// The questions come from the audit (Part A of the fix list) and must keep working.
const A = require('../app/assistant.js');
let pass = 0, fail = 0;
function check(name, ok, got) { if (ok) pass++; else { fail++; console.log('FAIL: ' + name + (got !== undefined ? '  (got ' + JSON.stringify(got) + ')' : '')); } }
const kind = q => A.classify(q).kind;

// A1. Real questions are mail questions, even when they contain "time", "day", "rain" or a greeting.
for (const q of ['what time is the Arduino workshop?', 'what day is the HackSRM hackathon?', 'hello, any workshops this week?',
  'is the sports event cancelled due to rain?', 'Good morning! What is due tomorrow?', 'hi, did Rahul reply?', 'when is the fee payment due?',
  'what time does the exam start?', 'what date is the convocation?', 'will the class be held if it rains?'])
  check('A1 mail question: ' + q, kind(q) === 'mail', kind(q));
check('A1 greeting is taken off before searching', A.classify('hello, any workshops this week?').text === 'any workshops this week?', A.classify('hello, any workshops this week?').text);
// The whole message is small talk.
const small = { 'hi': 'greet', 'Hello!': 'greet', 'hey there': 'greet', 'good morning': 'greet', 'hii smart mail': 'greet',
  'how are you?': 'howru', 'hi, how are you doing?': 'howru', "what's up": 'howru',
  'thanks!': 'thanks', 'thank you so much': 'thanks', 'ok': 'thanks', 'bye': 'thanks',
  "I'm fine, thanks": 'fine', 'i am good, what about you?': 'fine',
  'what time is it?': 'date', "what's the date today?": 'date', 'what day is it today': 'date', 'current time': 'date', 'hi, what time is it?': 'date',
  "what's the weather like today?": 'weather', 'will it rain tomorrow?': 'weather', 'is it hot outside': 'weather', 'weather today': 'weather' };
for (const q in small) check('A1 small talk: ' + q, kind(q) === small[q], kind(q));
// The "how do I..." branch: app questions only when they are about the app.
for (const q of ['how do I turn on notifications?', 'how do I move an email to another section?', 'what can you do?', 'who are you',
  'is smart mail free?', 'how do I sign out?', 'can admins see my mail?', 'who can see my mail in smart mail?',
  'how do I unsubscribe from a newsletter?', 'how do I change the theme?', 'what are the sections?'])
  check('A1 app question: ' + q, kind(q) === 'app', kind(q));
for (const q of ['how do I register for HackSRM?', 'how do I reply to the exam cell?', 'how do I get the code for the lab?',
  'Did the exam cell send a free elective notice?', 'how much does the hackathon cost?', 'where is the data structures lab?',
  'is the fest free?', 'who are the members of the coding club?', 'how do I log in to the LMS?', 'how do I install Python for the lab?',
  'any announcements from the exam cell?', 'can I access the lab on Sunday?'])
  check('A1 not an app question: ' + q, kind(q) === 'mail', kind(q));

// A2. A name is saved only from a whole-message statement, never from a question.
check('A2 question does not rename', kind('did Rahul call me today?') === 'mail' && !A.nameStatement('did Rahul call me today?'), A.classify('did Rahul call me today?'));
const names = { 'call me Ravi': 'Ravi', 'my name is Ravi Teja': 'Ravi', 'hi, my name is Sneha.': 'Sneha', 'you can call me Bunny': 'Bunny', "My name's priya": 'Priya' };
for (const q in names) check('A2 name statement: ' + q, A.classify(q).kind === 'name' && A.classify(q).name === names[q], A.classify(q));
for (const q of ['call me later', 'can you call me Ravi?', 'please call me back', 'my name is not Ravi', 'why did he call me yesterday',
  'call me when the results are out', 'Rahul said to call me tomorrow'])
  check('A2 not a name: ' + q, A.classify(q).kind !== 'name', A.classify(q));

// A3. Forgetting needs a whole-message command (and the app asks to confirm).
check('A3 question does not wipe memory', kind('did anyone forget all about the lab?') === 'mail', kind('did anyone forget all about the lab?'));
for (const q of ['forget everything', 'Please clear your memory.', 'can you forget my name?', 'delete your memory', 'forget what I told you'])
  check('A3 forget command: ' + q, kind(q) === 'forget', kind(q));
for (const q of ['Forget everything you remember about me', 'forget all you know about me', 'please forget everything about me', 'delete everything you saved about me', 'Forget what I told you.'])
  check('F20 forget everything: ' + q, kind(q) === 'forget' && A.classify(q).all === true, A.classify(q));
for (const [q, what] of [['forget my roll number', 'roll number'], ['Please forget my hostel', 'hostel'], ['forget my name', 'name']])
  check('F20 forget one thing: ' + q, kind(q) === 'forget' && A.classify(q).what === what, A.classify(q));
for (const q of ['did I forget my roll number in the form?', 'delete my last mail', 'forget my assignment', 'what do you remember about me?', 'delete everything from Amazon'])
  check('F20 not a forget command: ' + q, kind(q) !== 'forget', kind(q));
for (const q of ['I forgot my password', "don't forget the lab record", 'forget about the hackathon', 'did I forget to submit the assignment?', 'how do I clear my memory card?'])
  check('A3 not a forget command: ' + q, kind(q) !== 'forget', kind(q));

// A4. "Next week" and "this week" for things that happen look at deadlines and event dates, not at when mail arrived.
{
  const now = new Date(2026, 11, 23, 10, 0).getTime(); // Wed 23 Dec 2026
  const at = (y, mo, d) => new Date(y, mo, d).getTime(), D = 864e5;
  const r = q => A.range(q, now);
  const same = (x, kind, from, to) => x && x.kind === kind && x.from === from && x.to === to;
  check('A4 exams next week = happens Mon 28 Dec to Mon 4 Jan', same(r('exams next week'), 'happens', at(2026, 11, 28), at(2027, 0, 4)), r('exams next week'));
  check('A4 next month = happens in January', same(r('events next month'), 'happens', at(2027, 0, 1), at(2027, 1, 1)), r('events next month'));
  // The same "this week" as on Today: today and the next 6 days, so on a Saturday Monday's work is still in it.
  check('A4 due this week = happens from today to 6 days ahead', same(r('what is due this week?'), 'happens', at(2026, 11, 23), at(2026, 11, 30)), r('what is due this week?'));
  check('A4 mails from last week = received 14 to 20 Dec', same(r('mails from last week'), 'received', at(2026, 11, 14), at(2026, 11, 21)), r('mails from last week'));
  check('A4 new opportunities this week = received since Monday', same(r('any new opportunities this week?'), 'received', at(2026, 11, 21), at(2026, 11, 28)), r('any new opportunities this week?'));
  check("A4 today's mail = received today", same(r("summarise today's mail"), 'received', at(2026, 11, 23), at(2026, 11, 24)), r("summarise today's mail"));
  check('A4 exams today = happens today', same(r('any exams today?'), 'happens', at(2026, 11, 23), at(2026, 11, 24)), r('any exams today?'));
  check('A4 what did I get yesterday = received', (r('what did I get yesterday?') || {}).kind === 'received', r('what did I get yesterday?'));
  check('A4 what was due yesterday = happens', (r('what was due yesterday?') || {}).kind === 'happens', r('what was due yesterday?'));
  check('A4 anything tomorrow = happens tomorrow', same(r('anything happening tomorrow?'), 'happens', at(2026, 11, 24), at(2026, 11, 25)), r('anything happening tomorrow?'));
  check('A4 no time words = no range', r('what is due?') === null, r('what is due?'));
  const mk = (id, subject, recvDaysAgo, dueDaysAhead, section) => ({ id, subject, from: id + '@srmap.edu.in', fromName: id, snippet: subject,
    date: new Date(now - recvDaysAgo * D).toISOString(), section: section || 'academics', deadline: dueDaysAhead == null ? '' : new Date(now + dueDaysAhead * D).toISOString(), deadlineLabel: 'Due' });
  const mails = [mk('oldnotice', 'Lab record submission', 10, 2), mk('recent', 'Library newsletter', 1, null, 'other'),
    mk('exam', 'End semester exams timetable', 20, 6), mk('lastweek', 'Club meeting notes', 5, null, 'opportunities')];
  const ids = q => A.search(q, mails, { now }).map(m => m.id);
  check('A4 due this week keeps an older notice that is due this week (first)', ids('what is due this week?')[0] === 'oldnotice', ids('what is due this week?'));
  check('A4 exams next week finds the exam received 20 days ago', ids('exams next week')[0] === 'exam', ids('exams next week'));
  check('A4 mails from last week = only mail received last week', JSON.stringify(ids('mails from last week')) === '["lastweek"]', ids('mails from last week'));
}

// A5. Basic mode (no AI) answers what was asked, from the sample mail.
{
  const vm = require('vm'), fs = require('fs');
  // The sample mail is dated from "now". Fix now to a Monday morning so "this week" means the same on every day of the week.
  const NOW5 = new Date(2026, 11, 21, 10, 0).getTime();
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW5); } static now() { return NOW5; } }
  const ctx = { window: {}, Date: FixedDate };
  vm.runInNewContext(fs.readFileSync(__dirname + '/../app/data/sample.js', 'utf8'), ctx);
  const mails = ctx.window.SAMPLE_MAIL;
  const ans = q => A.basicAnswer(A.classify(q).text, mails, { now: NOW5 }) || { sources: [], text: '(null)' };
  const fee = ans('When is the fee payment due?');
  check('A5 fee question answers from the fee mail', fee.sources[0] === 'm4' && /Fee due/.test(fee.text), fee);
  const up = ans('What deadlines are coming up?');
  check('A5 a postponed quiz is listed once, with its new date', up.sources.indexOf('q2') !== -1 && up.sources.indexOf('q1') === -1, up.sources);
  const el = ans('Did the exam cell send a free elective notice?');
  check('A5 free elective notice: not found (no deadline list)', !el.sources.length && /couldn't find/.test(el.text) && /free, elective/.test(el.text), el);
  const lab = ans('Where is the data structures lab?');
  check('A5 data structures lab: not found', !lab.sources.length && /couldn't find where/.test(lab.text) && /structures/.test(lab.text), lab);
  check('A5 Arduino workshop time', JSON.stringify(ans('what time is the Arduino workshop?').sources) === '["m12"]', ans('what time is the Arduino workshop?'));
  check('A5 HackSRM day', ans('what day is the HackSRM hackathon?').sources[0] === 'm2', ans('what day is the HackSRM hackathon?'));
  check('A5 sports event in the rain: not found', !ans('is the sports event cancelled due to rain?').sources.length, ans('is the sports event cancelled due to rain?'));
  check('A5 Rahul: his mail', ans('did Rahul call me today?').sources[0] === 'p1', ans('did Rahul call me today?'));
  const gen = ans('What exams or deadlines are coming up?');
  check('A5 general deadline question lists the deadlines (fee included)', gen.sources.length >= 6 && gen.sources.indexOf('m4') !== -1, gen);
  const ws = ans('hello, any workshops this week?');
  check('A5 workshops this week: only the workshop', JSON.stringify(ws.sources) === '["m12"]', ws);
  for (const q of ['reply to it', 'when is that due?', 'summarise the first one', 'tell me more']) check('A5 follow-up: ' + q, A.isFollowUp(q));
  for (const q of ["Summarise today's mail", 'What exams are coming up?', 'did Rahul call me today?']) check('A5 new question, not a follow-up: ' + q, !A.isFollowUp(q));
  check('A5 a non-topic, non-deadline question is left to the search list', A.basicAnswer("Summarise today's mail", mails, { now: NOW5 }) === null);
  check('A5 chips still work: opportunities this week', A.basicAnswer('Any new opportunities this week?', mails, {}) === null);
  check('A5 chips still work: hackathons to register for', ans('Which hackathons can I still register for?').sources.indexOf('m2') !== -1, ans('Which hackathons can I still register for?'));
  check('A5 short words are whole words', A.search('fee', [{ id: 'x', subject: 'Feedback form', from: 'a@b.c', snippet: '', date: new Date().toISOString(), section: 'other' }]).strong === false);
}

// A1 follow-up. OTP questions get the answer about the OTPs & passwords page (OTP mail is never searched).
// An app question becomes a mail question only when what is left of it, without the app's own words,
// still names an email: "is smart mail free?" stays about the app although Rahul asks "are you free after class?".
{
  const vm = require('vm'), fs = require('fs');
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(__dirname + '/../app/data/sample.js', 'utf8'), ctx);
  const mails = ctx.window.SAMPLE_MAIL;
  const app = q => { const s = A.classify(q); return s.kind === 'app' && !A.aboutMail(s, mails); };
  for (const q of ['where is my OTP?', 'show my latest OTP', 'did I get the verification code?', "what's my one-time password?", 'hi, any new OTPs?'])
    check('A1 OTP question gets the OTP answer: ' + q, app(q) && A.classify(q).topic === 'otp', A.classify(q));
  check('A1 the sample has emails that "free" and "section" match', A.search('free', mails).strong && A.search('section', mails).strong);
  for (const q of ['is smart mail free?', 'how much does smart mail cost?', 'what are the sections?', 'how do I move an email to another section?',
    'who are you', 'how do I change the theme?', 'how do I turn on notifications?'])
    check('A1 stays an app question: ' + q, app(q), A.classify(q));
  for (const q of ['what are the sections in the HackSRM rules?', 'smart mail, show me free workshops', 'can the app find the HackSRM email?'])
    check('A1 the rest names an email, so it is a mail question: ' + q, A.classify(q).kind === 'app' && A.aboutMail(A.classify(q), mails), A.classify(q));
  const rules = A.aboutMail(A.classify('what are the sections in the HackSRM rules?'), mails) || [];
  check('A1 it is searched without the app words: the HackSRM email first, not the "Accounts Section" one', rules[0] && rules[0].id === 'm2', rules.map(m => m.id));
  // The HackSRM email says nothing about rules, so the honest basic answer is "couldn't find" (it used to show the fee reminder).
  const basic = A.basicAnswer(rules.query || '', mails, {}) || { sources: [], text: '' };
  check('A1 the basic answer uses that shorter question too: not the fee reminder, and it says what it looked for',
    basic.sources.indexOf('m4') === -1 && /hacksrm/i.test(basic.text), basic);
  const find = A.aboutMail(A.classify('can the app find the HackSRM email?'), mails) || [];
  const fb = A.basicAnswer(find.query || '', mails, {}) || { sources: [] };
  check('A1 "can the app find the HackSRM email?" answers with the HackSRM email', fb.sources[0] === 'm2', fb);
  for (const q of ['how do I get the code for the lab?', 'I forgot my password'])
    check('A1 not an OTP question: ' + q, A.classify(q).topic !== 'otp', A.classify(q));
}

// A10. A sign-off name is the one the student saved, or one from an address that looks like a name
// (the same rule as the server's, tests/aireply.test.js); otherwise "[Your name]", never someone else's.
{
  const fs = require('fs');
  const cases = { 'ashish_vegesna@srmap.edu.in': 'Ashish', 'ravi.teja@srmap.edu.in': 'Ravi', 'om.prakash@srmap.edu.in': 'Om', 'ravi2004@gmail.com': 'Ravi',
    'SNEHA-K@gmail.com': 'Sneha', 'ap22110010123@srmap.edu.in': '', 'info@srmap.edu.in': '', 'test.student@example.com': '', '': '' };
  for (const e in cases) check('A10 name from ' + (e || '(no address)'), A.nameFromEmail && A.nameFromEmail(e) === cases[e], A.nameFromEmail && A.nameFromEmail(e));
  const chat = fs.readFileSync(__dirname + '/../app/chat.js', 'utf8'), appjs = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
  check('A10 chat.js never signs as Ashish', !/Ashish/.test(chat));
  check('A10 both chat sign-offs fall back to [Your name]', (chat.match(/userName\(\) \|\| '\[Your name\]'/g) || []).length === 2);
  check('A10 chat.js takes the saved, then the profile name, then one from the address', /localStorage\.getItem\(NAME\) \|\| profileName\(\) \|\| Assist\.nameFromEmail\(SM\.me\(\)\)/.test(chat));
  check('A10 the profile name is the Settings one (sm-profile), as app.js keeps it', /getItem\('sm-profile'\)/.test(chat) && /store\.set\('sm-profile'/.test(appjs));
  check('A10 a name the server guessed is not saved as if the student typed it', !/res\.name/.test(chat));
  check('A10 AI writing guesses from the address the same way', /SMAssist\.nameFromEmail\(/.test(appjs));
}

// A11. Stop cancels the request, and the stopped question is not sent to the AI later; an AI error shows its
// reason; questions in Telugu or Hindi are searched like English ones.
{
  const fs = require('fs');
  const chat = fs.readFileSync(__dirname + '/../app/chat.js', 'utf8'), appjs = fs.readFileSync(__dirname + '/../app/app.js', 'utf8'),
    gjs = fs.readFileSync(__dirname + '/../app/google.js', 'utf8');
  check('A11 Stop cancels the request', /stopped = true; if \(ctrl\) ctrl\.abort\(\);/.test(chat) && /\}, \{ signal: ctrl && ctrl\.signal \}\);/.test(chat));
  check('A11 a request can be cancelled in both sign-in modes', /signal: opt && opt\.signal/.test(appjs) && /signal: opt && opt\.signal/.test(gjs));
  check('A11 a stopped question and its "Stopped." are left out of what the AI sees', /!x\.error && !x\.note && !x\.stopped/.test(chat) && /text: 'Stopped\.', stopped: true/.test(chat));
  check('A11 an AI error shows the reason it gave', /res\.detail/.test(chat));
  const tel = A.words('పరీక్ష తేదీ ఎప్పుడు?'), hin = A.words('परीक्षा कब है?');
  check('A11 Telugu words are kept, vowel signs included', tel.indexOf('పరీక్ష') !== -1 && tel.indexOf('తేదీ') !== -1, tel);
  check('A11 Hindi words are kept', hin.indexOf('परीक्षा') !== -1, hin);
  const day = new Date().toISOString();
  check('A11 a Telugu question finds the Telugu email', A.search('పరీక్ష ఎప్పుడు?', [{ id: 't1', subject: 'పరీక్ష షెడ్యూల్ విడుదల', from: 'exam@srmap.edu.in', snippet: '', date: day, section: 'academics' }]).strong === true);
  check('A11 a short word is still a whole word: परी is not inside परीक्षा', A.search('परी', [{ id: 'h1', subject: 'परीक्षा की तारीख', from: 'exam@srmap.edu.in', snippet: '', date: day, section: 'academics' }]).strong === false);
}

console.log(fail ? fail + ' assistant tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' assistant tests passed');
process.exit(fail ? 1 : 0);
