// Smart Mail - FREE smart cards (no AI, no cost).
// Pulls event details out of an email using patterns. If something isn't
// clearly in the email, it says "Not mentioned". It never guesses.

var NM = 'Not mentioned';
var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };

function clean_(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function short_(s, words) {
  var w = clean_(s).split(' ');
  return w.length > words ? w.slice(0, words).join(' ') + '…' : w.join(' ');
}

// Finds dates like "20th December 2026", "Dec 20, 2026", "20/12/2026", "20 Dec".
// Returns [{ index, text, date }] with date in India time (as a JS Date).
function findDates_(text, sent) {
  var out = [];
  var mon = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  var time = '(?:[^\\n\\d]{0,25}?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.))?';
  var patterns = [
    { re: new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?' + mon + ',?\\s*(\\d{4})?' + time, 'gi'), d: 1, m: 2, y: 3, h: 4, mi: 5, ap: 6 },
    { re: new RegExp('\\b' + mon + '\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})?' + time, 'gi'), m: 1, d: 2, y: 3, h: 4, mi: 5, ap: 6 },
    { re: new RegExp('\\b(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4})' + time, 'g'), d: 1, mNum: 2, y: 3, h: 4, mi: 5, ap: 6 }
  ];
  var sentDate = sent ? new Date(sent) : new Date();
  patterns.forEach(function (p) {
    var m;
    while ((m = p.re.exec(text))) {
      var day = Number(m[p.d]);
      var month = p.mNum ? Number(m[p.mNum]) - 1 : MONTHS[m[p.m].slice(0, 3).toLowerCase() === 'sep' ? 'sep' : m[p.m].slice(0, 3).toLowerCase()];
      if (!(day >= 1 && day <= 31 && month >= 0 && month <= 11)) continue;
      var year = m[p.y] ? Number(m[p.y]) : sentDate.getFullYear();
      var hour = 9, minute = 0, hasTime = false;
      if (m[p.h]) {
        hour = Number(m[p.h]) % 12 + (/p/i.test(m[p.ap]) ? 12 : 0);
        minute = Number(m[p.mi] || 0);
        hasTime = true;
      }
      // India time is UTC+5:30.
      var date = new Date(Date.UTC(year, month, day, hour - 5, minute - 30));
      // A date without a year that already passed long ago is probably next year.
      if (!m[p.y] && date.getTime() < sentDate.getTime() - 60 * 864e5) date.setUTCFullYear(year + 1);
      out.push({ index: m.index, text: clean_(m[0]), date: date, hasTime: hasTime });
    }
  });
  return out.sort(function (a, b) { return a.index - b.index; });
}

// The value written after a label like "Venue:" or "Eligibility -".
function labelled_(text, labels) {
  var re = new RegExp('(?:^|\\n|\\s)(?:' + labels + ')\\s*[:\\-–]\\s*([^\\n]{2,160})', 'i');
  var m = re.exec(text);
  return m ? short_(m[1], 22).replace(/[.,;:]+$/, '') : '';
}

// The date closest after a keyword (within 120 characters). tight: the date must start right after the
// keyword ("by 20 Dec"), not just somewhere after it ("sent by Rahul on 20 Dec").
function dateNear_(text, dates, keywordRe, skip, tight) {
  var re = new RegExp(keywordRe, 'gi'), m;
  while ((m = re.exec(text))) {
    for (var i = 0; i < dates.length; i++) {
      if (skip && dates[i] === skip) continue;
      var gap = dates[i].index - (tight ? m.index + m[0].length : m.index);
      if (gap >= 0 && gap < (tight ? 3 : 120)) return dates[i];
    }
  }
  return null;
}

// Removes quoted older replies ("On ... wrote:") and forwarding headers,
// so their dates are not mistaken for event dates.
function stripQuoted_(body) {
  body = body.split(/\n[^\n]{0,10}On [^\n]{5,120}(?:\n[^\n]{0,80})?wrote:\s*\n/)[0];
  body = body.split('\n').filter(function (line) { return !/^\s*>/.test(line); }).join('\n');
  if (/forwarded message|original message/i.test(body)) {
    body = body.replace(/^\s*[-\s]*(?:forwarded message|original message)[-\s]*$/gim, '')
      .replace(/^\s*(?:From|Date|Sent|Subject|To|Cc)\s*:.*$/gim, '');
  }
  return body;
}

var EVENT_WORDS = /hackathon|workshop|webinar|fest|contest|challenge|competition|seminar|bootcamp|summit|conference|quiz|olympiad|internship|session|talk|meetup|ideathon|expo|camp|drive|tournament/i;

// email = { subject, fromName, from, body, links: [urls], date }
function extractCardFree(email) {
  var subject = clean_(email.subject).replace(/^(re|fwd?|fw)\s*:\s*/gi, '');
  var body = stripQuoted_(String(email.body || ''));
  var text = subject + '\n' + body;
  var lower = text.toLowerCase();
  // Security: only normal web links (never javascript: or data: links).
  var links = (email.links || []).filter(function (u) { return /^https?:\/\/[^\s"'<>]+$/i.test(u); });
  // Email lines are often wrapped at ~78 characters; join single line breaks (same length, so positions stay the same).
  var flat = text.replace(/([^\n])\n(?!\n)/g, '$1 ');
  var dates = findDates_(flat, email.date);

  var card = {};
  // Use the part of the subject that names the event ("Test: Hackathon open" -> "Hackathon open").
  var segs = subject.split(/\s*(?:[|:–]|\s-\s)\s*/).filter(function (s) { return s.trim(); });
  // Skip a generic first part like "Reminder:" or "Test:" when a later part names the event.
  var generic = segs.length > 1 && !EVENT_WORDS.test(segs[0]) && /\b(?:test|reminder|update|important|urgent|notice|announcement|attention|fwd|re|info|alert)\b/i.test(segs[0]);
  var named = generic ? segs.slice(1).filter(function (s) { return EVENT_WORDS.test(s); })[0] : null;
  card.event_name = short_(named || segs[0] || subject, 12) || NM;
  card.organiser = clean_(email.fromName) || NM;

  // First real sentence of the body as the summary.
  var sentences = clean_(body.replace(/[*=_~#-]{4,}/g, ' ')).replace(/^(dear|hi|hello)[^,.!\n]{0,40}[,.!]\s*/i, '').split(/(?<=[.!?])\s+/);
  var summary = sentences.filter(function (s) { return s.split(' ').length >= 6; })[0] || '';
  card.summary = summary ? short_(summary, 25) : NM;

  var deadline = dateNear_(flat, dates, 'deadline|last date|register (?:by|before)|registrations? (?:close|closes|ends?)|apply (?:by|before)|submit (?:by|before)|on or before|before|due');
  // Strong words first ("the event is on"), then weak ones ("on").
  var start = dateNear_(flat, dates, '(?:event|hackathon|workshop|webinar|session|fest|contest|competition|seminar|programme|program|talk|quiz)\\s+(?:is|will be|starts?|begins?)\\s+(?:on|from)|held on|scheduled (?:on|for)|takes? place|starts? (?:on|from)|begins? (?:on|from)|event date|\\bdate\\s*[:\\-]', deadline) ||
    dateNear_(flat, dates, '\\bdate\\b|\\bon\\b|\\bwhen\\b|starts?|scheduled|held|begins?', deadline);
  if (start && deadline && start.index === deadline.index) start = null;
  if (!start && dates.length && (!deadline || dates[0].index !== deadline.index)) start = dates[0];

  card.date_time = start ? start.text : NM;
  card.registration_deadline = deadline ? deadline.text : NM;

  var venue = labelled_(text, 'venue|location|place|where');
  var online = links.filter(function (u) { return /meet\.google|zoom\.us|teams\.microsoft|youtube\.com\/live|webex/i.test(u); })[0];
  card.venue = venue || (online ? 'Online: ' + online : (/\bonline\b/i.test(text) ? 'Online' : NM));

  var form = links.filter(function (u) { return /forms\.gle|docs\.google\.com\/forms|unstop\.com|devfolio\.co|hack2skill|devpost\.com|lu\.ma|forms\.office|typeform|airtable/i.test(u); })[0];
  if (!form) {
    var near = /(?:register|registration|apply|sign ?up)[^\n]{0,80}?(https?:\/\/\S+)/i.exec(text);
    if (near) form = near[1].replace(/[).,]+$/, '');
    if (form && !/^https?:\/\/[^\s"'<>]+$/i.test(form)) form = '';
  }
  card.form_link = form || NM;
  var apply = /[^.\n]*(?:register|apply|sign up|fill (?:the|this) form)[^.\n]*[.\n]/i.exec(body);
  card.how_to_apply = apply ? short_(apply[0], 22) : (form ? 'Fill the form at the link' : NM);

  var fee = /(?:fee|cost|price|charges?)[^\n.]{0,40}?((?:₹|rs\.?|inr)\s?[\d,]+(?:\s?\/-)?)/i.exec(text) || /((?:₹|rs\.?|inr)\s?[\d,]+)[^\n.]{0,30}(?:fee|per (?:team|person|head))/i.exec(text);
  if (/free of cost|no (?:registration )?fee|free registration|free to (?:join|attend|participate|enter)|free entry|\bfree\b event/i.test(text)) card.cost = 'Free';
  else if (fee) card.cost = 'Paid: ' + clean_(fee[1]);
  else card.cost = NM;

  card.eligibility = labelled_(text, 'eligibility|eligible|who can (?:apply|participate|join)|open to') ||
    ((/open to all|all (?:students|years|branches)/i.exec(text) || [])[0] || NM);

  var team = /team(?:s)? (?:of|size)\s*(?:[:\-–]\s*)?(\d+\s*(?:-|–|to)\s*\d+|\d+)/i.exec(text) || /(\d+\s*(?:-|–|to)\s*\d+)\s*members/i.exec(text);
  card.team_size = team ? clean_(team[1]) + ' members' : (/\bindividual(?:ly)?\b|solo/i.test(lower) ? 'Individual' : NM);

  // A dot followed by a number ("Rs. 50,000") does not end the sentence.
  var part = '(?:[^\\n.]|\\.(?=\\s?\\d))';
  var prize = new RegExp('(prize pool' + part + '{0,60}|prizes? worth' + part + '{0,60}|(?:cash )?prizes?\\s*(?:of|:|-)\\s*' + part + '{0,60}|win (?:an?|exciting)' + part + '{0,50})', 'i').exec(flat);
  card.prizes = prize ? short_(prize[1], 18) : NM;

  card.event_start_iso = start ? start.date.toISOString() : '';
  card.deadline_iso = deadline ? deadline.date.toISOString() : '';
  card.source = 'rules';
  return card;
}

// ---------- Deadlines for Courses and People mail ----------
// Opportunities get their dates from extractCardFree. Courses mail gets a deadline when a word points at a
// date: "the exams begin on 22 Dec", "submit your record by 23 Dec", "pay the fee before 30 Dec", "last date
// to register: 28 Dec". A date on its own ("classes resume on 5 Jan") is not a deadline. People mail needs a
// clear deadline word right before the date ("by 20 Dec", "deadline is 20 Dec"). Junk, OTP and Everything
// else get none. "Exam cell" is the office, not an exam.
var NOT_OFFICE_ = '(?!\\s+(?:cell|section|office|department|dept|branch|wing))';
var DUE_KINDS = [
  ['Exam', 'exams?' + NOT_OFFICE_ + '|examinations?' + NOT_OFFICE_ + '|mid[- ]?sem(?:ester)?s?|end[- ]?sem(?:ester)?s?|tests?|quiz(?:zes)?|viva(?:[- ]voce)?|practicals?'],
  ['Submit by', 'submit\\w*|submission|assignments?|lab records?|observation records?|project reports?|upload\\w*|hand in|turn in'],
  ['Pay by', 'fees?|payments?|pay(?:able)?|dues|fines?'],
  ['Register by', 'register\\w*|registrations?|enrol\\w*|apply|applications?']
];
var DUE_WORDS = 'deadline|last date|due date|due on|due by|is due|on or before|no later than';
var DUE_TIGHT = '\\b(?:by|before|deadline(?: is)?|due(?: on| by| date(?: is)?)?|last date(?: is)?|no later than|till|until)\\b\\s*[:\\-–]?\\s*(?:on\\s+|the\\s+)?';

// email = { subject, body, date }; section = the app's section key. Returns { iso, label } or null.
function findDeadline(email, section) {
  if (section !== 'academics' && section !== 'personal') return null;
  var subject = clean_(email.subject).replace(/^(re|fwd?|fw)\s*:\s*/gi, '');
  var flat = (subject + '\n' + stripQuoted_(String(email.body || ''))).replace(/([^\n])\n(?!\n)/g, '$1 ');
  var dates = findDates_(flat, email.date);
  if (!dates.length) return null;
  var kinds = DUE_KINDS.map(function (k) { return k[1]; }).join('|');
  var hit = section === 'personal' ? dateNear_(flat, dates, DUE_TIGHT, null, true)
    : dateNear_(flat, dates, '\\b(?:' + DUE_WORDS + '|' + kinds + ')\\b');
  return hit ? { iso: hit.date.toISOString(), label: dueLabel_(flat, subject, hit) } : null;
}

// What kind of deadline, from the words just before the date (else the subject). With a deadline word
// ("by", "before", "last date") it is something to do (pay, submit, register); "Pay the exam fee by 27 Dec"
// is "Pay by", not "Exam". The kind word nearest the date wins.
function dueLabel_(flat, subject, hit) {
  var before = flat.slice(Math.max(0, hit.index - 100), hit.index);
  before = before.slice(before.lastIndexOf('\n') + 1);
  var todo = new RegExp('\\b(?:by|before|till|until|' + DUE_WORDS + ')\\b', 'i').test(before);
  var best = '', at = -1;
  DUE_KINDS.forEach(function (k) {
    if (todo && k[0] === 'Exam') return;
    var re = new RegExp('\\b(?:' + k[1] + ')\\b', 'gi'), m;
    while ((m = re.exec(before))) if (m.index > at) { at = m.index; best = k[0]; }
  });
  if (best) return best;
  for (var i = 0; i < DUE_KINDS.length; i++) {
    if (todo && DUE_KINDS[i][0] === 'Exam') continue;
    if (new RegExp('\\b(?:' + DUE_KINDS[i][1] + ')\\b', 'i').test(subject)) return DUE_KINDS[i][0];
  }
  return 'Due';
}

if (typeof module !== 'undefined') module.exports = { extractCardFree: extractCardFree, findDates_: findDates_, findDeadline: findDeadline };
