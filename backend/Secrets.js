// Smart Mail - hiding one-time codes and passwords. One set of rules for the whole app:
// the sorter (OTP subjects), the Mail Assistant (emails, memory, drafts and its answers) and the
// browser in Google sign-in mode (copied into app/rules.js by tools/build-web.js).
//
// maskSecrets_(text): for anything sent to or coming back from the AI. It hides ONLY a code or password
//   that follows words like OTP, verification code, login code, passcode or password ("Your OTP is 12 34 56",
//   "password: Sm@rt2026!", "482913 is your verification code"). Course, exam, dress and pin codes, years,
//   dates, times and the tags of a draft or event are never touched.
// maskCodes_(subject): for the subject of mail already sorted into OTPs: hides every code-like token
//   ("481-923", "481 923", "ab12cd", "G-482913").

var SECRET_MASK = '•••';

// Words that introduce a one-time code.
var SECRET_CODE_LEAD = '(?:otp|o\\.t\\.p\\.?|one[- ]time (?:password|passcode|code|pin)|verification (?:code|pin|number)|verify(?:ing)? code|' +
  '(?:login|log-in|sign[- ]?in|security|access|auth|authentication|confirmation|2fa|two[- ]factor|recovery|backup|reset|activation|unlock|one[- ]?time|otp) code|' +
  'pass ?code|(?:atm|card|upi|login|secret|security|transaction) pin|m-?pin|t-?pin|pin(?=\\s*(?:number\\s*)?(?:is\\b|[:=])))';
// Words that introduce a password (it must be followed by "is", ":" or "=" to count).
var SECRET_PASS_LEAD = '(?:password|passwd|pwd|pass ?word)';
// Words allowed between the lead and the code: "Your OTP for login is 482913".
var SECRET_JOIN = '(?:\\s*(?:[:=\\u2013\\u2014-]|is|are|was|will be|for|your|the|to|code|number|here|below|as follows|use|enter|please|kindly|' +
  'login|log in|sign in|signing in|verify|verification|account|this|of|it\'?s|now)(?=[\\s:=\\u2013\\u2014-]|$))*\\s*';
// A code: digits (4 to 10, maybe in groups like 12 34 56 or 481-923) or letters and digits mixed (ab12cd).
var SECRET_CODE = '(?:\\d{2,4}(?:[ -]\\d{2,4}){1,3}|\\d{4,10}|(?=[A-Za-z]*\\d)(?=\\d*[A-Za-z])[A-Za-z0-9]{4,12})';
// Words that make "code" something else: course code, dress code, pin code (postal), promo code...
var SECRET_KEEP_BEFORE_CODE = /^(?:course|exam|examination|subject|paper|dress|pin|zip|postal|area|country|isd|std|promo|promotional|coupon|discount|referral|invite|invitation|class|room|question|section|branch|batch|department|dept|program|programme|qr|bar|source|html|css|python|java|unit|module|lab|hall|venue|event|ticket|booking|order|tracking|product|item|hsn|sac|ifsc|swift|bank|colour|color|style|error|status|response|reference|ref|registration|roll|employee|student|enrolment|enrollment|admission|application|test|group|team|access)$/i;
// After "password is", these normal words are not a password ("your password is incorrect").
var SECRET_PASS_WORDS = /^(?:reset|required|incorrect|wrong|expired|expiring|changed|updated|weak|strong|too|case|not|the|a|an|your|same|set|valid|invalid|protected|secure|safe|private|confidential|important|needed|mandatory|optional|missing|blank|empty|below|above|attached|here|there|shown|given|sent|mailed|emailed|generated|temporary|being|now|still|also|only|that|which|used|easy|hard|long|short|stored|saved|known|shared|correct|ready)$/i;

// A real date or time is never a code: 12-12-2026, 2026-12-28, 10:30 (but 48-29-13 can be a code).
function secretIsDateOrTime_(tok) {
  var m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/.exec(tok);
  if (m) { var a = +m[1], b = +m[2]; return a >= 1 && b >= 1 && ((a <= 31 && b <= 12) || (a <= 12 && b <= 31)); }
  m = /^((?:19|20)\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(tok);
  if (m) return +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31;
  m = /^(\d{1,2}):(\d{2})/.exec(tok);
  return !!m && +m[1] <= 23 && +m[2] <= 59;
}

// Hides the secrets in one piece of plain text (no tags in it).
function maskSecretsPlain_(text) {
  var t = String(text);
  // 1. "Your OTP is 12 34 56", "verification code: ab12cd", "login code for your account is 482913".
  t = t.replace(new RegExp('\\b(' + SECRET_CODE_LEAD + ')(' + SECRET_JOIN + ')(["\'“‘]?)(' + SECRET_CODE + ')(?![A-Za-z0-9@:\\/-])', 'gi'),
    function (all, lead, join, q, code) {
      if (secretIsDateOrTime_(code)) return all;
      if (/^(?:19|20)\d{2}$/.test(code) && !/\bis\b|[:=]/i.test(join)) return all; // "OTP for the 2026 exam portal"
      return lead + join + q + SECRET_MASK;
    });
  // 1b. A few words between: "Your OTP for the 2026 exam portal is 739201" (the code comes right after "is" or ":").
  t = t.replace(new RegExp('\\b(' + SECRET_CODE_LEAD + ')([^.\\n<>]{0,40}?(?:\\bis|[:=])\\s*)(["\'\u201c\u2018]?)(' + SECRET_CODE + ')(?![A-Za-z0-9@:\\/-])', 'gi'),
    function (all, lead, join, q, code) { return secretIsDateOrTime_(code) || code === SECRET_MASK ? all : lead + join + q + SECRET_MASK; });
  // 2. "Your code is 482913", "use code 482913 to sign in" (digits only), unless it is a course, dress, pin... code.
  t = t.replace(/\b(your|the|this|enter|use|with|a)\s+(?:([A-Za-z]+)\s+)?(code)((?:\s*(?:[:=–-]|is|was|will be)(?=[\s:=–-]|$))*\s*)(\d{2,4}(?:[ -]\d{2,4}){1,3}|\d{4,10})(?![A-Za-z0-9@:\/-])/gi,
    function (all, a, before, word, join, code) {
      if ((before && SECRET_KEEP_BEFORE_CODE.test(before)) || secretIsDateOrTime_(code)) return all;
      return all.slice(0, all.length - code.length) + SECRET_MASK;
    });
  // 3. The code first: "482913 is your verification code", "ab12cd is your Instagram code".
  t = t.replace(new RegExp('(^|[^A-Za-z0-9])(' + SECRET_CODE + ')(\\s+is\\s+(?:your|the)\\s+(?:[A-Za-z]+\\s+){0,3}(?:' + SECRET_CODE_LEAD + '|code|' + SECRET_PASS_LEAD + '|pin)\\b)', 'gi'),
    function (all, pre, code, rest) {
      var before = /([A-Za-z]+)\s+code\b/i.exec(rest); // "CSE101 is the course code"
      if (secretIsDateOrTime_(code) || (before && SECRET_KEEP_BEFORE_CODE.test(before[1]))) return all;
      return pre + SECRET_MASK + rest;
    });
  // 4. "Your password is Sm@rt2026!", "password: hunter22" (needs "is", ":" or "=").
  t = t.replace(new RegExp('\\b(' + SECRET_PASS_LEAD + ')(\\s*(?:is|was|will be)?\\s*[:=]?\\s*)(["\'“‘]?)([^\\s"\'”’<>]{4,64})', 'gi'),
    function (all, lead, join, q, pw) {
      if (!/\bis\b|\bwas\b|\bwill be\b|[:=]/i.test(join)) return all;
      var bare = pw.replace(/[.,;!?)]+$/, '');
      if (/^[A-Za-z]+$/.test(bare) && SECRET_PASS_WORDS.test(bare)) return all;
      if (bare === SECRET_MASK || bare.length < 4) return all;
      return lead + join + q + SECRET_MASK; // all of it: "Sm@rt2026!" keeps no last character
    });
  return t;
}

// Hides one-time codes and passwords in text for the AI. Text inside <tags> (a draft's or event's
// attributes) is left as it is, so dates like start="2026-12-28T16:00" never break.
function maskSecrets_(text) {
  return String(text == null ? '' : text).split(/(<[^<>]{1,800}>)/).map(function (part, i) {
    return i % 2 ? part : maskSecretsPlain_(part);
  }).join('');
}

// Hides every code-like token in the subject of mail that was sorted into OTPs.
function maskCodes_(text) {
  function dots(w) { return w.replace(/[A-Za-z0-9]/g, '•'); }
  return String(text == null ? '' : text)
    .replace(/(^|[^A-Za-z0-9])(\d{2,4}(?:[ -]\d{2,4}){1,3})(?![A-Za-z0-9])/g, function (all, pre, code) {
      var digits = code.replace(/\D/g, '').length;
      return digits >= 4 && digits <= 10 && !secretIsDateOrTime_(code) ? pre + dots(code) : all;
    })
    .replace(/(^|[^A-Za-z0-9])(\d{4,10}|(?=[A-Za-z]*\d)(?=\d*[A-Za-z])[A-Za-z0-9]{4,12})(?![A-Za-z0-9])/g, function (all, pre, code) {
      return pre + dots(code);
    });
}

if (typeof module !== 'undefined') module.exports = { maskSecrets_: maskSecrets_, maskCodes_: maskCodes_ };
