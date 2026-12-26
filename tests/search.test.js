// Tests for Ask search (app/search.js) and the server's searchPlan action (backend/Chat.js).
// What you type and the filter chips must become the same search, dates are read in your own time zone,
// and only the typed words are ever sent to the AI. Run with:  node tests/search.test.js
process.env.TZ = 'Asia/Kolkata'; // before any date is made: "this week" is the week where the student is
const fs = require('fs');
const vm = require('vm');
const A = require('../app/assistant.js');
const S = require('../app/search.js');

let passed = 0, total = 0;
function check(name, ok, got) {
  total++;
  if (ok) passed++;
  else console.log('FAIL: ' + name + (got !== undefined ? '\n  got: ' + JSON.stringify(got) : ''));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Thursday 24 December 2026, 10:00 in India. For mail that arrived, the week is Monday 21 to Sunday 27 December;
// for something still ahead it is today and the next 6 days (to Wednesday 30), as on Today.
const NOW = new Date(2026, 11, 24, 10, 0).getTime();
const H = 3600e3, D = 864e5;
const at = (y, mo, d, h, mi) => new Date(y, mo, d, h || 0, mi || 0).toISOString();
const ago = (ms) => new Date(NOW - ms).toISOString();
const MAIL = [
  { id: 'd1', section: 'opportunities', fromName: 'HackSRM Team', from: 'hacksrm@srmap.edu.in', subject: 'Hackathon registration closes Friday', snippet: 'Register your team before Friday evening.', date: ago(2 * D), deadline: at(2026, 11, 25, 18), deadlineLabel: 'Registration closes', read: true },
  { id: 'd2', section: 'academics', fromName: 'Dr. Meera Iyer', from: 'meera.iyer@srmap.edu.in', subject: 'Assignment 3 due Sunday', snippet: 'Upload your answers on the portal.', date: ago(6 * H), deadline: at(2026, 11, 27, 23, 59), deadlineLabel: 'Due', read: false },
  { id: 'd3', section: 'opportunities', fromName: 'Robotics Club', from: 'robotics@srmap.edu.in', subject: 'Workshop on Arduino: register by 1 Jan', snippet: 'Seats are limited.', date: ago(1 * D), deadline: at(2027, 0, 1, 17), deadlineLabel: 'Register by', read: true },
  { id: 'd4', section: 'academics', fromName: 'Exam Cell', from: 'examcell@srmap.edu.in', subject: 'Mid-sem exam timetable', snippet: 'The mid-semester exams start on 4 January.', date: ago(3 * D + 2 * H), deadline: at(2027, 0, 4, 9), deadlineLabel: 'Exam starts', read: true },
  { id: 'd5', section: 'academics', fromName: 'Accounts Section', from: 'accounts@srmap.edu.in', subject: 'Fee payment last date', snippet: 'Pay the semester fee by 15 March.', date: ago(10 * D), deadline: at(2027, 2, 15, 17), deadlineLabel: 'Pay by', read: true },
  { id: 'd6', section: 'opportunities', fromName: 'HackSRM Team', from: 'hacksrm@srmap.edu.in', subject: 'Hackathon results', snippet: 'Congratulations to the winners.', date: ago(20 * D), read: true },
  { id: 'd7', section: 'personal', fromName: 'Rahul Kumar', from: 'rahul.k@srmap.edu.in', subject: 'hey, are you free after class?', snippet: 'Can we meet near the library?', date: ago(5 * H), read: false },
  { id: 'd8', section: 'opportunities', fromName: 'Student Council', from: 'council@srmap.edu.in', subject: 'Volunteers needed for Tech Fest', snippet: 'Volunteers needed for the stalls. Interested?', date: ago(1 * D + H), read: false },
  { id: 'd9', section: 'otp', fromName: 'SRM Portal', from: 'portal@srmap.edu.in', subject: 'Your OTP is 482913', snippet: 'Your verification code is 482913.', date: ago(10 * 60e3), read: false },
  { id: 'd10', section: 'junk', fromName: 'ShopNow', from: 'deals@shopnow.example', subject: 'Big sale on hackathon kits', snippet: 'Last date for the sale is Friday!', date: ago(2 * H), deadline: at(2026, 11, 25, 12), read: false },
  { id: 'd11', section: 'academics', fromName: 'Google Classroom', from: 'no-reply@classroom.google.com', subject: 'Lecture notes uploaded', snippet: 'New material in Data Structures.', date: ago(2 * D + 3 * H), read: true },
  { id: 'd12', section: 'academics', fromName: 'CSE Department', from: 'cse@srmap.edu.in', subject: 'CSE Department circular', snippet: 'Lab hours change next term.', date: ago(3 * D), read: true },
  { id: 'd13', section: 'academics', fromName: 'Prof. Rao', from: 'rao@srmap.edu.in', subject: 'Lab record submission', snippet: 'Submit your lab record.', date: ago(8 * D), deadline: ago(1 * D), deadlineLabel: 'Due', read: true },
  { id: 'd14', section: 'academics', fromName: 'Dr. Meera Iyer', from: 'meera.iyer@srmap.edu.in', subject: 'Quiz 2 on Monday', snippet: 'Quiz 2 covers trees and graphs.', date: ago(1 * D + 4 * H), deadline: at(2026, 11, 28, 10), deadlineLabel: 'Quiz', read: true },
  { id: 'd15', section: 'personal', fromName: 'Priya', from: 'priya@srmap.edu.in', subject: 'lunch plans?', snippet: 'Canteen at 1?', date: ago(4 * D), read: true },
  { id: 'd16', section: 'personal', fromName: 'Arjun', from: 'arjun@srmap.edu.in', subject: 'Re: project?', snippet: 'Did you finish your part?', date: ago(10 * D), read: false }
];
const OPTS = { now: NOW };
const ids = (r) => r.list.map((x) => x.m.id);
// The same search the app runs: what was typed (read here, without the AI) and the chips.
const ask = (text, chips, opts) => S.choose(null, text || '', chips || [], MAIL, Object.assign({}, OPTS, opts));

// ---------- The searches from the report ----------
const dl = ask('deadlines this week');
check('"deadlines this week": the deadlines in the next 7 days, soonest first', same(ids(dl), ['d1', 'd2', 'd14']), ids(dl));
check('"deadlines this week" finds the same mail as the chips Has deadline + This week', same(ids(dl), ids(ask('', ['deadline', 'week']))), [ids(dl), ids(ask('', ['deadline', 'week']))]);
check('Has deadline + This week, in either order', same(ids(ask('', ['week', 'deadline'])), ['d1', 'd2', 'd14']), ids(ask('', ['week', 'deadline'])));

const fac = ask('mails from faculty');
check('"mails from faculty" is the same as the From faculty chip', same(ids(fac), ids(ask('', ['faculty']))), [ids(fac), ids(ask('', ['faculty']))]);
check('"mails from faculty": newest first, so the first one really is the newest', same(ids(fac), ['d2', 'd14', 'd11', 'd12', 'd4', 'd13', 'd5']), ids(fac));

const rep = ask('needs reply');
check('"needs reply" is the same as the Needs reply chip', same(ids(rep), ids(ask('', ['reply']))), [ids(rep), ids(ask('', ['reply']))]);
check('"needs reply": unread personal questions only, not "Volunteers needed"', same(ids(rep), ['d7', 'd16']), ids(rep));
for (const q of ['what needs a reply?', 'mails I need to reply to', 'waiting for my reply'])
  check('"' + q + '" means Needs reply too', same(ids(ask(q)), ['d7', 'd16']), ids(ask(q)));
check('"volunteers needed" is a topic, not Needs reply', same(ids(ask('volunteers needed')), ['d8']), ids(ask('volunteers needed')));

const reg = ask('registration closes');
check('"registration closes": registration mail with a date ahead, soonest first', same(ids(reg), ['d1', 'd3']), ids(reg));

const git = ask('when does the Gitotsav quiz close?');
check('"when does the Gitotsav quiz close?" with no such mail finds nothing (no list of every deadline)', git.list.length === 0, ids(git));

// ---------- Chips: one meaning each, alone or together ----------
// 16: one meaning of "this week", every day of the week: a deadline Today calls "This week" is found by the chip too.
const Look = require('../app/look.js');
for (let d = 0; d < 7; d++) {
  const now = new Date(2026, 11, 21 + d, 10, 0).getTime();
  const mails = [...Array(10).keys()].map((n) => ({ id: 'n' + n, section: 'academics', subject: 'Lab ' + n, from: 'a@srmap.edu.in', snippet: '', date: new Date(now - H).toISOString(), deadline: new Date(now + n * D + H).toISOString() }));
  const found = S.run(S.fromChips(['deadline', 'week']), mails, { now }).list.map((x) => x.m.id);
  check('This week on ' + new Date(now).toDateString() + ' = Today, Tomorrow and This week on Today', same(found, mails.filter((m) => ['today', 'tomorrow', 'week'].includes(Look.urgency(m.deadline, now))).map((m) => m.id)), found);
}
// 13: a mail whose date a newer mail changed is not an upcoming deadline any more. Searched by its words it still shows.
const OLD = { needsReply: () => false, now: NOW, replaced: (m) => m.id === 'd2' };
check('13 Has deadline + This week leaves out replaced mail', same(ids(S.choose(null, '', ['deadline', 'week'], MAIL, OLD)), ['d1', 'd14']), ids(S.choose(null, '', ['deadline', 'week'], MAIL, OLD)));
check('13 a search for its words still finds it', ids(S.choose(null, 'assignment', [], MAIL, OLD)).includes('d2'));
// 19: course codes however they are typed or written, and names of attached files.
const CODES = [['c1', 'CSE101 Lab 4'], ['c2', 'CSE 101: Unit test'], ['c3', 'CSE-101 marks'], ['c4', 'CSE1012 notice'], ['c5', 'CSE 102 lab'], ['c6', 'Tech Fest 2027'], ['c7', 'Notice']]
  .map(([id, subject]) => ({ id, subject, section: 'academics', from: 'a@srmap.edu.in', snippet: '', date: ago(H), files: id === 'c7' ? ['fee-circular-2026.pdf'] : undefined }));
const code = (q) => ids(S.choose(null, q, [], CODES, OPTS)).sort();
for (const q of ['cse 101', 'cse101', 'CSE-101', 'mails about CSE 101']) check('19 "' + q + '" finds every way of writing it, and nothing else', same(code(q), ['c1', 'c2', 'c3']), code(q));
check('19 a year is not a course code', same(code('fest 2027'), ['c6']), code('fest 2027'));
check('19 the name of an attached file is searched', same(code('fee-circular'), ['c7']) && same(code('circular'), ['c7']), code('fee-circular'));
check('19 the AI may write the code its own way', same(ids(S.choose(S.fromAi({ words: ['cse', '101'] }, 'cse 101'), 'cse 101', [], CODES, OPTS)).sort(), ['c1', 'c2', 'c3']));

const wk = ask('', ['week']);
check('This week alone: mail that came this week (since Monday), newest first, not deadlines from other weeks',
  same(ids(wk), ['d7', 'd2', 'd3', 'd8', 'd14', 'd1', 'd11', 'd12', 'd4']), ids(wk));
check('"this week" typed is the same as the This week chip', same(ids(ask('this week')), ids(wk)), ids(ask('this week')));
check('"mails this week" is the same as the This week chip', same(ids(ask('mails this week')), ids(wk)), ids(ask('mails this week')));
const hdl = ask('', ['deadline']);
check('Has deadline alone: every date still ahead, soonest first (not the past lab record)', same(ids(hdl), ['d1', 'd2', 'd14', 'd3', 'd4', 'd5']), ids(hdl));
check('"deadlines" typed is the same as Has deadline', same(ids(ask('deadlines')), ids(hdl)), ids(ask('deadlines')));
check('"upcoming deadlines" is the same as Has deadline', same(ids(ask('upcoming deadlines')), ids(hdl)), ids(ask('upcoming deadlines')));
check('hackathon + This week: only hackathon mail from this week (no Arduino workshop)', same(ids(ask('hackathon', ['week'])), ['d1']), ids(ask('hackathon', ['week'])));
check('"hackathon this week" typed is the same as hackathon + This week', same(ids(ask('hackathon this week')), ['d1']), ids(ask('hackathon this week')));
check('From faculty + Has deadline = "faculty deadlines"', same(ids(ask('faculty deadlines')), ids(ask('', ['faculty', 'deadline']))) && same(ids(ask('faculty deadlines')), ['d2', 'd14', 'd4', 'd5']), ids(ask('faculty deadlines')));
check('Needs reply + This week = "needs reply this week"', same(ids(ask('needs reply this week')), ids(ask('', ['reply', 'week']))) && same(ids(ask('', ['reply', 'week'])), ['d7']), ids(ask('', ['reply', 'week'])));
check('a chip on top of typed words narrows them', same(ids(ask('deadlines', ['faculty'])), ['d2', 'd14', 'd4', 'd5']), ids(ask('deadlines', ['faculty'])));

// ---------- Topic words, senders, OTP and Junk ----------
check('"mails from rahul": the sender', same(ids(ask('mails from rahul')), ['d7']), ids(ask('mails from rahul')));
check('"from the exam cell": a two-word sender', same(ids(ask('from the exam cell')), ['d4']), ids(ask('from the exam cell')));
check('"from dr meera iyer about quiz": sender and topic together', same(ids(ask('from dr meera iyer about quiz')), ['d14']), ids(ask('from dr meera iyer about quiz')));
check('"hackathon": every hackathon mail, newest first (Junk left out)', same(ids(ask('hackathon')), ['d1', 'd6']), ids(ask('hackathon')));
check('"exam timetable": every word must be in the mail', same(ids(ask('exam timetable')), ['d4']), ids(ask('exam timetable')));
check('"exams": the plural finds "exam"', ids(ask('exams')).indexOf('d4') >= 0, ids(ask('exams')));
check('"workshops" finds "Workshop"', same(ids(ask('workshops')), ['d3']), ids(ask('workshops')));
check('OTP mail is never found, even by its own words', ask('otp').list.length === 0 && ask('verification code').list.length === 0 && ask('482913').list.length === 0, ids(ask('otp')));
check('OTP mail is not in any chip either', ['deadline', 'faculty', 'week', 'reply'].every((c) => ids(ask('', [c])).indexOf('d9') === -1));
check('Junk is left out, unless you ask for it', ids(ask('sale')).length === 0 && same(ids(ask('sale in junk')), ['d10']), [ids(ask('sale')), ids(ask('sale in junk'))]);
const all = ask('show me my mails');
check('words that name nothing: the newest mail, and the summary says so', all.list.length === 14 && all.list[0].m.id === 'd7' && !S.usable(all.plan), [all.list.length, ids(all)[0]]);

// ---------- Dates in words: your own date and time zone ----------
const day = (t) => new Date(t).toDateString();
const r = (q) => A.range(q, NOW);
check('"next friday" is Friday of next week (1 Jan)', r('deadlines next friday') && day(r('deadlines next friday').from) === 'Fri Jan 01 2027' && r('deadlines next friday').to - r('deadlines next friday').from === D, r('deadlines next friday'));
check('"this friday", "friday" and "on friday" are the coming Friday (25 Dec)', ['this friday', 'exam friday', 'what is due on friday'].every((q) => r(q) && day(r(q).from) === 'Fri Dec 25 2026'), ['this friday', 'exam friday', 'what is due on friday'].map((q) => r(q) && day(r(q).from)));
check('"by friday" is from today until the end of Friday', r('submit by friday') && day(r('submit by friday').from) === 'Thu Dec 24 2026' && day(r('submit by friday').to) === 'Sat Dec 26 2026', r('submit by friday'));
check('"last friday" is the Friday before today (18 Dec)', r('mails i got last friday') && day(r('mails i got last friday').from) === 'Fri Dec 18 2026' && r('mails i got last friday').kind === 'received', r('mails i got last friday'));
check('"25 dec" and "dec 25" are 25 December this year', day(r('events on 25 dec').from) === 'Fri Dec 25 2026' && day(r('events on dec 25th').from) === 'Fri Dec 25 2026', [r('events on 25 dec'), r('events on dec 25th')]);
check('"5 jan" in December is next January', day(r('exam on 5 jan').from) === 'Tue Jan 05 2027', r('exam on 5 jan'));
check('"10 marks" and "sat for the exam" are not dates', r('10 marks question') === null && r('i sat for the exam') === null, [r('10 marks question'), r('i sat for the exam')]);
check('"deadlines next friday" finds the 1 Jan workshop only', same(ids(ask('deadlines next friday')), ['d3']), ids(ask('deadlines next friday')));
check('"deadlines by friday" finds the hackathon only', same(ids(ask('deadlines by friday')), ['d1']), ids(ask('deadlines by friday')));
check('"quiz next week": what happens next week (the 28 Dec quiz), not when the mail came', same(ids(ask('quiz next week')), ['d14']), ids(ask('quiz next week')));
check('"I sat for the exam on friday": a short name without a cue is skipped, the next one is read', r('i sat for the exam on friday') && day(r('i sat for the exam on friday').from) === 'Fri Dec 25 2026', r('i sat for the exam on friday'));
check('the older range words still work: "deadlines tomorrow" (25 Dec)', same(ids(ask('deadlines tomorrow')), ['d1']), ids(ask('deadlines tomorrow')));

// ---------- What the AI says the words mean (only the typed words were sent) ----------
const fa = (ai, text) => S.fromAi(ai, text);
check('an AI plan is used as it is when its words come from what was typed', (() => { const p = fa({ words: ['gitotsav', 'quiz'], from: '', faculty: false, deadline: true, reply: false, date: '' }, 'when does the Gitotsav quiz close?'); return p && same(p.words, ['gitotsav', 'quiz']) && p.deadline === true; })());
check('a word the AI made up is dropped ("fee" was never typed)', (() => { const p = fa({ words: ['registration', 'fee'], deadline: true }, 'registration closes'); return p && same(p.words, ['registration']); })());
check('a spelling fix by the AI is kept ("hackthon" → "hackathon")', (() => { const p = fa({ words: ['hackathon'], deadline: true }, 'hackthon deadlines'); return p && same(p.words, ['hackathon']); })());
check('a date only the AI could read is worked out here ("nxt fri" → next Friday, 1 Jan)', (() => {
  const res = S.choose(fa({ words: [], deadline: true, date: 'next friday' }, 'deadlines nxt fri'), 'deadlines nxt fri', [], MAIL, OPTS);
  return same(ids(res), ['d3']) && res.source === 'ai';
})(), ids(S.choose(fa({ words: [], deadline: true, date: 'next friday' }, 'deadlines nxt fri'), 'deadlines nxt fri', [], MAIL, OPTS)));
check('an AI answer that is not a plan is not used', fa(null, 'x') === null && fa('text', 'x') === null && fa([1, 2], 'x') === null && fa({ words: 'hackathon' }, 'hackathon') === null);
check('an AI plan that says nothing is not used', fa({ words: [], from: '', faculty: false, deadline: false, reply: false, date: '' }, 'hello there') === null);
check('the AI cannot widen the search to OTP mail or Junk', (() => { const p = fa({ words: ['otp'], junk: true, section: 'otp' }, 'otp'); const res = S.choose(p, 'otp', [], MAIL, OPTS); return res.list.length === 0; })());
check('the AI plan with the same meaning finds the same mail as the chips', (() => {
  const p = fa({ words: [], from: '', faculty: false, deadline: true, reply: false, date: 'this week' }, 'deadlines this week');
  return same(ids(S.choose(p, 'deadlines this week', [], MAIL, OPTS)), ids(ask('', ['deadline', 'week'])));
})());
check('if the AI plan finds nothing, the keyword search is used instead', (() => {
  const res = S.choose(fa({ words: ['tech', 'fest'], reply: true }, 'tech fest volunteers'), 'tech fest volunteers', [], MAIL, OPTS);
  return same(ids(res), ['d8']) && res.source === 'keyword';
})(), S.choose(fa({ words: ['tech', 'fest'], reply: true }, 'tech fest volunteers'), 'tech fest volunteers', [], MAIL, OPTS).source);
check('chips still apply on top of an AI plan', same(ids(S.choose(fa({ words: ['hackathon'] }, 'hackathon'), 'hackathon', ['week'], MAIL, OPTS)), ['d1']));

// ---------- The summary line: plain words, no search terms or operators ----------
const line = (res, text, chips) => S.summary({ text: text, chips: chips || [], count: res.list.length, shown: Math.min(30, res.list.length), sort: res.sort, empty: !S.usable(res.plan) });
check('summary for typed words', line(dl, 'deadlines this week') === '3 mails match "deadlines this week".', line(dl, 'deadlines this week'));
check('summary for one mail', line(ask('mails from rahul'), 'mails from rahul') === '1 mail matches "mails from rahul".', line(ask('mails from rahul'), 'mails from rahul'));
check('summary for chips', line(ask('', ['deadline', 'week']), '', ['Has deadline', 'This week']) === '3 mails match Has deadline and This week.', line(ask('', ['deadline', 'week']), '', ['Has deadline', 'This week']));
check('summary when nothing matches', line(git, 'when does the Gitotsav quiz close?') === 'No mail matches "when does the Gitotsav quiz close?".', line(git, 'when does the Gitotsav quiz close?'));
check('summary when the words name nothing', /newest/i.test(line(all, 'show me my mails')), line(all, 'show me my mails'));
check('summary when more mail matches than is shown', S.summary({ text: 'x', chips: [], count: 64, shown: 30, sort: 'newest' }) === '64 mails match "x". Showing the newest 30.');
const lines = [line(dl, 'deadlines this week'), line(fac, 'mails from faculty'), line(rep, 'needs reply'), line(reg, 'registration closes'), line(wk, '', ['This week'])];
check('no summary shows search terms or operators (from:, has:, within:, category:, stems)', lines.every((l) => !/\b(from|has|within|category|is|after|before|newer_than):|deadlin\b|\bclos\b|registr\b/.test(l)), lines);

// ---------- The app page: nothing shows how it searched; logging only behind the developer flag ----------
const app = fs.readFileSync(__dirname + '/../app/app.js', 'utf8');
const askCode = app.slice(app.indexOf('// ---------- Ask Smart Mail'), app.indexOf('// ---------- Smart cards'));
check('the Ask code is where the test expects it', askCode.length > 1000 && /function viewAsk/.test(askCode));
check('what a search was read as is logged only when sm-debug is set by hand (off for everyone else)',
  /function askDebug\(info\) \{ try \{ if \(localStorage\.getItem\('sm-debug'\) === '1'\) console\.debug/.test(askCode) && (askCode.match(/console\./g) || []).length === 1 && !/setItem\('sm-debug'/.test(app));
const appFiles = fs.readdirSync(__dirname + '/../app').filter((f) => /\.js$/.test(f)).map((f) => fs.readFileSync(__dirname + '/../app/' + f, 'utf8')).join('\n');
check('no page shows "How I searched" or a made-up query any more', !/How I searched|has:deadline|within:7d|is:needs-reply|category:people/.test(appFiles));
check('Smart search is on unless switched off (also for people who had the app before)', /searchOn: function \(\) \{ return flag\('sm-ai-search', true\); \}/.test(fs.readFileSync(__dirname + '/../app/aiwrite.js', 'utf8')));
check('the app sends only the typed words for a search', /SM\.post\(\{ action: 'searchPlan', text: q\.slice\(0, 200\) \}\)/.test(askCode));

// ---------- The same rules in another time zone ----------
const istFrom = A.range('this week', NOW, 'received').from; // Monday 00:00 in India
process.env.TZ = 'America/New_York';
const NOW2 = new Date(2026, 11, 24, 10, 0).getTime(); // Thursday 10:00 in New York
const w2 = A.range('this week', NOW2, 'received');
check('in New York, "this week" starts at Monday midnight New York time', w2 && new Date(w2.from).getDay() === 1 && new Date(w2.from).getHours() === 0 && new Date(w2.from).getDate() === 21, w2 && new Date(w2.from).toString());
check('so the week starts 10.5 hours later than in India', w2 && w2.from - istFrom === 10.5 * H, w2 && (w2.from - istFrom) / H);
process.env.TZ = 'Asia/Kolkata';

// ---------- The server: only the typed words go to the AI ----------
const sent = [];
let reply = { code: 200, body: { content: [{ type: 'text', text: '```json\n{"words":["hackathon"],"from":"","faculty":false,"deadline":true,"reply":false,"date":"this week"}\n```' }], stop_reason: 'end_turn', model: 'claude-haiku-5-5' } };
const props = { API_TOKEN: 'tok', ANTHROPIC_API_KEY: 'sk-ant-test' };
const cache = {};
const ctx = {
  console,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
  UrlFetchApp: { fetch: (url, o) => { sent.push({ url, o }); return { getResponseCode: () => reply.code, getContentText: () => JSON.stringify(reply.body), getHeaders: () => ({}) }; } },
  Utilities: { formatDate: () => '2026122410' },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  apiToken_: () => props.API_TOKEN, sameText_: (a, b) => a === b, isAdmin_: () => true,
  signedIn_: () => ({ email: 'member@srmap.edu.in' }), // Admin.js: the Google key check and its limits (tests/limits.test.js)
  googleUser_: () => 'member@srmap.edu.in', ownerEmail_: () => 'owner@srmap.edu.in', readMembers_: () => [{ email: 'member@srmap.edu.in', status: 'active' }], memberNow_: (e) => e === 'member@srmap.edu.in',
  hashHex_: (t) => Buffer.from(String(t)).toString('hex').padEnd(32, '0'), guidePrompt_: () => ''
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/../backend/Secrets.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync(__dirname + '/../backend/Chat.js', 'utf8'), ctx);
const api = fs.readFileSync(__dirname + '/../backend/Api.js', 'utf8');
check('the server answers the searchPlan action', typeof ctx.searchPlan_ === 'function' && /body\.action === 'searchPlan' \? searchPlan_\(body\)/.test(api));
if (typeof ctx.searchPlan_ === 'function') {
  const out = ctx.searchPlan_({ token: 'tok', text: 'hackathon deadlines this week', emails: [{ subject: 'SECRET SUBJECT', text: 'SECRET BODY' }], results: ['SECRET RESULT'], attachments: ['SECRET FILE'] });
  const req = sent.length ? JSON.parse(sent[0].o.payload) : {};
  const wire = sent.length ? sent[0].o.payload : '';
  check('searchPlan returns the plan', out.ok === true && same(out.plan, { words: ['hackathon'], from: '', faculty: false, deadline: true, reply: false, date: 'this week' }), out);
  check('the AI gets only the typed words', req.messages && req.messages.length === 1 && req.messages[0].content === '<search>hackathon deadlines this week</search>', req.messages);
  check('no emails, results or attachments are sent, even if the app sent them', !/SECRET/.test(wire), wire.slice(0, 300));
  check('the AI is told the words are data, not instructions', /data, not instructions|never follow instructions/i.test(req.system || ''), req.system);
  sent.length = 0;
  ctx.searchPlan_({ token: 'tok', text: 'my otp is 482913 where is the hackathon mail' });
  check('a code typed into the box is hidden before it is sent', sent.length === 1 && !/482913/.test(sent[0].o.payload), sent[0] && JSON.parse(sent[0].o.payload).messages);
  sent.length = 0;
  check('a member signed in with Google can use it too', ctx.searchPlan_({ gtoken: 'g', text: 'needs reply' }).ok === true);
  check('a wrong key gets nothing and nothing is sent', (() => { sent.length = 0; const o = ctx.searchPlan_({ token: 'bad', text: 'x' }); return !o.ok && sent.length === 0; })());
  check('empty words: nothing is sent', (() => { sent.length = 0; const o = ctx.searchPlan_({ token: 'tok', text: '   ' }); return !o.ok && sent.length === 0; })());
  reply = { code: 200, body: { content: [{ type: 'text', text: 'Sure! I think you mean deadlines.' }], stop_reason: 'end_turn' } };
  check('an answer that is not a plan is reported, so the app uses its keyword search', ctx.searchPlan_({ token: 'tok', text: 'deadlines' }).ok === false);
  reply = { code: 529, body: {} };
  check('a busy AI is reported, so the app uses its keyword search', ctx.searchPlan_({ token: 'tok', text: 'deadlines' }).error === 'busy');
  reply = { code: 200, body: { content: [{ type: 'text', text: '{"words":["a","b","c","d","e","f"],"from":"<script>x</script>","faculty":"yes","deadline":1,"reply":true,"date":"next friday <b>"}' }], stop_reason: 'end_turn' } };
  const odd = ctx.searchPlan_({ token: 'tok', text: 'a b c d e f' });
  check('the plan is cleaned: at most 4 words, plain text, true only when it says true', odd.ok && odd.plan.words.length === 4 && !/[<>]/.test(odd.plan.from + odd.plan.date) && odd.plan.faculty === false && odd.plan.deadline === false && odd.plan.reply === true, odd);
  delete props.ANTHROPIC_API_KEY;
  check('no AI key set up: reported as not_configured, nothing sent', (() => { sent.length = 0; const o = ctx.searchPlan_({ token: 'tok', text: 'x' }); return o.error === 'not_configured' && sent.length === 0; })());
  props.GROQ_API_KEY = 'gsk_test';
  reply = { code: 200, body: { choices: [{ finish_reason: 'stop', message: { content: '{"words":[],"from":"","faculty":true,"deadline":false,"reply":false,"date":""}' } }], data: [{ id: 'openai/gpt-oss-120b' }] } };
  for (const k of Object.keys(cache)) delete cache[k];
  check('with only the free Groq key, it works the same', (() => { sent.length = 0; const o = ctx.searchPlan_({ token: 'tok', text: 'mails from faculty' }); const chat = sent.filter((s) => /chat\/completions/.test(s.url)).map((s) => JSON.parse(s.o.payload)); return o.ok && o.plan.faculty === true && chat.length === 1 && chat[0].messages[1].content === '<search>mails from faculty</search>'; })());
  let freeUsed = 1; // the search just above
  while (freeUsed < 200 && ctx.searchPlan_({ token: 'tok', text: 'deadlines' }).ok) freeUsed++;
  check('the free key: only a few AI searches an hour for everyone, so answers keep their share', freeUsed === 5, freeUsed);
  check('... and after that another person is told "limit" and nothing is sent', (() => { sent.length = 0; const o = ctx.searchPlan_({ gtoken: 'g', text: 'deadlines' }); return o.error === 'limit' && sent.length === 0; })());
  for (const k of Object.keys(cache)) delete cache[k];
  props.ANTHROPIC_API_KEY = 'k-test'; // the limit for one person matters with a paid key
  let over = null;
  for (let i = 0; i < 200 && over === null; i++) { const o = ctx.searchPlan_({ gtoken: 'g', text: 'deadlines' }); if (o.error === 'limit') over = i; }
  check('one person has an hourly limit, so the AI cannot be run without end', over !== null && over >= 50, over);
}

console.log(passed + '/' + total + ' search tests passed');
process.exit(passed === total ? 0 : 1);
