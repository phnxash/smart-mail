// Sample emails for building and testing the app (Phase 2).
// These are made up. Your real mail replaces them after Phase 1 is approved.
(function () {
  var H = 3600e3, D = 24 * H, now = Date.now();
  function ago(ms) { return new Date(now - ms).toISOString(); }
  function ahead(ms) { return new Date(now + ms).toISOString(); }

  // Dates named in the text are worked out from today, so "by Friday" is always the day the email is really about.
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayOf(iso) { return DAY[new Date(iso).getDay()]; }
  function short(iso) { var d = new Date(iso); return dayOf(iso).slice(0, 3) + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function monthOf(iso) { var d = new Date(iso); return MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function at(days, hour) { var d = new Date(now); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.toISOString(); }
  var LAB = at(2, 17), EXAMS = at(6, 9), WORKSHOP = at(2, 10), QUIZ = at(1, 11), QUIZ_NEW = at(4, 11), HACK = at(14, 9);

  window.SAMPLE_MAIL = [
    { id: 's1', fromName: 'GitHub', from: 'noreply@github.com', subject: '[GitHub] Your two-factor recovery codes',
      snippet: 'Here are your two-factor authentication recovery codes. Keep them somewhere safe.',
      date: ago(3 * H), section: 'otp', read: false, starred: false, pinned: false,
      reason: 'Account security: two-factor' },
    { id: 'c1', body: 'Dear students,\n\nPlease submit your lab record for experiments 1 to 6 by ' + dayOf(LAB) + ' 5 PM in the lab. Late records will not be accepted.\n\nThe format is attached. Sample programs: https://example.com/cse101\n\nRegards,\nDr. Meera Iyer\nDepartment of CSE\n\nOn ' + short(ago(9 * D)) + ', Dr. Meera Iyer wrote:\n> Lab 6 is on file handling.', attachments: [{ name: 'Lab-record-format.txt', type: 'text/plain', size: 64, data: 'TGFiIHJlY29yZCBmb3JtYXQ6CjEuIEFpbQoyLiBQcm9ncmFtCjMuIE91dHB1dAo0LiBSZXN1bHQK' }], fromName: 'Dr. Meera Iyer', from: 'meera.iyer@srmap.edu.in', subject: 'CSE101 lab: submit record by ' + dayOf(LAB),
      snippet: 'Please submit your lab record for experiments 1 to 6 by ' + dayOf(LAB) + ' 5 PM in the lab.',
      date: ago(6 * H), section: 'academics', read: false, starred: false, pinned: false,
      reason: 'Academic words: lab, submit, record, from srmap.edu.in', deadline: LAB, deadlineLabel: 'Submit by' },
    { id: 'p1', fromName: 'Rahul Kumar', from: 'rahul_kumar@srmap.edu.in', subject: 'hey, are you free after class?',
      snippet: 'Want to grab lunch and finish the lab record together? Bring your laptop.',
      date: ago(25 * 60e3), section: 'personal', read: false, starred: false, pinned: false,
      reason: 'Written by a person: Rahul Kumar' },
    { id: 'p2', fromName: 'Sneha Reddy', from: 'sneha_reddy@srmap.edu.in', subject: 'Re: CSE101 notes',
      snippet: 'Thanks for the notes! Sending you the unit 2 summary tonight.',
      date: ago(1 * D + 3 * H), section: 'personal', read: true, starred: true, pinned: false,
      reason: 'Written by a person: Sneha Reddy' },
    { id: 'm1', fromName: 'Office of Examinations', from: 'exams@srmap.edu.in', subject: 'End Semester Examination Timetable - ' + monthOf(EXAMS),
      snippet: 'Dear students, the end semester examination timetable for all first-year B.Tech programmes is attached. Exams begin on the date shown.',
      date: ago(2 * H), section: 'academics', read: false, starred: true, pinned: true,
      reason: 'Academic words: exam, timetable, semester, from srmap.edu.in', deadline: EXAMS, deadlineLabel: 'Exams start' },
    { id: 'm2', html: '<div style="max-width:560px;margin:auto;font-family:Arial,sans-serif"><h2 style="color:#1d4ed8;margin:0 0 8px">HackSRM 2027</h2><p>Hi everyone,</p><p>The <b>Coding Club</b> is back with a <b>36-hour hackathon</b>. Build anything, win prizes worth <b>&#8377;1,00,000</b>.</p><table style="border-collapse:collapse;margin:12px 0"><tr><td style="padding:4px 12px 4px 0;color:#555">When</td><td>' + short(HACK) + ', 9:00 AM</td></tr><tr><td style="padding:4px 12px 4px 0;color:#555">Where</td><td>Main auditorium</td></tr><tr><td style="padding:4px 12px 4px 0;color:#555">Team</td><td>2 to 4 people</td></tr></table><p><a href="https://example.com/hacksrm" style="display:inline-block;background:#1d4ed8;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Register now</a></p><p style="color:#777;font-size:13px">See you there!<br>Coding Club, SRM AP</p></div>', fromName: 'Coding Club', from: 'codingclub@srmap.edu.in', subject: 'HackSRM 2027: 36-hour hackathon, registrations open',
      snippet: 'Build anything in 36 hours. Teams of 2-4. Prize pool of 50,000. Register using the form before the deadline.',
      date: ago(5 * H), section: 'opportunities', read: false, starred: false, pinned: false,
      reason: 'Opportunity words: hackathon, register, team size, forms.gle', deadline: ahead(3 * D + 4 * H), deadlineLabel: 'Registration closes' },
    { id: 'm3', fromName: 'GitHub', from: 'noreply@github.com', subject: 'Your GitHub launch code',
      snippet: 'Here is your verification code. It expires in 10 minutes.',
      date: ago(4 * 60e3), section: 'otp', read: false, starred: false, pinned: false,
      reason: 'Mentions a one-time / verification code' },
    { id: 'm4', fromName: 'Accounts Section', from: 'accounts@srmap.edu.in', subject: 'Reminder: Even semester fee payment',
      snippet: 'This is a reminder to pay the tuition fee for the even semester before the last date to avoid a late fine.',
      date: ago(1 * D), section: 'academics', read: true, starred: false, pinned: false,
      reason: 'Academic words: fee, tuition, fee payment, from srmap.edu.in', deadline: ahead(12 * D), deadlineLabel: 'Fee due',
      attachments: [{ name: 'Fee-circular.pdf', type: 'application/pdf', size: 1000, data: 'JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFs1IDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nID4+CmVuZG9iago0IDAgb2JqCjw8IC9MZW5ndGggNDI4ID4+CnN0cmVhbQpCVCAvRjEgMTEgVGYgMTQgVEwgNTAgODAwIFRkCihTUk0gVU5JVkVSU0lUWSBBUCAtIEFjY291bnRzIFNlY3Rpb24pIFRqClQqIChDaXJjdWxhciBObzogQUNDLzIwMjcvMDkpIFRqClQqIChTdWI6IFR1aXRpb24gZmVlIGZvciB0aGUgRXZlbiBTZW1lc3RlciAtIFJlZy4pIFRqClQqIChTdHVkZW50cyBhcmUgaW5mb3JtZWQgdGhhdCB0aGUgdHVpdGlvbiBmZWUgZm9yIHRoZSBFdmVuIFNlbWVzdGVyKSBUagpUKiAobXVzdCBiZSBwYWlkIG9uIG9yIGJlZm9yZSAxNSBEZWNlbWJlciAyMDI3LCA1OjAwIFBNIHRocm91Z2ggdGhlIEVSUC4pIFRqClQqIChBIGxhdGUgZmluZSBvZiBScyAxMDAgcGVyIGRheSBhcHBsaWVzIGFmdGVyIHRoZSBsYXN0IGRhdGUuKSBUagpUKiAoXChUaGlzIGlzIGEgbWFkZS11cCBzYW1wbGUgZm9yIHRoZSBkZW1vLlwpKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCjUgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSAzIDAgUiA+PiA+PiAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDIxMiAwMDAwMCBuIAowMDAwMDAwNjkxIDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKODE3CiUlRU9GCg==' }] },
    { id: 'm5', fromName: 'Student Affairs', from: 'studentaffairs@srmap.edu.in', subject: 'Volunteers needed for Tech Fest 2027',
      snippet: 'We are looking for volunteers for hospitality, stage and registration desks. Certificates will be given.',
      date: ago(1 * D + 3 * H), section: 'opportunities', read: true, starred: true, pinned: false,
      reason: 'Opportunity words: volunteers, fest, registration', deadline: ahead(8 * D), deadlineLabel: 'Sign-up closes',
      deadlineSure: false, deadlineQuote: 'Sign-ups close next week at the Student Affairs desk' },
    { id: 'm6', fromName: 'Registrar', from: 'registrar@srmap.edu.in', subject: 'Holiday on account of Sankranti',
      snippet: 'The university will remain closed on account of Sankranti. Classes resume as per the academic calendar.',
      date: ago(2 * D), section: 'academics', read: false, starred: false, pinned: false,
      reason: 'Academic words: holiday, academic calendar, classes' },
    { id: 'm7', fromName: 'Unstop', from: 'noreply@unstop.com', subject: 'Smart Coding Challenge: registrations closing soon',
      snippet: 'Participate in the national coding challenge for first and second year students. Free to enter.',
      date: ago(2 * D + 5 * H), section: 'opportunities', read: false, starred: false, pinned: false,
      reason: 'Opportunity words: challenge, participate, unstop.com', deadline: ahead(1 * D + 6 * H), deadlineLabel: 'Registration closes' },
    { id: 'm8', fromName: 'CSE Department', from: 'cse.office@srmap.edu.in', subject: 'Low attendance alert: Programming in C',
      snippet: 'Your attendance in Programming in C is below 75%. Please meet your faculty advisor this week.',
      date: ago(3 * D), section: 'academics', read: true, starred: false, pinned: false,
      reason: 'Academic words: attendance, faculty advisor' },
    { id: 'm9', fromName: 'BestCourses', from: 'promo@bestcourses.example', subject: '70% off all certification courses this weekend!',
      snippet: 'Enroll now and get a huge discount. Use coupon SAVE70. Limited time only.',
      date: ago(3 * D + 2 * H), section: 'junk', read: true, starred: false, pinned: false,
      reason: 'Marketing signs: discount, enroll now, coupon, limited time' },
    { id: 'm10', fromName: 'Some Other University', from: 'admissions@other-uni.example', subject: 'Admissions open for MBA 2027',
      snippet: 'Apply for admission now. Scholarship test this Sunday. Hurry, seats filling fast.',
      date: ago(4 * D), section: 'junk', read: true, starred: false, pinned: false,
      reason: 'Marketing signs: admissions open, mba, scholarship test, hurry' },
    { id: 'm11', fromName: 'Ravi', from: 'ravi.friend@gmail.com', subject: 'Notes for tomorrow?',
      snippet: 'Hey, can you share the maths notes from today? I missed the last class.',
      date: ago(4 * D + 6 * H), section: 'other', read: true, starred: false, pinned: false,
      reason: 'Not sure, so kept safe in Other' },
    { id: 'm12', fromName: 'Robotics Club', from: 'robotics@srmap.edu.in', subject: 'Arduino workshop this ' + dayOf(WORKSHOP),
      snippet: 'Hands-on workshop for beginners. Bring your laptop. Limited seats, register now.',
      date: ago(5 * D), section: 'opportunities', read: true, starred: false, pinned: false,
      reason: 'Opportunity words: workshop, register now, club', deadline: WORKSHOP, deadlineLabel: 'Workshop day' },
    { id: 'm13', fromName: 'Library', from: 'library@srmap.edu.in', subject: 'Book return reminder',
      snippet: 'The book you borrowed is due for return. Please return it to avoid a fine.',
      date: ago(6 * D), section: 'other', read: true, starred: false, pinned: false,
      reason: 'Not sure, so kept safe in Other' },
    { id: 'm14', fromName: 'TechWeekly', from: 'news@techweekly.example', subject: 'This week in tech: newsletter #212',
      snippet: 'Your weekly newsletter with the latest deals and gadget sales. Shop now.',
      date: ago(6 * D + 3 * H), section: 'junk', read: true, starred: false, pinned: false,
      reason: 'Marketing signs: newsletter, deals, sale, shop now' },
    { id: 'm15', fromName: 'Office of Examinations', from: 'exams@srmap.edu.in', subject: 'Mid-semester results published',
      snippet: 'Mid-semester results are now available on the student portal.',
      date: ago(8 * D), section: 'academics', read: true, starred: false, pinned: false,
      reason: 'Academic words: results, mid-sem, semester' },
    // A date that a later email moved: Today shows one item, with the new date (app/deadlines.js).
    { id: 'q1', fromName: 'Dr. Arjun Rao', from: 'arjun.rao@srmap.edu.in', subject: 'CSE102 Quiz 2 on ' + dayOf(QUIZ),
      snippet: 'Quiz 2 covers pointers and arrays. Bring your ID card.',
      date: ago(3 * D), section: 'academics', read: true, starred: false, pinned: false,
      reason: 'Academic words: quiz, from srmap.edu.in', deadline: QUIZ, deadlineLabel: 'Quiz' },
    { id: 'q2', fromName: 'Dr. Arjun Rao', from: 'arjun.rao@srmap.edu.in', subject: 'CSE102 Quiz 2 postponed',
      snippet: 'Quiz 2 is postponed by three days, same time and room. Pointers and arrays only.',
      date: ago(5 * H), section: 'academics', read: false, starred: false, pinned: false,
      reason: 'Academic words: quiz, postponed, from srmap.edu.in', deadline: QUIZ_NEW, deadlineLabel: 'Quiz', change: { kind: 'postponed' },
      deadlineSure: true, deadlineQuote: 'Quiz 2 is postponed by three days, same time and room' }
  ];
})();
