// Possible scams: mail that offers a job, internship or prize and asks for money or private details gets its own
// section. Real mail that asks for a fee must never land there. All mail is made up.
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = require('../backend/Rules.js');
R.setCollegeDomain('student@srmap.edu.in');
const SCAM = 'Possible scams', OPP = 'Opportunities', COURSES = 'Exams & Academics', PEOPLE = 'Personal', OTHER = 'Other', JUNK = 'Junk';
let failed = 0, n = 0;
function sorts(from, subject, body, want, careful) {
  n++;
  const r = R.classifyEmail({ from, subject, body }, {});
  const ok = [].concat(want).includes(r.section) && (careful === undefined || /^Be careful/.test(r.reason) === careful);
  if (!ok) { failed++; console.log('  FAIL ' + from + ' | ' + subject + '\n    want ' + want + (careful === undefined ? '' : ', careful ' + careful) + ', got ' + r.section + ' (' + r.reason + ')'); }
}

// Asks the student to pay for a job or internship.
sorts('HR Team <hr.careers@quickjobs.example>', 'Congratulations! You are selected for internship', 'You are selected for a work from home internship. Pay a registration fee of Rs 999 today and share your bank account details to confirm your seat.', SCAM);
sorts('Talent Team <offers@brightintern.example>', 'Internship offer letter', 'You have been selected for our summer internship. Pay a refundable security deposit of Rs. 1,500 to receive your offer letter.', SCAM);
sorts('Riya Sharma <riya.hr.example@gmail.com>', 'Internship selection', 'Dear student, you are shortlisted for a data science internship. Kindly pay Rs 499 as registration fee by UPI to confirm.', SCAM);
sorts('Recruitment Desk <desk@nextstep.example>', 'Your job offer', 'Your offer letter is ready. Transfer ₹2,000 for document verification before joining.', SCAM);
sorts('Onboarding <hello@workfast.example>', 'Laptop for your internship', 'We will ship your internship laptop once the refundable amount of INR 3500 is deposited. The laptop deposit is Rs 3500.', SCAM);
sorts('Jobs <jobs@typing.example>', 'Data entry job', 'Simple data entry job. Training kit charges Rs 750 to be paid before you begin.', SCAM);
sorts('Unstop unstop.com <help@evil.example>', 'Internship confirmation', 'You are selected for the internship. Pay the processing fee of Rs 350 now.', SCAM);
// A prize or refund that wants money or bank details.
sorts('Prize Desk <claims@bigprize.example>', 'Lottery result', 'Your number won the lottery. Pay a processing fee of Rs 900 today to claim it.', SCAM);
sorts('Refunds <refunds@tax-pay.example>', 'Refund approved', 'Your refund is approved. Enter your debit card number and ATM PIN within 24 hours.', SCAM);
// Private papers asked for by a free mail address.
sorts('HR Desk <globalhire.hr@gmail.com>', 'Internship onboarding', 'Welcome to the internship. Send your Aadhaar, PAN and bank account number to start.', SCAM);

// Real mail about money.
sorts('Accounts Office <accounts@srmap.edu.in>', 'Semester fee', 'Pay the semester fee of Rs 95,000 by 10 January 2027. Placement registration needs a cleared fee.', [COURSES, OTHER], false);
sorts('Placement Cell <placements@srmap.edu.in>', 'Internship drive', 'Internship drive on 12 January 2027. Pay the placement registration fee of Rs 500 in the ERP.', [OPP, COURSES], false);
sorts('CodeStorm <team@codestorm.example>', 'You are shortlisted for the hackathon finals', 'Your team has been selected for the hackathon finals. Pay the registration fee of Rs 500 per team within 3 days. Winners get internship interviews.', OPP);
sorts('IEEE Student Branch <branch@ieee-chapter.example>', 'Robotics workshop', 'Register for the workshop. Registration fee: Rs 200. Certificates for all.', OPP, false);
sorts('Exam Board <noreply@examboard.gov.in>', 'Recruitment exam', 'Applications open for the recruitment exam. Pay the application fee of Rs 850 by 5 January 2027.', [OPP, COURSES, OTHER], false);
sorts('Internshala <student@updates.internshala.com>', 'New internships for you', 'Apply now. Never pay a registration fee for an internship.', OPP, false);
sorts('Acme Careers <careers@acme.example>', 'Software internship applications open', 'Applications for our summer internship are open. Apply by 30 January 2027. We never charge any fee and will not ask you to pay a deposit.', OPP, false);
sorts('Acme Careers <careers@acme.example>', 'Internship offer', 'You have been selected for the internship. We will pay Rs 25,000 per month. No registration fee.', OPP, false);
sorts('Acme Careers <careers@acme.example>', 'Beware of fake internships', 'Fraudsters are asking students to pay a registration fee for our internship. Beware. We hire only through our website.', [OPP, OTHER, COURSES], false);
sorts('Kiran Rao <kiran.rao@gmail.com>', 'dinner', 'I got the internship da! Pay me Rs 200 for dinner', PEOPLE, false);
sorts('Kiran Rao <kiran.rao@gmail.com>', 'Fwd: Internship selection', 'Is this real? You are selected for the internship. Pay a registration fee of Rs 499.', OPP, true);
sorts('BigShop <orders@bigshop.example>', 'Your order', 'Please pay Rs 499 on delivery for your order.', [OTHER, JUNK], false);

// Not asking for money, but odd: stays where it is, marked "Be careful".
sorts('Acme HR <hr@acme.example>', 'Internship onboarding', 'Welcome to the internship. Send your PAN and bank account number so we can pay your stipend.', OPP, true);
sorts('Careers <jobs@fastcareer.example>', 'Paid internship, no interview', 'Earn 50,000 per month from home. No experience, no interview. Apply for the internship.', OPP, true);
sorts('Google Careers <google.careers@hire-now.example>', 'Google Internship 2027', 'Apply for the Google summer internship. Fill the form with your details.', OPP, true);
sorts('Google Careers <noreply@google.com>', 'Google Internship 2027', 'Apply for the Google summer internship.', OPP, false);

// The student's own choice always wins.
n++;
if (R.classifyEmail({ from: 'Talent <offers@brightintern.example>', subject: 'Internship', body: 'You are selected for the internship. Pay a registration fee of Rs 999.' }, { 'offers@brightintern.example': OPP }).section !== OPP) { failed++; console.log('  FAIL a correction must win'); }

// The app knows the section everywhere, and treats it as mail that needs nothing from you.
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
function check(name, ok) { n++; if (!ok) { failed++; console.log('  FAIL ' + name); } }
check('Gmail label', /'Possible scams': 'scam'/.test(read('app/google.js')) && /'Possible scams': 'scam'/.test(read('backend/Sorter.js')));
check('move is allowed on the server', /scam: 1/.test(read('backend/Api.js')));
check('mail sorted by older rules is read again, old scam mail in Junk too', R.SORT_RULES >= 3 && /Looks like a scam/.test(read('app/google.js')));
['src/app/today-data.js', 'src/app/calendar-items.js', 'src/app/calendar-sync.js', 'src/app/ask.js', 'src/app/mail-actions.js', 'app/deadlines.js', 'app/aiwrite.js', 'app/search.js', 'app/assistant.js', 'backend/Chat.js'].forEach((f) => {
  check('no line in ' + f + ' leaves out Junk but not Possible scams', read(f).split('\n').every((l) => !/section !==? 'junk'|section === 'junk'/.test(l) || /scam/.test(l)));
});

assert.strictEqual(failed, 0, failed + ' of ' + n + ' scam checks failed');
console.log(n + '/' + n + ' possible scam tests passed');
