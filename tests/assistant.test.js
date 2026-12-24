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
  check('A4 due this week = happens from today to Sunday', same(r('what is due this week?'), 'happens', at(2026, 11, 23), at(2026, 11, 28)), r('what is due this week?'));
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

console.log(fail ? fail + ' assistant tests FAILED, ' + pass + ' passed' : pass + '/' + pass + ' assistant tests passed');
process.exit(fail ? 1 : 0);
