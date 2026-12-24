// Tests for the free card extractor. Run with:  node tests/extract.test.js
const assert = require('assert');
const { extractCardFree } = require('../backend/Extract.js');

const sent = '2026-12-18T10:00:00+05:30';
let passed = 0, total = 0;
function check(name, got, expected) {
  total++;
  try { assert.strictEqual(got, expected); passed++; } catch (e) { console.log(`FAIL ${name}: got "${got}", expected "${expected}"`); }
}
function has(name, got, part) {
  total++;
  if (String(got).toLowerCase().includes(part.toLowerCase())) passed++; else console.log(`FAIL ${name}: "${got}" does not contain "${part}"`);
}

const hack = extractCardFree({
  subject: 'HackSRM 2027: 36-hour hackathon | Registrations open',
  fromName: 'Coding Club', from: 'codingclub@srmap.edu.in', date: sent,
  body: 'Dear Students,\nThe Coding Club is organising a 36-hour hackathon for all first and second year students.\n' +
    'Date: 10th January 2027, 9:00 AM\nVenue: Main Auditorium, SRM AP\nTeam size: 2-4 members\n' +
    'Prize pool of Rs. 50,000 for the winners.\nRegistration is free of cost.\nLast date to register: 5th January 2027\n' +
    'Eligibility: B.Tech students of all branches\nRegister here: https://forms.gle/abc123',
  links: ['https://forms.gle/abc123']
});
check('event', hack.event_name, 'HackSRM 2027');
check('organiser', hack.organiser, 'Coding Club');
has('date', hack.date_time, '10th January 2027');
has('deadline', hack.registration_deadline, '5th January 2027');
has('venue', hack.venue, 'Main Auditorium');
check('team', hack.team_size, '2-4 members');
check('cost', hack.cost, 'Free');
has('prize', hack.prizes, '50,000');
has('eligibility', hack.eligibility, 'B.Tech');
check('form', hack.form_link, 'https://forms.gle/abc123');
check('deadline iso', hack.deadline_iso.slice(0, 10), '2027-01-05');

// Nothing in the email -> Not mentioned, never guessed.
const bare = extractCardFree({ subject: 'Christmas cake mixing', fromName: 'Student Affairs', body: 'Join us for fun and celebration with everyone on campus this week.', links: [], date: sent });
check('bare date', bare.date_time, 'Not mentioned');
check('bare deadline', bare.registration_deadline, 'Not mentioned');
check('bare form', bare.form_link, 'Not mentioned');
check('bare cost', bare.cost, 'Not mentioned');
check('bare team', bare.team_size, 'Not mentioned');
check('bare prizes', bare.prizes, 'Not mentioned');
check('bare iso', bare.deadline_iso, '');

const paid = extractCardFree({ subject: 'Fwd: Arduino workshop', fromName: 'Robotics Club', body: 'Hands-on Arduino workshop on Dec 27, 2026 at 2 pm. Registration fee: Rs. 200 per person. Apply by December 24.', links: [], date: sent });
has('paid cost', paid.cost, '200');
has('paid date', paid.date_time, 'Dec 27, 2026');
has('paid deadline', paid.registration_deadline, 'December 24');
check('paid event', paid.event_name, 'Arduino workshop');

const fwd = extractCardFree({ subject: 'Fwd: IEEE Xplore Challenge', fromName: 'Librarian', date: sent,
  body: '---------- Forwarded message ---------\nFrom: IEEE <x@ieee.org>\nDate: Wed, Dec 17, 2026 at 10:00 AM\nSubject: Challenge\n\nTake the challenge before 31 December 2026 to win an iPad.', links: [] });
check('fwd header date ignored', fwd.date_time, 'Not mentioned');
has('fwd deadline', fwd.registration_deadline, '31 December 2026');
const reply = extractCardFree({ subject: 'Re: Webinar invite', fromName: 'Raju', date: sent,
  body: 'Please share the poster.\n\nOn Fri, Oct 9, 2026 at 4:44 PM Someone <a@b.com> wrote:\n> Join the webinar on 20 Oct 2026.', links: [] });
check('reply quoted date ignored', reply.date_time, 'Not mentioned');

const live = extractCardFree({ subject: 'Smart Mail test: Hackathon registrations open - deadline 30 December 2026', fromName: 'Ashish', date: sent,
  body: 'Hi! This is a test email for the Smart Mail app.\n\nTechFest Hackathon 2026 is open for registration. Teams of 2-4. Prize pool\nRs. 25,000. Venue: Main Auditorium.\nRegistration closes on 30 December 2026. The event is on 5th January 2027\nat 10 am.\n\nYou can delete this email.', links: [] });
check('live name', live.event_name, 'Hackathon registrations open');
has('live date', live.date_time, '10 am');
has('live deadline', live.registration_deadline, '30 December 2026');
has('live prize', live.prizes, '25,000');
check('live venue', live.venue, 'Main Auditorium');

const evil = extractCardFree({ subject: 'Hackathon on unstop', fromName: 'X', date: sent,
  body: 'Register now for the hackathon.', links: ['javascript:alert(1)//unstop.com', 'data:text/html,unstop.com'] });
check('no javascript link', evil.form_link, 'Not mentioned');

// ---------- B1: deadlines for Courses and People mail ----------
// Only a date that a word points at counts; the label says what kind of deadline it is.
{
  const { findDeadline } = require('../backend/Extract.js');
  const due = (section, subject, body) => {
    if (!findDeadline) return 'missing';
    const d = findDeadline({ subject, body, date: sent }, section);
    return d ? d.label + ' ' + new Date(d.iso).toISOString().slice(0, 10) : 'none';
  };
  check('B1 exam date in Courses mail', due('academics', 'Mid-semester exam schedule', 'The mid-semester exams will begin on 22 December 2026.'), 'Exam 2026-12-22');
  check('B1 submission in Courses mail', due('academics', 'DBMS lab', 'Submit your lab record by 23 December 2026.'), 'Submit by 2026-12-23');
  check('B1 fee in Courses mail', due('academics', 'Fee payment reminder', 'Pay the tuition fee before 30 December 2026 to avoid a late fine.'), 'Pay by 2026-12-30');
  check('B1 registration in Courses mail', due('academics', 'Elective registration', 'Last date to register for electives: 28 December 2026.'), 'Register by 2026-12-28');
  check('B1 the action wins over "exam": pay the exam fee', due('academics', 'Exam fee', 'Pay the exam fee by 27 December 2026.'), 'Pay by 2026-12-27');
  check('B1 "exam cell" is the office, not an exam', due('academics', 'Office hours', 'The exam cell will be closed on 24 December 2026.'), 'none');
  check('B1 a date that no word points at is not a deadline', due('academics', 'Classes', 'Classes will resume on 5 January 2027.'), 'none');
  check('B1 People: a clear deadline', due('personal', 'notes', 'Hey, can you send me the notes by 20 December 2026?'), 'Due 2026-12-20');
  check('B1 People: a meeting is not a deadline', due('personal', 'meet', "Let's meet on 28 December 2026 at 4 PM."), 'none');
  check('B1 People: "by" before a name is not a deadline', due('personal', 'photos', 'Photos sent by Rahul on 20 December 2026.'), 'none');
  check('B1 Junk and OTP mail get none', due('junk', 'Sale', 'Pay before 20 December 2026!') + ' ' + due('otp', 'Code', 'Use it before 20 December 2026.'), 'none none');
  check('B1 Opportunities keep the smart-card dates, not this rule', due('opportunities', 'Hackathon', 'Register by 20 December 2026.'), 'none');

  // The server fills in deadlines for mail it already has, a few at a time, and never fetches Junk or OTP mail.
  const vm = require('vm'), fs = require('fs');
  const rows = [
    { id: 'c1', section: 'academics', subject: 'DBMS lab', fromName: 'Dr Rao', from: 'rao@srmap.edu.in', card: '', deadline: '', deadlineLabel: '' },
    { id: 'c2', section: 'academics', subject: 'Classes', fromName: 'Office', from: 'office@srmap.edu.in', card: '', deadline: '', deadlineLabel: '' },
    { id: 'j1', section: 'junk', subject: 'Sale', fromName: 'Shop', from: 'shop@example.com', card: '', deadline: '', deadlineLabel: '' },
    { id: 'o1', section: 'otp', subject: 'Code', fromName: 'Bank', from: 'bank@example.com', card: '', deadline: '', deadlineLabel: '' }
  ];
  const bodies = { c1: 'Submit your lab record by 23 December 2026.', c2: 'Classes will resume on 5 January 2027.', j1: 'Pay before 20 December 2026!', o1: 'Use it before 20 December 2026.' };
  const fetched = [];
  const ctx = { Gmail: { Users: { Messages: { get: (u, id) => { fetched.push(id); return { id }; } } } }, readMail_: () => rows, updateMail_: () => {}, log_: () => {},
    toEmail_: (msg) => ({ subject: rows.find((r) => r.id === msg.id).subject, body: bodies[msg.id], date: new Date(sent) }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Extract.js', 'utf8') + '\n' + fs.readFileSync(__dirname + '/../backend/Cards.js', 'utf8'), ctx);
  ctx.makeMissingCards_(8);
  check('B1 backfill: the lab record gets "Submit by"', rows[0].deadlineLabel + ' ' + (rows[0].deadline ? new Date(rows[0].deadline).toISOString().slice(0, 10) : ''), 'Submit by 2026-12-23');
  check('B1 backfill: checked mail is marked so it is not fetched again', rows[1].card, '{"failed":true}');
  check('B1 backfill: Junk and OTP mail are never fetched', fetched.filter((id) => id === 'j1' || id === 'o1').length, 0);

  // New mail sorted on the server gets its deadline at once (the body is already read) and is marked checked.
  const sorted = [];
  const subj = { n1: 'DBMS lab', n2: 'Notes', n3: 'Big sale', n4: 'Hackathon' };
  const text = { n1: 'Submit your lab record by 23 December 2026.', n2: 'Can you send me the notes by 20 December 2026?', n3: 'Pay before 20 December 2026!', n4: 'Register by 20 December 2026.' };
  const sec = { n1: 'Exams & Academics', n2: 'Personal', n3: 'Junk', n4: 'Opportunities' };
  const sctx = {
    memberBlocked_: () => false,
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => '', setProperty: () => {} }) },
    readMail_: () => [], readCorrections_: () => ({}),
    Gmail: { Users: { getProfile: () => ({ historyId: '7' }), Messages: {
      list: () => ({ messages: Object.keys(subj).map((id) => ({ id })) }),
      get: (u, id) => ({ id, threadId: 't-' + id, labelIds: ['INBOX', 'UNREAD'], snippet: '' }),
      modify: () => {} } } },
    toEmail_: (msg) => ({ from: 'Sender <s@srmap.edu.in>', subject: subj[msg.id], body: text[msg.id], date: new Date(sent) }),
    classifyEmail: (email) => ({ section: sec[Object.keys(subj).find((k) => subj[k] === email.subject)], reason: 'test' }),
    maskCodes_: (x) => x, log_: () => {}, notifyNewMail_: () => {}, addMail_: (list) => { sorted.push(...list); }
  };
  vm.createContext(sctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Extract.js', 'utf8') + '\n' + fs.readFileSync(__dirname + '/../backend/Sorter.js', 'utf8'), sctx);
  sctx.labelId_ = () => 'L';
  sctx.sortNewMail(true);
  const got = (id) => { const m = sorted.find((x) => x.id === id) || {}; return (m.deadlineLabel || '-') + ' ' + (m.deadline ? new Date(m.deadline).toISOString().slice(0, 10) : '-') + ' ' + (m.card || '-'); };
  check('B1 server sort: Courses mail gets its deadline and is marked checked', got('n1'), 'Submit by 2026-12-23 {"failed":true}');
  check('B1 server sort: People mail with a clear deadline', got('n2'), 'Due 2026-12-20 {"failed":true}');
  check('B1 server sort: Junk gets none', got('n3'), '- - -');
  check('B1 server sort: Opportunities are left to the smart cards', got('n4'), '- - -');

  // A moved email is checked again with its new section's rule (else Courses mail moved to Opportunities never gets a card).
  const moved = [{ id: 'a1', from: 'club@srmap.edu.in', section: 'academics', subject: 'Workshop', card: '{"failed":true}', deadline: '', deadlineLabel: '' },
    { id: 'a2', from: 'club@srmap.edu.in', section: 'academics', subject: 'Hackathon', card: '{"failed":true}', deadline: '', deadlineLabel: '' }];
  const mctx = { readMail_: () => moved, updateMail_: () => {}, log_: () => {}, saveCorrection_: () => {}, Gmail: { Users: { Messages: { modify: () => {} } } } };
  vm.createContext(mctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../backend/Sorter.js', 'utf8') + '\n' + fs.readFileSync(__dirname + '/../backend/Api.js', 'utf8'), mctx);
  mctx.labelId_ = () => 'L'; mctx.findMail_ = (id) => moved.find((r) => r.id === id); mctx.bumpMailVer_ = () => {};
  mctx.move_('a1', 'opportunities');
  check('B1 server move: moved mail is checked again', moved.map((r) => r.section + ':' + r.card).join(' '), 'opportunities: opportunities:');

  // The app names the date by its label first: "Pay by" on an "Exam fee" email is a payment deadline.
  const appJs = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
  const itemKind = new Function(appJs.slice(appJs.indexOf('function itemKind('), appJs.indexOf('var KIND_LABEL')) + '; return itemKind;')();
  check('B1 kinds: "Pay by" on an exam-fee email', itemKind({ deadlineLabel: 'Pay by', subject: 'Exam fee' }), 'deadline');
  check('B1 kinds: "Submit by" on a mid-sem lab email', itemKind({ deadlineLabel: 'Submit by', subject: 'Mid-sem lab record' }), 'deadline');
  check('B1 kinds: an exam stays an exam', itemKind({ deadlineLabel: 'Exam', subject: 'Mid-semester exam schedule' }) + ' ' + itemKind({ deadlineLabel: 'Exams start', subject: 'End semester timetable' }), 'exam exam');
  check('B1 kinds: an event stays an event', itemKind({ deadlineLabel: 'Event', subject: 'Robotics workshop' }), 'event');

  // The browser uses the same rule when it sorts new mail and for mail it already has.
  const g = fs.readFileSync(__dirname + '/../app/google.js', 'utf8'), rules = fs.readFileSync(__dirname + '/../app/rules.js', 'utf8');
  check('B1 the browser copy has findDeadline', /findDeadline: findDeadline/.test(rules), true);
  check('B1 Google sign-in sorts Courses and People mail with it', /SMRules\.findDeadline\(/.test(g), true);
  check('B1 Google sign-in checks a moved email again', /x\.card === '\{"failed":true\}'\) x\.card = ''/.test(g), true);
  check('B1 a check that runs while you move mail keeps the move', /m\.card = f\.card/.test(g), true);
  check('B1 an email deleted in Gmail is marked checked, offline is tried again', /e\.status === 404/.test(g) && /e\.status = r\.status; throw e;/.test(g), true);
  check('B1 Google sign-in fills in mail it already has', /function backfillDeadlines\(d\)/.test(g) && /backfillDeadlines\(d\)/.test(g.replace('function backfillDeadlines(d)', '')), true);
}

console.log(`${passed}/${total} extract tests passed`);
process.exit(passed === total ? 0 : 1);
