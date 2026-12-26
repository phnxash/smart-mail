// Sorting: college offices, interview calls, scams, one-time codes and account passwords. All mail is made up.
const assert = require('assert');
const R = require('../backend/Rules.js');
R.setCollegeDomain('student@srmap.edu.in');
let failed = 0;
function sorts(from, subject, body, want, extra) {
  const r = R.classifyEmail(Object.assign({ from, subject, body }, extra || {}), {});
  if (![].concat(want).includes(r.section)) { failed++; console.log('  FAIL ' + from + ' | ' + subject + ' | ' + body.slice(0, 70) + '\n    want ' + want + ', got ' + r.section + ' (' + r.reason + ')'); }
}
function code(body, want, subject) {
  sorts('x <no-reply@service.com>', subject || 'Login', body, 'OTPs & Codes');
  const got = R.findOtpCode(subject || 'Login', body);
  if (got !== want) { failed++; console.log('  FAIL code in ' + JSON.stringify(body) + ': want ' + want + ', got ' + got); }
}
const COURSES = 'Exams & Academics', OPP = 'Opportunities', PEOPLE = 'Personal', OTP = 'OTPs & Codes', OTHER = 'Other', JUNK = 'Junk', SCAM = 'Possible scams';

// Offices that ask for something by a date.
sorts('Student Affairs <sa@srmap.edu.in>', 'Undertaking', 'Submit the anti-ragging undertaking on or before 5 January 2027.', COURSES);
sorts('Dean <dean@srmap.edu.in>', 'Important', 'All students must report to campus on or before 2 January 2027 without fail.', COURSES);
sorts('Hostel Office <hostel@srmap.edu.in>', 'Room allotment', 'Last date to choose your hostel room is 3 January 2027.', COURSES);
sorts('Transport Office <transport.office@srmap.edu.in>', 'Bus pass', 'Kindly renew your bus pass by 6 January 2027.', COURSES);
sorts('IT Services <itservices@srmap.edu.in>', 'Wi-Fi', 'Please register your laptop on the campus network before 08.01.2027.', COURSES);
sorts('Campus Store <store@srmap.edu.in>', 'New stock', 'College hoodies are now in the store.', OTHER);
sorts('Communications <communications@srmap.edu.in>', 'A visit', 'The minister visited the campus on 20 December 2026.', OTHER);

// An interview call from a company.
sorts('Nimbus Labs Hiring <hiring@nimbuslabs.com>', 'Next step', 'Your interview is on 4 January at 10 AM.', OPP);
sorts('Vyom Careers <careers@vyomtech.in>', 'Update', 'You are shortlisted. The technical interview is scheduled for 7 January 2027.', OPP);
sorts('Daily Read <hello@dailyread.in>', 'Today', 'Read our interview with a famous singer.', [OTHER, JUNK]);
sorts('Ravi Teja <ravi.teja@gmail.com>', 'hey', 'My interview is on 4 January at 10 AM, wish me luck', PEOPLE);

// Scams: never People, never a deadline section (more in scam.test.js).
sorts('Offers <win@lucky-mail.biz>', 'Congratulations! You won', 'You have won Rs 10,00,000. Claim before 30 Dec. Send your bank details.', SCAM);
sorts('Prize Desk <claims@bigprize.win>', 'Lottery result', 'Your number won the lottery. Pay a processing fee of Rs 900 today to claim it.', SCAM);
sorts('Refunds <refunds@tax-pay.in>', 'Refund approved', 'Your refund is approved. Enter your debit card number and ATM PIN within 24 hours.', SCAM);
sorts('Easy Work <easywork11@gmail.com>', 'Earn from home', 'Earn Rs 2,000 per day. Pay a registration charge of Rs 300 by UPI to start today.', SCAM);
// Not scams.
sorts('Unstop <noreply@unstop.com>', 'You won the hackathon!', 'Congratulations, your team won the hackathon prize. Participants can share bank details on the portal.', OPP);
sorts('Kiran Rao <kiran.rao@gmail.com>', 'party', 'we won the match da, send me your bank details for the split', PEOPLE);
sorts('Accounts Office <accounts@srmap.edu.in>', 'Scholarship refund', 'Update your bank account details in the ERP by 4 January 2027 to receive the refund.', [COURSES, OPP]);

// One-time codes.
code('483920 is your Amazon OTP. Do not share it.', '483920');
code('483920 is your one-time password.', '483920');
code('G-483920 is your Google verification code.', '483920');
code('Use 551204 as OTP to complete your payment.', '551204');
code('Enter 7719 as your verification code.', '7719');
code('Your OTP for the finance module of the student portal is 447120. Valid for 3 minutes.', '447120');
code('306482 is your OTP for order 5521 at Kartify.', '306482');
code('OTP: 88213', '88213');
code('Your login code is below.\n\n640118\n\nIt expires in 10 minutes.', '640118');
sorts('Sarathi Bank <estatements@sarathibank.co.in>', 'Statement for October 2026', 'Your statement is attached. The bank never asks for your OTP.', OTHER);

// Account passwords: from a system, not a person, and not a one-time code.
['Your new password is Srm@4829. Change it after login.', 'Username: AP22110 Password: Xy7#kp21', 'Login ID: 22110  Temporary password - Qw!2290'].forEach((b) => {
  sorts('ERP <erp@srmap.edu.in>', 'Your account', b, OTP);
  if (R.findOtpCode('Your account', b)) { failed++; console.log('  FAIL a password is not a code: ' + b); }
  const shown = R.hidePasswords(b);
  if (/4829|kp21|2290/.test(shown)) { failed++; console.log('  FAIL password still shown: ' + shown); }
});
if (R.hidePasswords('The PDF is password protected. Reset your password today.') !== 'The PDF is password protected. Reset your password today.') { failed++; console.log('  FAIL ordinary words changed'); }

assert.strictEqual(failed, 0, failed + ' sorting checks failed');
console.log('Office, interview, scam, code and password sorting OK');
