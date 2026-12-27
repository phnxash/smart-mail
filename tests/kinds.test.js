// "What exams are coming?" is answered with exams only, never with hackathons or fees. All mail is made up.
const assert = require('assert');
const A = require('../app/assistant.js');
const NOW = new Date(2027, 0, 4, 10).getTime(), at = (d) => new Date(NOW + d * 864e5).toISOString();
const mail = (id, section, subject, days, snippet) => ({ id, section, subject, snippet: snippet || '', from: id + '@srmap.edu.in', fromName: 'Office', date: at(-2), deadline: days == null ? '' : at(days), deadlineLabel: '', reason: '' });
const hack = mail('hack', 'opportunities', 'Upcoming hackathon: registrations open', 2, 'Build in 36 hours, after your exams are over.');
const shop = mail('shop', 'opportunities', 'Arduino workshop', 3), fee = mail('fee', 'academics', 'Semester fee payment', 4);
const lab = mail('lab', 'academics', 'CSE101 worksheet 4', 5, 'Submit the lab record on time.');
const sem = mail('sem', 'academics', 'End Semester Examination timetable', 10), quiz = mail('quiz', 'academics', 'CSE102 Quiz 2', 3);
const undated = mail('undated', 'academics', 'Mid-sem exam dates will be announced', null);
const passed = mail('passed', 'academics', 'Mid-semester exam results', -5);
const ask = (q, list) => A.basicAnswer(q, list, { now: NOW, hidden: {} });
let n = 0;
function check(name, got, want) { n++; assert.deepStrictEqual(got, want, name); }

const noExams = [hack, shop, fee, lab];
['what exams are coming', 'What exams are coming?', 'upcoming exams', 'any exams this week', 'which tests do I have next week', 'when is my exam'].forEach((q) => {
  const r = ask(q, noExams);
  check(q + ': nothing else is listed', r.sources, []);
  n++; assert.match(r.text, /couldn't find any (?:upcoming )?exams/, q);
  check(q + ': quiz and exam are listed, nothing else', ask(q, noExams.concat(quiz, sem)).sources.filter((id) => id !== 'quiz' && id !== 'sem'), []);
});
check('exams include quizzes, soonest first', ask('what exams are coming', noExams.concat(sem, quiz)).sources, ['quiz', 'sem']);
check('exam mail without a date is shown as such', [ask('what exams are coming', noExams.concat(undated)).sources, /no date ahead/.test(ask('what exams are coming', noExams.concat(undated)).text)], [['undated'], true]);
check('an exam that is over is not coming', ask('what exams are coming', noExams.concat(passed)).sources, []);
check('assignments: the worksheet, not the fee', ask('what assignments are due', noExams).sources, ['lab']);
check('hackathons', ask('any hackathons coming up', noExams).sources, ['hack']);
check('no events', ask('any events coming up', [fee, lab]).sources, []);
check('a general question still lists everything', ask('what deadlines are coming up', noExams).sources, ['hack', 'shop', 'fee', 'lab']);
// What the AI reads: no hackathon for an exam question, even when it is on that week or says "upcoming".
['any exams this week', 'upcoming exams'].forEach((q) => {
  check(q + ': the AI gets no workshop', A.search(q, [shop, fee, lab, quiz], { now: NOW }).some((m) => m.section === 'opportunities'), false);
});
check('the exam mail comes first', A.search('upcoming exams', [hack, shop, fee, sem], { now: NOW })[0].id, 'sem');
const quizMail = Object.assign({}, sem, { id: 'quiz9', subject: 'Quiz 3 on Tuesday' });
check('"when is my quiz" gives the quiz, not the semester exam', ask('when is my quiz', [sem, quizMail]).sources, ['quiz9']);
check('"what happened to quiz 3" gives the quiz mail only', ask('what happened to quiz 3', [fee, quizMail, sem]).sources, ['quiz9']);
check('with no quiz, the exam is still shown', ask('when is my quiz', [sem]).sources, ['sem']);
check('hackathons and exams together: both', ['hack', 'sem'].every((id) => A.search('exams and hackathons this week', [hack, sem, fee], { now: NOW }).some((m) => m.id === id)), true);
console.log(n + '/' + n + ' kind-of-question tests passed');
assert.deepStrictEqual(ask('which hackathons can I register for', noExams).sources, ['hack'], '"register" does not bring in workshops and other registrations');
