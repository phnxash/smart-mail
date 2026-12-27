// "Open my recent mail" and writing an email step by step (app/talk.js). All mail is made up.
const assert = require('assert');
const T = require('../app/talk.js');
const at = (h) => new Date(Date.now() - h * 36e5).toISOString();
const mail = (id, from, fromName, hours, extra) => Object.assign({ id, from, fromName, subject: 'S ' + id, date: at(hours), section: 'other', read: true }, extra);
const MAILS = [mail('old', 'exams@srmap.edu.in', 'Exam Office', 50, { section: 'academics' }), mail('new', 'ravi.k@example.com', 'Ravi Kumar', 2, { section: 'personal', read: false }),
  mail('mid', 'ravi.t@example.com', 'Ravi Teja', 9), mail('meena', 'meena@example.com', 'Meena Rao', 20), mail('code', 'no-reply@bank.example', 'Bank', 1, { section: 'otp' }), mail('scam', 'hr@fake.example', 'HR', 1, { section: 'scam' })];
let n = 0;
const eq = (name, got, want) => { n++; assert.deepStrictEqual(got, want, name); };
const ok = (name, v) => { n++; assert.ok(v, name); };
const ids = (q) => { const o = T.openWhat(q, MAILS); return o && o.mails && o.mails.map((m) => m.id); };

// Opening mail.
['open my recent mail', 'Open my latest email', 'open the last mail', 'please open my recent mail which I got', 'can you open my newest mail?'].forEach((q) => { eq(q, ids(q), ['new']); ok(q + ' opens it', T.openWhat(q, MAILS).one); });
['show my recent mails', 'show me my recent mail', 'open my recent mails', 'what are my latest emails?', 'check my inbox'].forEach((q) => { eq(q, ids(q), ['new', 'mid', 'meena', 'old']); ok(q + ' lists', !T.openWhat(q, MAILS).one); });
eq('count', ids('show my last 2 mails'), ['new', 'mid']);
eq('unread', ids('show unread mails'), ['new']);
eq('from someone', ids('open the last mail from meena'), ['meena']);
eq('page', T.openWhat('open my calendar', MAILS).page, '#/calendar');
['show mails about hackathons', 'what exams are coming', 'open the mail from Suresh', 'what is my recent mail about', 'show me the exam timetable', 'when is the fee due?'].forEach((q) => eq('a question: ' + q, T.openWhat(q, MAILS), null));

// Is it a request to write an email?
['write a mail', 'Write someone a mail', 'send an email to Ravi', 'I want to write a mail to my professor', 'compose an email', 'mail Meena about the notes', 'can you draft a mail for leave'].forEach((q) => ok('writes: ' + q, T.mailRequest(q)));
['draft a reply to my latest personal mail', 'did Ravi send a mail to me?', 'mails from last week', 'who wrote the last mail', 'summarise today\'s mail', 'send', 'make a list of deadlines'].forEach((q) => eq('does not write: ' + q, T.mailRequest(q), null));

// A whole conversation.
function talk(lines) { let flow = null, r = null; lines.forEach((q) => { r = T.step(q, flow, MAILS); flow = r && r.flow; }); return r; }
let r = talk(['write someone a mail']);
ok('asks who', /Who is it for/.test(r.say) && r.quick.includes('Cancel'));
r = talk(['write someone a mail', 'meena']);
ok('finds the address by name', /meena@example\.com/.test(r.say) && /What should the email say/.test(r.say));
r = talk(['write a mail to ravi']);
ok('two people: asks which', /more than one/.test(r.say) && r.quick.length === 3);
r = talk(['write a mail to ravi', r.quick[1]]);
eq('the choice', r.flow.to, 'ravi.t@example.com');
ok('unknown name: asks for the address', /couldn't find \*\*Suresh\*\*/.test(talk(['write a mail to Suresh']).say));
r = talk(['write a mail to hod@srmap.edu.in for leave']);
ok('asks what to say about it', /about \*\*leave\*\*/.test(r.say));
r = talk(['write a mail to hod@srmap.edu.in for leave', 'i need leave']);
ok('leave: asks the dates', /Which day/.test(r.say));
r = talk(['write a mail to hod@srmap.edu.in for leave', 'i need leave', 'monday and tuesday']);
ok('leave: asks the reason', /reason/.test(r.say));
const LEAVE = ['write a mail to hod@srmap.edu.in for leave', 'i need leave', 'monday and tuesday', 'fever'];
r = talk(LEAVE);
ok('shows everything and asks first', /Please check this/.test(r.say) && /hod@srmap\.edu\.in/.test(r.say) && /Monday and Tuesday/.test(r.say) && /Fever/.test(r.say) && /Shall I write it/.test(r.say) && !r.write);
r = talk(LEAVE.concat('I will submit the medical certificate'));
ok('a correction is added and asked again', /medical certificate/.test(r.say) && !r.write);
eq('change who', talk(LEAVE.concat('Change who')).flow.step, 'to');
eq('change details', talk(LEAVE.concat('Change details')).flow.step, 'points');
r = talk(LEAVE.concat('Yes, write it'));
eq('only a yes writes it', [r.write.to, /fever/i.test(r.write.points)], ['hod@srmap.edu.in', true]);
eq('cancel stops', talk(LEAVE.concat('Cancel')).flow, null);
ok('all said at once: straight to the check', /Please check this/.test(talk(['write a mail to meena@example.com saying I will bring the lab notes on Friday morning']).say));
eq('a new question in the middle is answered as a question', T.step('what exams are coming?', { step: 'points', to: 'a@b.co', name: '', about: '', points: '', asked: {} }, MAILS), null);
eq('an ordinary question is left alone', T.step('what exams are coming?', null, MAILS), null);

// The draft.
const d = T.draft(r.write || talk(LEAVE.concat('yes')).write, 'Asha');
ok('draft uses only your words', d.to === 'hod@srmap.edu.in' && d.subject === 'Request for leave' && /I need leave\./.test(d.body) && /Reason: Fever\./.test(d.body) && /Asha$/.test(d.body));
const f = talk(LEAVE.concat('yes')).write;
eq('the AI cannot change who it goes to', T.fromAi('<draft to="evil@x.example" subject="Leave">Dear Sir, I need leave on Monday.</draft>', f).to, 'hod@srmap.edu.in');
eq('no draft from the AI', T.fromAi('Sorry, I cannot help.', f), null);

// Exact answers without the AI.
const NOW = Date.now(), F = (q, list) => T.facts(q, list || BOX, NOW, { old: 1 });
const BOX = MAILS.concat(mail('due', 'dean@example.com', 'Dr. Asha Rao', 30, { section: 'academics', deadline: at(-20) }), mail('late', 'x@example.com', 'Fest', 30, { section: 'opportunities', deadline: at(-24 * 20) }), mail('news', 'n@example.com', 'News', 1, { read: false }));
eq('unread count: scam left out', /\*\*2 unread emails\*\*/.test(F('how many unread mails do I have?').text), true);
ok('count in one category', /\*\*1 email\*\* in Opportunities/.test(F('how many mails in opportunities').text));
eq('important: what is due soon, then unread mail, no newsletter', F('what is important today').sources, ['due', 'new']);
ok('nothing urgent', /Nothing urgent/.test(F('anything urgent?', [MAILS[0]]).text));
eq('teachers', F('any mail from my professor?').sources, ['due']);
ok('never deletes', /never delete/.test(F('delete junk mails').text));
['how many mails did Ravi send', 'how many hackathons are there', 'what exams are coming', 'what is important in the fee mail', 'any mail from professor about quiz', 'did sir cancel the class', 'summarise today\'s mail'].forEach((q) => eq('left to the search and the AI: ' + q, F(q), null));

// Everyday questions that used to get an unrelated list of emails.
const DAY = [mail('quiz', 'asha@example.com', 'Dr. Asha Rao', 5, { section: 'academics', subject: 'Quiz 2 postponed to Friday', read: false }), mail('fee', 'accounts@srmap.edu.in', 'Accounts Office', 30, { section: 'academics', subject: 'Semester fee payment', hasAttachment: true }),
  mail('sneha', 'sneha@example.com', 'Sneha Patil', 6, { section: 'personal', subject: 'Notes', snippet: 'Can you send me the lab notes?' }), mail('bye', 'arun@example.com', 'Arun Das', 7, { section: 'personal', subject: 'Thanks', snippet: 'Got it, thanks.' }),
  mail('fake', 'win@prize.example', 'Prize Team', 8, { section: 'scam', subject: 'Internship offer fee', hasAttachment: true }), mail('exam', 'coe@srmap.edu.in', 'Office of Examinations', 40, { section: 'academics', subject: 'Hall tickets' })];
const D = (q) => F(q, DAY);
['did I get any attachment', 'show mails with attachments', 'any mail with a pdf?'].forEach((q) => eq(q, D(q).sources, ['fee']));
['which mails need a reply', 'who is waiting for my reply?', 'do I have to reply to anyone'].forEach((q) => eq(q, D(q).sources, ['sneha']));
['what did I miss', 'catch me up', 'summarise my unread mail', 'what should I do first', "what's new"].forEach((q) => eq(q, D(q).sources, ['quiz']));
['any classes cancelled', 'is anything postponed?', 'was any class cancelled this week'].forEach((q) => ok(q, D(q)));
eq('postponed', D('is anything postponed?').sources, ['quiz']);
ok('no class cancelled', /no mail/i.test(D('any classes cancelled').text) && !D('any classes cancelled').sources.length);
eq('is it real', D('is the semester fee mail real or fake').sources, ['fee']);
ok('names the address, promises nothing', /accounts@srmap\.edu\.in/.test(D('is the semester fee mail real or fake').text) && /official/.test(D('is the semester fee mail real or fake').text));
ok('a scam is called one', /Possible scams/.test(D('is the internship offer a scam').text));
eq('no such mail', D('is the bitcoin mail fake'), null);
['who are you', 'what can you do?'].forEach((q) => ok(q + ': short', D(q).text.length < 420));
['latest from exam office', 'any mail from the exam office', "what's the latest mail from exam office"].forEach((q) => eq(q, D(q).sources, ['exam']));
ok('sums', /mail/.test(D('2+2').text));
eq('a changed email is not listed as current', T.facts('any mail from professor', DAY.concat(mail('q1', 'asha@example.com', 'Dr. Asha Rao', 50, { section: 'academics' })), NOW, { q1: 1 }).sources, ['quiz']);
['when is the class cancelled for the fest', 'reply to Sneha', 'what did I miss in the maths class', 'open the attachment in the fee mail', 'latest from Suresh', '12/01 exam'].forEach((q) => eq('left alone: ' + q, D(q), null));
['how many mails need a reply', 'how many emails have attachments'].forEach((q) => ok(q + ' does not crash', D(q) !== undefined));
console.log(n + '/' + n + ' assistant step tests passed');
