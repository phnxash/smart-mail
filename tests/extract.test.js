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

console.log(`${passed}/${total} extract tests passed`);
process.exit(passed === total ? 0 : 1);
