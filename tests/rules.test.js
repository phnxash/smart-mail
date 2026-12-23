// Tests for the sorting rules. Run with:  node tests/rules.test.js
const assert = require('assert');
const { classifyEmail, findOtpCode, SECTIONS } = require('../backend/Rules.js');

const cases = [
  ['End semester examination timetable released', 'coe@srmap.edu.in', 'Dear students, the end sem exam timetable is attached.', false, SECTIONS.ACADEMICS],
  ['Hall tickets available', 'Examinations <exams@srmap.edu.in>', 'Download your hall ticket from the portal.', false, SECTIONS.ACADEMICS],
  ['Holiday on account of Diwali', 'registrar@srmap.edu.in', 'The university will remain closed. Classes resume Monday.', false, SECTIONS.ACADEMICS],
  ['Fee payment last date', 'accounts@srmap.edu.in', 'Pay the tuition fee before 20 Dec to avoid fine.', false, SECTIONS.ACADEMICS],
  ['Low attendance warning', 'fa@srmap.edu.in', 'Your attendance in CSE101 is below 75%.', false, SECTIONS.ACADEMICS],
  ['HackSRM 2027 - 36 hour hackathon!', 'Coding Club <codingclub@srmap.edu.in>', 'Register now at https://forms.gle/abc. Team size 2-4. Prize pool 50k.', false, SECTIONS.OPPORTUNITIES],
  ['Volunteers needed for Tech Fest', 'events@srmap.edu.in', 'Interested students can register for volunteering at the fest.', false, SECTIONS.OPPORTUNITIES],
  ['Smart India Hackathon on Unstop', 'Unstop <noreply@unstop.com>', 'Participate in this hackathon. Registration closes soon.', true, SECTIONS.OPPORTUNITIES],
  ['Your OTP for login', 'noreply@bank.com', 'Your OTP is 482913. Do not share it with anyone.', false, SECTIONS.OTP],
  ['123456 is your verification code', 'GitHub <noreply@github.com>', 'Use this code to verify your account.', false, SECTIONS.OTP],
  ['Admissions open for MBA 2027', 'admissions@otheruni.edu', 'Apply for admission now! Limited time scholarship test. Hurry, seats filling fast.', true, SECTIONS.JUNK],
  ['50% off all courses this weekend', 'promo@coursesite.com', 'Enroll now and get a big discount. Use coupon SAVE50. Unsubscribe here.', true, SECTIONS.JUNK],
  ['Weekly newsletter', 'news@techblog.com', 'Here is your weekly newsletter. Shop now for deals. Unsubscribe.', true, SECTIONS.JUNK],
  ['Hi', 'friend@gmail.com', 'Are you coming tomorrow?', false, SECTIONS.PERSONAL],
  // Personal: mail written by real people.
  ['Hello', '"Parthiv Atthuluri | AP26110099999" <varun_testname_ab@srmap.edu.in>', 'hi', false, SECTIONS.PERSONAL],
  ['Re: CSE101_Unit1_Condensed.pdf', '"Parthiv Atthuluri | AP26110099999" <varun_testname_ab@srmap.edu.in>', 'Thanks, got the notes for the exam.', false, SECTIONS.PERSONAL],
  ['hey', 'Ashish <ashishvegesna@gmail.com>', 'free tomorrow? lets meet', false, SECTIONS.PERSONAL],
  ['Can you share the lab record?', 'Rahul Kumar <rahul_kumar@srmap.edu.in>', 'Need it before class.', false, SECTIONS.PERSONAL],
  ['Security alert', 'Google <no-reply@accounts.google.com>', 'A new sign-in on Windows.', false, SECTIONS.OTP],
  ['[GitHub] Your two-factor recovery codes', 'GitHub <noreply@github.com>', 'Here are your recovery codes. Keep them somewhere safe.', false, SECTIONS.OTP],
  ['Password reset request', 'Instagram <security@mail.instagram.com>', 'Someone asked to reset your password.', true, SECTIONS.OTP],
  ['Exam hall allotment', 'Office of Examinations <exams@srmap.edu.in>', 'Your hall for the end semester exam is attached. Do not share your password.', false, SECTIONS.ACADEMICS],
  ['Notice Regarding Gym Closure', 'Sports Officer <sports.officer@srmap.edu.in>', 'The gym will be closed on Sunday.', false, SECTIONS.ACADEMICS],
  ['Weekly digest', 'Priya <priya@substack.com>', 'This week in tech. Unsubscribe.', true, SECTIONS.OTHER],
  ['Your Google account was signed in', 'no-reply@accounts.google.com', 'New sign-in on Windows.', false, SECTIONS.OTP],
  // Real cases from the first dry run (18 Dec 2026).
  ['Due tomorrow: "C programming course project"', '"Teacher (Classroom)" <no-reply@classroom.google.com>', 'Your teacher posted a new assignment.', false, SECTIONS.ACADEMICS],
  ['Internal Marks Updates', '"Campus Training (Classroom)" <no-reply@classroom.google.com>', 'New announcement', false, SECTIONS.ACADEMICS],
  ['Re: Fraudulent alert: || Fake communication about placements, Internships', 'Career Services <crcs@srmap.edu.in>', 'Students are informed that fake messages about internships and registration fees are circulating.', false, SECTIONS.ACADEMICS],
  ['Invitation - Premiere of a Film by Our Student Film Club', 'Director Student Affairs <director.sa@srmap.edu.in>', 'All students are invited to the premiere at the auditorium.', false, SECTIONS.OPPORTUNITIES],
  ['Reel Rush - December Edition | Bigger Opportunities, More Prizes!', 'Director Student Affairs <director.sa@srmap.edu.in>', 'After your exams, make a reel and win. Results announced in January.', false, SECTIONS.OPPORTUNITIES],
  ['Spotlight on SRM-AP Thought Leadership: Ideas That Shape Tomorrow', 'Director Communications <director.comm@srmap.edu.in>', 'Read what our faculty wrote over the holiday season.', false, SECTIONS.OTHER],
  ['Join ACM India Winter School 2026', 'Communications <communications@srmap.edu.in>', 'Applications open for the winter school.', false, SECTIONS.OPPORTUNITIES],
  ['Revised Schedule of End Term Examinations', 'Examination Coordinator <fc.exams@srmap.edu.in>', 'The revised exam schedule is attached.', false, SECTIONS.ACADEMICS],
  // Safety: college mail with sale-like words must never be junk.
  ['Canteen discount offer for students', 'admin@srmap.edu.in', 'Special offer and discount this week. Limited time!', false, SECTIONS.OTHER],
  // Edge cases from the redesign brief: GitHub security mail, teachers, forwards, newsletters, scholarships.
  ['[GitHub] A third-party OAuth application has been added to your account', 'GitHub <noreply@github.com>', 'A third-party OAuth application (Netlify) was recently authorized to access your account.', true, SECTIONS.OTP],
  ['[me/app] Dependabot alert: critical severity vulnerability', 'GitHub <noreply@github.com>', 'A security vulnerability was found in a dependency.', true, SECTIONS.OTP],
  ['[GitHub] Your personal access token has expired', 'GitHub <noreply@github.com>', 'The token you created has expired.', false, SECTIONS.OTP],
  ['New assignment: Lab 4 Pointers', '"Dr. K. Rao (Classroom)" <no-reply@classroom.google.com>', 'Due Dec 28, 11:59 PM. Open assignment.', false, SECTIONS.ACADEMICS],
  ['CSE101 quiz 2 on Monday', 'Dr. Kiran Rao <kiran.rao@univ.edu>', 'Dear students, quiz 2 covers unit 3.', false, SECTIONS.ACADEMICS],
  ['Fwd: Summer internship 2027 applications open', 'Ravi Teja <ravi@gmail.com>', '---------- Forwarded message ---------\nFrom: Careers <careers@company.com>\n\nApply for our summer internship. Stipend 30k.', false, SECTIONS.OPPORTUNITIES],
  ['Fwd: photos', 'Ravi Teja <ravi@gmail.com>', '---------- Forwarded message ---------\nFrom: Mom <mom@gmail.com>\n\nhere are the photos', false, SECTIONS.PERSONAL],
  ['This week in JavaScript #412', 'JavaScript Weekly <jsw@cooperpress.com>', 'The latest JS news. Read online. Unsubscribe.', true, SECTIONS.OTHER],
  ['Merit scholarship 2027: apply by 10 Jan', 'Scholarships Cell <scholarships@univ.edu>', 'Students with CGPA above 8 can apply for the merit scholarship.', false, SECTIONS.OPPORTUNITIES],
];

let passed = 0;
cases.forEach(([subject, from, body, hasUnsubscribe, expected]) => {
  const got = classifyEmail({ subject, from, body, hasUnsubscribe }, {});
  try {
    assert.strictEqual(got.section, expected);
    passed++;
  } catch (e) {
    console.log(`FAIL: "${subject}" -> ${got.section} (expected ${expected}). Why: ${got.reason}`);
  }
});

// Corrections are remembered and always win.
const fixed = classifyEmail({ subject: 'Weekly newsletter', from: 'news@techblog.com', body: 'Shop now deals newsletter', hasUnsubscribe: true }, { 'news@techblog.com': SECTIONS.OPPORTUNITIES });
assert.strictEqual(fixed.section, SECTIONS.OPPORTUNITIES); passed++;

assert.strictEqual(findOtpCode('Your OTP', 'OTP: 482913 valid for 10 min'), '482913'); passed++;
assert.strictEqual(findOtpCode('123456 is your verification code', ''), '123456'); passed++;

// The college follows the signed-in account; personal addresses keep the default.
const R = require('../backend/Rules.js');
assert.strictEqual(R.setCollegeDomain('me@gmail.com'), 'srmap.edu.in'); passed++;
assert.strictEqual(R.setCollegeDomain('student@vit.ac.in'), 'vit.ac.in'); passed++;
assert.strictEqual(classifyEmail({ subject: 'Hall tickets available', from: 'Examinations <exams@vit.ac.in>', body: 'Download your hall ticket from the portal.' }).section, SECTIONS.ACADEMICS); passed++;
R.setCollegeDomain('x@srmap.edu.in');

const total = cases.length + 6;
console.log(`${passed}/${total} tests passed`);
process.exit(passed === total ? 0 : 1);
