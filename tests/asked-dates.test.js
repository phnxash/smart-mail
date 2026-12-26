// Dates college mail asks you to act by, in ordinary words ("Fill the form by 30 December"), and dates that
// are not yours to act on ("Results will be announced by 5 January"). All mail here is made up.
const assert = require('assert');
const { findDeadline, extractCardFree } = require('../backend/Extract.js');

const SENT = new Date('2026-12-26T10:00:00+05:30'); // a Saturday
const ist = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16).replace('T', ' ');
const read = (body, subject) => findDeadline({ subject: subject || 'Notice', body: body, date: SENT }, 'academics');
let failed = 0;
function check(body, want, subject) {
  const d = read(body, subject), got = d ? ist(d.iso) : null;
  const ok = want === null ? got === null : !!got && got.startsWith(want);
  if (!ok) { failed++; console.log('  FAIL ' + JSON.stringify(body) + '\n    want ' + want + ', got ' + got); }
}

// The reported examples.
[
  ['Fill the course feedback form by 30 December.', '2026-12-30'],
  ['Complete your course feedback before 30 December.', '2026-12-30'],
  ['All students must confirm their attendance by 28 Dec.', '2026-12-28'],
  ['Collect your ID cards from the office before 30 Dec.', '2026-12-30'],
  ['Update your Aadhaar details in the ERP by 31 December.', '2026-12-31'],
  ['Choose your elective subjects in the portal by 2 Jan.', '2027-01-02'],
  ['Send your project team details by 29 December.', '2026-12-29'],
  ['Fill the hostel renewal form by 31st Dec.', '2026-12-31'],
  ['Download your hall ticket before 15 January 2027.', '2027-01-15'],
  ['Report to Block C by 9:30 AM on 18 January 2027.', '2027-01-18 09:30'],
  ['Submit your record by 9:30 AM on 5 January 2027.', '2027-01-05 09:30'],
  ['Results will be announced by 5 January.', null],
  ['Last date without fine: 10 January 2027\nLast date with fine: 20 January 2027', '2027-01-10'],
  ['Submit the anti-ragging undertaking on or before 5 January 2027.', '2027-01-05'],
  ['All students must report to campus on or before 2 January 2027 without fail.', '2027-01-02'],
  ['Last date to choose your hostel room is 3 January 2027.', '2027-01-03']
].forEach((c) => check(c[0], c[1]));

// More ways to ask, written for this test.
[
  ['Kindly return all library books before 4 January 2027.', '2027-01-04'],
  ['Dear Students,\n\nPlease link your bank account to the scholarship portal by Tuesday, 5 January 2027.\n\nRegards,\nAccounts', '2027-01-05'],
  ['You are requested to vacate your rooms by 11 AM on 30 December.', '2026-12-30 11:00'],
  ['Students should clear their mess dues, and the receipt has to be shown to the warden by 6 Jan.', '2027-01-06'],
  ['Do not forget to upload your photograph before 8 January.', '2027-01-08'],
  ['Hosteller details need to be verified by 7 Jan 2027.', '2027-01-07'],
  ['Meet your mentor and sign the form by 5 PM tomorrow.', '2026-12-27 17:00'],
  ['Bring two passport photos to Room 204 before noon on 4 January.', '2027-01-04 12:00'],
  ['Every class representative has to nominate one volunteer by 09.01.2027.', '2027-01-09'],
  ['The list is out. Verify your name in it by 3 Jan.', '2027-01-03'],
  ['Pay the bus fee by 12 January without fine, or by 19 January with a fine of Rs 200.', '2027-01-12'],
  ['Library dues: without late fee till 8 January 2027, with late fee till 16 January 2027.', '2027-01-08'],
  ['Last date for payment with fine: 20 January 2027', '2027-01-20'],
  ['Join the class group and share your roll number by 17:30 on 29 December.', '2026-12-29 17:30'],
  ['Results will be announced by 5 January. Apply for revaluation before 9 January.', '2027-01-09'],
  // No date to act by.
  ['The new library block will open by 10 January.', null],
  ['We hope to complete the Wi-Fi repairs by 4 January.', null],
  ['Seating plans will be uploaded to the ERP by 6 January.', null],
  ['Do not leave the campus before 30 December.', null],
  ['Marks will be shared with you before 12 January.', null],
  ['The lift in Block A is expected to be repaired by 3 January.', null],
  ['Please note that ID cards will be printed by 8 January.', null],
  ['Fill the form that was shared today. The shortlist will be published by 9 January.', null],
  ['Faculty members must enter the marks by 4 January.', null],
  ['Classes resume on 4 January 2027.', null]
].forEach((c) => check(c[0], c[1]));

// Clear words are sure; the sentence is quoted.
const sure = read('Fill the course feedback form by 30 December.');
if (!sure || !sure.sure || !/Fill the course feedback form/.test(sure.quote)) { failed++; console.log('  FAIL clear words should be sure: ' + JSON.stringify(sure)); }

// The place of an event: a table row, and "Where" with a label.
const venue = (body) => extractCardFree({ subject: 'HackSRM 2027', fromName: 'Club', from: 'club@srmap.edu.in', body: body, links: [], date: SENT }).venue;
[['When: 12 January 2027\nWhere: Main auditorium\nTeams of 2-4', 'Main auditorium'], ['When | 12 January 2027\nWhere | Main auditorium', 'Main auditorium'],
  ['Event | Venue | Date\nQuiz night | LH-05 | 12 January 2027', 'Not mentioned']].forEach((c) => {
  if (venue(c[0]) !== c[1]) { failed++; console.log('  FAIL venue of ' + JSON.stringify(c[0]) + ': ' + venue(c[0])); }
});

assert.strictEqual(failed, 0, failed + ' date checks failed');
console.log('Asked-by dates OK');
