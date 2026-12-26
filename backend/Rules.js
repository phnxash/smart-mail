// Smart Mail - sorting rules.
// Each email gets a score for every section. The highest score wins.
// Safety rules: when unsure, the email goes to "Other", never to "Junk".
// Mail written by a real person goes to "Personal".

// Which version of these rules sorted an email. Raise it when sorting changes: the app then sorts mail already on
// the device again, a few per check (google.js backfillCards). Mail you moved or corrected stays where you put it.
var SORT_RULES = 3;

var COLLEGE_DOMAIN = 'srmap.edu.in'; // default; setCollegeDomain() switches to the signed-in student's own college

// Use the college of the person signed in ("name@xyz.edu.in" -> "xyz.edu.in").
// Personal addresses (gmail.com and the like) keep the default.
function setCollegeDomain(email) {
  var d = String(email || '').toLowerCase().replace(/^[^@]*@/, '').trim();
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && /(\.edu|\.edu\.[a-z]{2}|\.ac\.[a-z]{2})$/.test(d)) COLLEGE_DOMAIN = d;
  return COLLEGE_DOMAIN;
}
function collegeDomain() { return COLLEGE_DOMAIN; }

var SECTIONS = {
  ACADEMICS: 'Exams & Academics',
  OPPORTUNITIES: 'Opportunities',
  PERSONAL: 'Personal',
  OTP: 'OTPs & Codes',
  JUNK: 'Junk',
  SCAM: 'Possible scams',
  OTHER: 'Other'
};

// word -> points. Matched as whole words, case-insensitive.
var ACADEMIC_WORDS = {
  'timetable': 3, 'time table': 3, 'exam': 3, 'exams': 3, 'examination': 3, 'examinations': 3,
  'mid sem': 3, 'mid-sem': 3, 'midsem': 3, 'end sem': 3, 'end-sem': 3, 'semester': 2,
  'hall ticket': 4, 'admit card': 4, 'result': 2, 'results': 2, 'grade': 2, 'grades': 2,
  'cgpa': 3, 'sgpa': 3, 'academic calendar': 4, 'holiday': 3, 'holidays': 3,
  'assignment': 2, 'assignments': 2, 'attendance': 3, 'fee': 2, 'fees': 2, 'tuition': 3,
  'fee payment': 4, 'due date': 1, 'registrar': 1, 'controller of examinations': 4,
  'course registration': 3, 'circular': 2, 'notice': 1, 'class': 1, 'classes': 1,
  'quiz': 2, 'viva': 2, 'lab': 1, 'syllabus': 2, 'reappear': 3, 'supplementary': 2,
  'faculty advisor': 2, 'hostel': 1, 'internal marks': 4, 'marks': 2, 'question paper': 4,
  'due tomorrow': 3, 'course project': 3, 'compensatory working day': 4, 'cla': 2,
  // Official warnings from the college count as official notices.
  'fraud': 3, 'fraudulent': 3, 'fake': 2, 'scam': 3, 'scams': 3, 'beware': 3
};

// College news and PR: these push mail towards Other (never Junk).
var INFO_WORDS = {
  'newsletter': 4, 'thought leadership': 4, 'spotlight': 3, 'alumni achievement': 4,
  'achievement': 2, 'congratulations': 2
};

var OPPORTUNITY_WORDS = {
  'hackathon': 4, 'ideathon': 4, 'datathon': 4, 'club': 2, 'event': 2, 'events': 2,
  'workshop': 3, 'register': 2, 'registration': 2, 'registrations': 2, 'register now': 2,
  'volunteer': 3, 'volunteers': 3, 'volunteering': 3, 'internship': 3, 'internships': 3,
  'competition': 3, 'contest': 3, 'challenge': 2, 'webinar': 2, 'bootcamp': 2, 'fest': 3,
  'seminar': 2, 'guest lecture': 3, 'recruitment': 2, 'auditions': 3, 'prize': 2,
  'prizes': 2, 'prize pool': 3, 'team size': 3, 'participate': 2, 'participants': 2,
  'coding': 1, 'symposium': 3, 'conference': 2, 'talk': 1, 'meetup': 3,
  'opportunity': 2, 'opportunities': 2, 'applications open': 3, 'apply now': 2,
  'winter school': 4, 'winter camp': 4, 'summer school': 4, 'immersion': 3, 'exchange programme': 3,
  'invitation': 2, 'invited': 2, "you're invited": 3, 'inviting': 2, 'join us': 2,
  'open house': 3, 'premiere': 3, 'celebrate': 2, 'celebration': 2, 'show': 1,
  'scholarship': 3, 'scholarships': 3, 'fellowship': 3, 'stipend': 2,
  'selection trials': 4, 'trials': 2, 'case competition': 4, 'job fair': 4, 'win': 1, 'winners': 2
};

// Only used for mail from OUTSIDE the college.
var JUNK_WORDS = {
  'unsubscribe': 1, 'newsletter': 2, 'sale': 2, 'discount': 3, 'offer': 1, '% off': 3,
  'limited time': 3, 'enroll now': 3, 'enrol now': 3, 'buy now': 3, 'shop now': 3,
  'admissions open': 4, 'admission open': 4, 'apply for admission': 4, 'mba': 2,
  'pgdm': 3, 'scholarship test': 3, 'cashback': 3, 'coupon': 3, 'deal': 2, 'deals': 2,
  'course fee': 2, 'masterclass': 2, 'certification course': 3, 'promo': 3,
  'promotion': 2, 'free trial': 3, 'upgrade': 1, 'premium': 1, 'last chance': 3,
  'hurry': 2, 'seats filling': 3, 'early bird': 1
};

// Websites that mostly send real opportunities.
var OPPORTUNITY_SITES = ['unstop.com', 'devfolio.co', 'hack2skill.com', 'mlh.io',
  'devpost.com', 'forms.gle', 'docs.google.com/forms', 'lu.ma', 'internshala.com'];

var SECURITY_PATTERN = /\b(recovery codes?|backup codes?|two[\s-]?factor|2fa|multi[\s-]?factor|security (alert|key|code|notice|warning)|new sign[\s-]?in|new login|sign[\s-]?in attempt|login attempt|unusual (sign[\s-]?in|activity|login)|suspicious (activity|sign[\s-]?in|login)|password (reset|changed|was changed)|reset your password|verify your (email|account|identity)|account (recovery|security|locked)|passkey|app password|personal access token|access token|(ssh|gpg|deploy) key|oauth (app|application)|third[\s-]party (app|application)|authori[sz]ed to access your account|security (vulnerabilit(y|ies)|advisory|advisories)|vulnerability alert|dependabot( security)? alert)\b/i;
function fromCollegePerson_(email) {
  return isCollegeSender_((email.from || '').toLowerCase()) && looksLikePerson_(email);
}
// An account password sent in a mail ("Your new password is ...", "Username: ... Password: ..."). Not a meeting's.
var PASSWORD_VALUE_ = /(\b(?:password|passwd|pwd)\s*(?:is\s*[:\-]?|[:=\-–])\s*)(?!(?:protected|required|expired|changed|reset|incorrect|wrong|not|the|your|a|an|on|in|now|sent|given|same|case|valid|strong|weak|too|about|being|set|safe|secure)\b)(\S*[^\s.,;])/i;
var ACCOUNT_WORDS_ = /\b(?:user ?name|user ?id|login|log in|account|erp|portal|lms|credentials|(?:new|temporary|default|initial) password)\b/i;
var MEETING_WORDS_ = /\b(?:zoom|webex|google meet|microsoft teams|meeting (?:id|link|password))\b/i;
// The preview of a mail never shows a password.
function hidePasswords(text) {
  return String(text || '').replace(new RegExp(PASSWORD_VALUE_.source, 'gi'), '$1••••');
}

// Scams that ask for money or bank details. Each group is one sign; one sign alone means nothing.
var SCAM_SIGNS_ = [
  /\b(?:you(?:'ve| have)? won|has won|have won|won the lottery|lottery|lucky (?:draw|winner)|jackpot|you are selected|been selected)\b|जीता|जीते/i, // a prize out of nowhere
  /\b(?:bank (?:account )?(?:details|number)|bank account|account number|atm pin|upi pin|cvv|debit card|credit card number|aadhaar and pan|pan copy)\b|UPI PIN/i, // private money details
  /\b(?:processing|clearance|registration|refundable|one-?time|gst|release|training kit)\b[^.\n]{0,25}\b(?:fees?|charges?|deposit|amount)\b|\bpay (?:rs\.?|₹|inr)\s?[\d,]+/i, // pay first
  /\b(?:within \d+ (?:hours?|hrs|days?)|claim (?:it |now|before|within|your|the)|only \d+ hours?|start today|act now|limited slots)\b|केवल \d+ घंटे/i, // hurry
  /\b(?:earn|income)\b[^.\n]{0,30}(?:per day|\/ ?day|daily|a day)|\bwork from home\b|\btyping (?:work|job|project)\b|\btax refund\b|\brefund (?:is )?approved\b|\blakhs?\b[^.\n]{0,40}\b(?:won|prize)\b/i // easy money
];
function scamSigns_(text) { return SCAM_SIGNS_.filter(function (re) { return re.test(text); }).length; }

// Mail that offers a job, internship or prize and asks the student for money or private papers -> Possible scams.
var JOB_ = /\b(?:intern(?:s|ships?)?|jobs?|offer letter|work from home|data entry|recruit(?:ment|er|ing)|vacanc(?:y|ies)|hiring|placements?)\b/i;
// "You are selected for the internship", "your offer letter", "confirm your job".
var JOB_OFFER_ = /\b(?:selected|shortlisted|hired|congratulations|welcome to|confirm your|your)\b[^.\n]{0,60}\b(?:intern(?:ship)?|job|offer letter|position|role)\b|\b(?:intern(?:ship)?|job)\b[^.\n]{0,40}\b(?:selection|selected|confirmation|confirmed)\b/i;
var MONEY_ = '(?:₹|\\b(?:rs|inr|rupees)\\b)\\s?\\d';
var FEE_ = '\\b(?:registration|processing|security|refundable|training|joining|onboarding|verification|enrol?ment|confirmation|certificate|laptop|kit|placement|application|one-?time|gst|clearance|release)\\s+(?:kit\\s+)?(?:fees?|charges?|deposit|amount|payment)\\b';
var ASKS_PAY_ = new RegExp('\\b(?:pay|transfer|deposit|remit|send)\\b(?!\\s*:)[^.\\n]{0,50}(?:' + MONEY_ + '|' + FEE_ + ')|' + FEE_, 'i');
// "We will pay", "Rs 20,000 per month", "no registration fee", "beware of", and a friend's "pay me".
var NOT_ASKING_ = /\b(?:we|company|they)\b(?: \w+)? pay\b|\b(?:per|a|every) month\b|\/ ?month\b|\bmonthly\b|\bstipend\b|\bpay me\b|\b(?:beware|fraudsters?|scam(?:s|mers?)?|fake)\b|\b(?:no|not|never|without|don't|zero|nil|free of|waived)\b[^.,;:\n]{0,40}\b(?:pay(?:ing|ment)?|fees?|charges?|deposit)\b/i;
var EVENT_ = /\b(?:hackathons?|contests?|competitions?|workshops?|conferences?|symposium|webinars?|fests?|bootcamps?|olympiads?|exams?|courses?|tournaments?)\b/i;
var WON_ = /\b(?:won|lottery|jackpot|lucky (?:draw|winner))\b/i;
var PRIVATE_ = /\b(?:aadhaar|pan (?:card|copy|number)|bank (?:account|details)|account number|(?:atm|upi) pin|cvv|debit card|credit card number)\b/i;
var FREE_MAIL_ = /^(?:gmail|googlemail|yahoo|outlook|hotmail|live|rediffmail|proton(?:mail)?|icloud)\.[a-z.]+$/;
// Colleges and government offices ask for real fees.
var TRUSTED_ = /\.(?:gov|nic|ac|edu|res)(?:\.in)?$/;
var BIG_NAME_ = /\b(google|microsoft|amazon|infosys|tcs|wipro|accenture|deloitte|ibm|flipkart|adobe|meta|apple|nvidia)\b[^<]{0,20}\b(?:careers?|hr|jobs?|hiring|recruit\w*|talent|internships?)\b/i;
var EASY_JOB_ = /\bno interview\b|\bwithout (?:an )?interview\b|\bearn\b[^.\n]{0,40}\b(?:from home|per day|daily|a day)\b/i;

function fromSite_(domain, sites) {
  return sites.some(function (s) { return domain === s || domain.slice(-(s.length + 1)) === '.' + s; });
}
// The sentence that asks for money, or ''. "Rs. 499" is not the end of a sentence.
function asksToPay_(text) {
  return text.replace(/\brs\.\s*/gi, 'Rs ').split(/[.!?](?=\s|$)|\n/).filter(function (x) {
    return ASKS_PAY_.test(x) && !NOT_ASKING_.test(x);
  })[0] || '';
}
// { scam: why } for Possible scams, { careful: why } for mail that stays where it is with a warning, or null.
function scamCheck_(email, text) {
  var domain = senderDomain_(email.from), person = looksLikePerson_(email);
  if (fromSite_(domain, OPPORTUNITY_SITES) || TRUSTED_.test(domain)) return null;
  var job = JOB_.test(text), offer = JOB_OFFER_.test(text), event = EVENT_.test(text), pay = asksToPay_(text), priv = PRIVATE_.test(text);
  // A friend asking about it ("Fwd: Internship selection") is not the scammer.
  if (person && /^\s*(?:re|fwd?)\s*:/i.test(email.subject || '')) return pay && offer ? { careful: 'asks you to pay for a job or internship. Real companies do not do this.' } : null;
  if (pay && (person ? offer : job && (offer || !event))) return { scam: 'Asks you to pay for a job or internship. Real companies do not do this.' };
  // A prize, refund or easy job that wants money or bank details.
  var signs = scamSigns_(text), easy = SCAM_SIGNS_[4].test(text), won = WON_.test(text), bank = SCAM_SIGNS_[1].test(text);
  var money = bank || pay;
  if (money && (signs >= 3 && (won || easy || bank) || signs === 2 && !person && (won || easy))) return { scam: 'Asks for money or bank details for a prize, refund or easy job.' };
  if (job && priv && FREE_MAIL_.test(domain) && (!person || offer)) return { scam: 'Asks for your ID or bank details for a job, from a free email address.' };
  if (person || !job) return null;
  if (priv) return { careful: 'asks for your ID or bank details. Check on the company\'s own website first.' };
  if (EASY_JOB_.test(text)) return { careful: 'promises an easy job. Check on the company\'s own website first.' };
  var big = BIG_NAME_.exec(String(email.from || '').split('<')[0]);
  if (big && domain.indexOf(big[1].toLowerCase()) === -1) return { careful: 'uses the name ' + big[1] + ' but comes from ' + domain + '.' };
  return null;
}

// A date in the text, and an office asking for something by it.
var A_DATE_ = '(?:\\d{1,2}(?:st|nd|rd|th)?\\s*(?:of\\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\s+\\d{1,2}\\b|\\d{1,2}[/.-]\\d{1,2}[/.-]20\\d{2}|20\\d{2}-\\d{2}-\\d{2}|today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)';
var ASKS_BY_DATE_ = new RegExp('\\b(?:last date|deadline|due date)\\b[^.\\n]{0,80}' + A_DATE_ +
  '|\\b(?:please|kindly|must|should|required|requested|need to|have to|submit|fill|complete|confirm|collect|update|choose|send|download|report|register|renew|return|pay|upload|verify|sign|bring|clear)\\b[^.\\n]{0,140}\\b(?:by|before|no later than|till|until)\\s[^.\\n]{0,30}?' + A_DATE_, 'i');
// A call for an interview or test for a job, with a date.
var INTERVIEW_ = new RegExp('\\b(?:your|technical|hr|personal|telephonic|virtual|final|first|second)\\s+(?:round\\s+)?interview\\b|\\binterview (?:is|has been|will be)?\\s*(?:scheduled|on)\\b|\\bshortlisted (?:for|candidates)\\b', 'i');

var OTP_PATTERN = /\b(otp|one[\s-]?time[\s-]?(password|passcode|code)|verification code|security code|login code|sign[\s-]?in code|confirmation code|reset code|passcode|2fa|two[\s-]factor|verify your (email|account))\b/i;

function escapeRegex_(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Adds up the points for every word in `words` found in `text`.
function scoreWords_(text, words) {
  var score = 0;
  var hits = [];
  for (var word in words) {
    var pattern = new RegExp('(^|[^a-z0-9])' + escapeRegex_(word) + '([^a-z0-9]|$)', 'i');
    if (pattern.test(text)) {
      score += words[word];
      hits.push(word);
    }
  }
  return { score: score, hits: hits };
}

function addScores_(a, b) {
  b.hits.forEach(function (h) { if (a.hits.indexOf(h) === -1) a.hits.push(h); });
  return { score: a.score + b.score, hits: a.hits };
}

function senderDomain_(from) {
  var match = /@([a-z0-9.-]+)/i.exec(from || '');
  return match ? match[1].toLowerCase() : '';
}

function isCollegeSender_(from) {
  var domain = senderDomain_(from);
  return domain === COLLEGE_DOMAIN || domain.slice(-(COLLEGE_DOMAIN.length + 1)) === '.' + COLLEGE_DOMAIN;
}

// Is this mail written by a real person (a friend, classmate or teacher),
// not by an office, a club, a website or a mailing list?
var AUTOMATED_LOCAL = /(^|[._+-])(no-?reply|do-?not-?reply|donotreply|notifications?|notify|alerts?|info|news|newsletters?|support|help|helpdesk|team|admin|administrator|mailer|mailer-daemon|postmaster|updates?|contact|bounces?|accounts?|billing|marketing|digest|careers|jobs|hr|office|events?|registrar|exams?|examinations?|library|librarian|sports|placements?|admissions?|webmaster|system|automated|service|services|hello|communications?|director|dean|hod|coe|crcs|cr-cs|hostel|offers?|deals?|rewards?|win|winners?|lucky|prizes?|claims?|refunds?|promo|promotions?|sales|bills?|care|erp|lms|portal|e?statements?|hiring|recruit(?:er|ment|ing)?|fees?|finance|it|security|verify|verification|receipts?|orders?|shipping|feedback|survey|calendar|classroom|drive|docs)([._+-]|$)/i;
var OFFICE_NAME = /\b(office|department|dept|cell|club|helpdesk|desk|team|services?|librar(y|ian)|officer|registrar|admissions?|accounts?|section|committee|council|university|college|srm|srmap|school|centre|center|director|dean|hod|support|notifications?|google|microsoft|classroom|linkedin|unstop|via|newsletter|alerts?|careers|placements?|hostel|exam|exams|examination|examinations|corporate|relations|events?|admin|coordinator|communications|affairs|cell|training|campus|store|bank|github|amazon|flipkart|zomato|swiggy|erp|lms|portal|offers|rewards|lottery|hiring|recruitment|mobile|refunds?)\b/i;
function looksLikePerson_(email) {
  if (email.hasUnsubscribe || email.isList) return false;
  var from = String(email.from || '');
  var address = ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(from) || [''])[0]).toLowerCase();
  if (!address) return false;
  var local = address.split('@')[0];
  if (AUTOMATED_LOCAL.test(local)) return false;
  var name = (from.split('<')[0] || '').replace(/["']/g, '').trim();
  if (from.indexOf('<') === -1) name = '';
  if (name && OFFICE_NAME.test(name)) return false;
  if (!name && local.length <= 4) return false; // short bare addresses like fa@ or coe@ are usually offices
  return true;
}
function personName_(from) {
  var name = (String(from || '').split('<')[0] || '').replace(/["']/g, '').split('|')[0].trim();
  return name || ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(from || '') || [''])[0]);
}

// Finds the code inside an OTP mail. Returns '' if there is none.
function findOtpCode(subject, body) {
  var text = subject + '\n' + body;
  var WORD = '(?:otp|one[\\s-]?time[\\s-]?(?:password|passcode|pin|code)|(?:pass)?code)';
  var ways = [
    new RegExp('\\b(\\d{4,8})\\b[^.\\n]{0,40}?\\bis (?:your|the)\\b[^.\\n]{0,40}?\\b' + WORD + '\\b', 'i'), // 483920 is your Amazon OTP
    new RegExp('\\b(?:use|enter|type)\\s+(?:[a-z]-?)?(\\d{4,8})\\s+(?:as|to|for)\\b', 'i'),              // Use 551204 as OTP
    new RegExp('\\b' + WORD + '\\b[^.\\n\\d]{0,90}?(?:\\bis|:|=)\\s*(?:[a-z]-)?(\\d{4,8})(?![\\w@#$%&*])', 'i'), // OTP for the portal is 447120
    new RegExp('\\b' + WORD + '\\b[^\\d\\n]{0,30}?\\b(\\d{4,8})\\b', 'i'),                                 // code (valid 3 min) 1234
    new RegExp('\\b' + WORD + '\\b[^\\d\\n]{0,60}\\n\\s*(?:[a-z]-)?(\\d{4,8})\\s*(?:\\n|$)', 'i')              // on a line of its own
  ];
  for (var i = 0; i < ways.length; i++) { var m = ways[i].exec(text); if (m) return m[1]; }
  // A number in the subject, but not a year ("Statement for October 2026").
  var plain = /\b(?!(?:19|20)\d{2}\b)(\d{4,8})\b/.exec(subject);
  return plain ? plain[1] : '';
}

// email = { from, subject, body, hasUnsubscribe }
// corrections = { 'sender@x.com': 'Opportunities', ... } (remembered fixes)
// Returns { section, reason }
function classifyEmail(email, corrections) {
  var from = (email.from || '').toLowerCase();
  var subject = email.subject || '';
  var body = (email.body || '').slice(0, 4000);
  var text = subject + '\n' + body;
  var fromCollege = isCollegeSender_(from);
  var address = (/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(from) || [''])[0];

  // 1. Your own corrections always win.
  if (corrections) {
    if (address && corrections[address]) {
      return { section: corrections[address], reason: 'You corrected mail from ' + address + ' before' };
    }
    var domain = senderDomain_(from);
    if (domain && corrections['@' + domain]) {
      return { section: corrections['@' + domain], reason: 'You corrected mail from ' + domain + ' before' };
    }
  }

  // 2. OTPs and codes.
  if (OTP_PATTERN.test(text) && findOtpCode(subject, body)) {
    return { section: SECTIONS.OTP, reason: 'Mentions a one-time / verification code' };
  }
  // 2b. Account security (2FA recovery codes, sign-in alerts, password resets) also goes to OTPs & Codes.
  var sec = SECURITY_PATTERN.exec(subject) || (!looksLikePerson_(email) && SECURITY_PATTERN.exec(body.slice(0, 600)));
  if (sec && !fromCollegePerson_(email)) {
    return { section: SECTIONS.OTP, reason: 'Account security: ' + sec[0].toLowerCase() };
  }

  // 2c. A password for an account: a system wrote it, not a person, and the preview must not show it.
  if (PASSWORD_VALUE_.test(text) && ACCOUNT_WORDS_.test(text) && !MEETING_WORDS_.test(text) && !looksLikePerson_(email)) {
    return { section: SECTIONS.OTP, reason: 'Account security: has a password in it' };
  }
  // 2d. Possible scams. Never college mail. Mail that is only odd is sorted as usual, and its reason starts with
  // "Be careful": the app shows that as a warning.
  var check = fromCollege ? null : scamCheck_(email, text);
  if (check && check.scam) return { section: SECTIONS.SCAM, reason: check.scam };
  var sorted = sortByWords_(email, subject, text, from, fromCollege);
  if (check && sorted.section === SECTIONS.OPPORTUNITIES) sorted.reason = 'Be careful: it ' + check.careful + ' ' + sorted.reason;
  return sorted;
}

// The sections that words decide (step 3 onwards of classifyEmail).
function sortByWords_(email, subject, text, from, fromCollege) {
  // Words in the subject count double (once for subject, once for subject+body).
  var academic = addScores_(scoreWords_(text, ACADEMIC_WORDS), scoreWords_(subject, ACADEMIC_WORDS));
  var opportunity = addScores_(scoreWords_(text, OPPORTUNITY_WORDS), scoreWords_(subject, OPPORTUNITY_WORDS));
  var junk = scoreWords_(text, JUNK_WORDS);
  var info = scoreWords_(subject, INFO_WORDS);

  // Google Classroom = coursework.
  if (/classroom\.google\.com/.test(from)) {
    academic.score += 6;
    academic.hits.unshift('Google Classroom');
  }

  var lowerText = text.toLowerCase();
  OPPORTUNITY_SITES.forEach(function (site) {
    if (lowerText.indexOf(site) !== -1) {
      opportunity.score += 2;
      opportunity.hits.push(site);
    }
  });

  if (INTERVIEW_.test(text) && new RegExp(A_DATE_, 'i').test(text)) {
    opportunity.score += 4;
    opportunity.hits.push('interview');
  }

  if (fromCollege) {
    academic.score += 2;
    academic.hits.push('from ' + COLLEGE_DOMAIN);
  }
  if (email.hasUnsubscribe && !fromCollege) {
    junk.score += 2;
    junk.hits.push('mailing-list (unsubscribe header)');
  }

  // 3. Personal: written by a real person (a friend's "hi" never goes to Junk or Other).
  //    Only a very clear notice (exam timetable, hackathon) from a person goes to that section instead.
  if (looksLikePerson_(email)) {
    // A teacher writing about a course (a title like Dr./Prof., or a course code such as CSE101
    // in a new mail, not a reply) goes to the course section, not Personal.
    var senderName = String(email.from || '').split('<')[0].replace(/["']/g, '').trim();
    var teacher = /^(dr|prof|professor)\b\.?/i.test(senderName) ||
      (/\b[A-Z]{2,4}[\s-]?\d{3,4}[A-Z]?\b/.test(subject) && !/^\s*re\s*:/i.test(subject));
    if (teacher && academic.score - (fromCollege ? 2 : 0) >= 4 && academic.score >= opportunity.score) {
      return { section: SECTIONS.ACADEMICS, reason: 'A teacher writing about a course: ' + personName_(email.from) };
    }
    var strongest = Math.max(academic.score - (fromCollege ? 2 : 0), opportunity.score);
    if (strongest < 8 && junk.score < 8) {
      return { section: SECTIONS.PERSONAL, reason: 'Written by a person: ' + personName_(email.from) };
    }
  }

  // 4. Junk: never for college mail, and only when it clearly looks like marketing.
  var junkIsClear = !fromCollege && junk.score >= 5 &&
    junk.score > academic.score + 1 && junk.score > opportunity.score + 1;
  if (junkIsClear) {
    return { section: SECTIONS.JUNK, reason: 'Marketing signs: ' + junk.hits.slice(0, 4).join(', ') };
  }

  // 3b. College news / newsletters -> Other.
  if (info.score >= 3 && info.score >= Math.max(academic.score, opportunity.score) / 3) {
    return { section: SECTIONS.OTHER, reason: 'College news: ' + info.hits.join(', ') };
  }

  // 4. Academics vs Opportunities: bigger score wins (needs at least 4 points).
  var best = academic.score >= opportunity.score ? 'academic' : 'opportunity';
  var bestScore = Math.max(academic.score, opportunity.score);
  if (bestScore >= 4) {
    if (best === 'academic') {
      return { section: SECTIONS.ACADEMICS, reason: 'Academic words: ' + academic.hits.slice(0, 4).join(', ') };
    }
    return { section: SECTIONS.OPPORTUNITIES, reason: 'Opportunity words: ' + opportunity.hits.slice(0, 4).join(', ') };
  }

  // 4b. A college office asking for something by a date ("Submit the undertaking on or before 5 January").
  if (fromCollege && ASKS_BY_DATE_.test(text)) {
    return { section: SECTIONS.ACADEMICS, reason: 'A college office asks for something by a date' };
  }

  // 5. Not sure -> Other (never Junk).
  return { section: SECTIONS.OTHER, reason: 'Not sure, so kept safe in Other' };
}

if (typeof module !== 'undefined') {
  module.exports = { classifyEmail: classifyEmail, findOtpCode: findOtpCode, hidePasswords: hidePasswords, SORT_RULES: SORT_RULES, looksLikePerson_: looksLikePerson_, setCollegeDomain: setCollegeDomain, collegeDomain: collegeDomain, SECTIONS: SECTIONS };
}
