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

// Which version of these rules made a card. Raise it when the date reader or the card rules change:
// cards made by older rules are then made again, a few per run (Cards.js, google.js), and their dates
// replaced (the old ones stay until then).
var CARD_RULES = 4;
// The card column of mail that was checked and has no smart card.
function checkedCard_() { return '{"failed":true,"rules":' + CARD_RULES + '}'; }
function cardCurrent_(card) { try { return !!card && JSON.parse(card).rules === CARD_RULES; } catch (e) { return false; } }
// When the email can't be read again (deleted in Gmail): its old card, marked as done for these rules.
function keptCard_(card) {
  try { var c = JSON.parse(card); if (c && typeof c === 'object' && !c.failed) { c.rules = CARD_RULES; return JSON.stringify(c); } } catch (e) { /* not a card */ }
  return checkedCard_();
}

// Finds dates like "20th December 2026", "Dec 20, 2026", "20/12/2026", "2026-12-20", "20 Dec" and ranges
// ("15-17 January": date is the first day, end the last), with the time just after it if there is one
// ("5 pm", "11:59 PM", "23:59", "1800 hrs"). Returns [{ index, stop, text, date, end, hasTime }], dates in
// India time (as JS Dates). Without a time: 9:00 AM.
var MON_ = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?'; // \b: "2 marks" is not 2 March
var DAY_ = '(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?'; // never the first digits of a year ("Dec 2026" is not 20 Dec)
var TO_DAY_ = '(?:\\s*(?:-|–|to)\\s*' + DAY_ + ')?';
var YEAR_ = '(20\\d{2})(?!\\d)';
var DATE_FORMS_ = [
  { re: '\\b' + DAY_ + TO_DAY_ + '\\s*(?:of\\s+)?' + MON_ + '(?:,?\\s*' + YEAR_ + ')?', d: 1, e: 2, m: 3, y: 4 }, // 20th Dec 2026, 15-17 January
  { re: '\\b' + MON_ + '\\s+' + DAY_ + TO_DAY_ + '(?:,?\\s*' + YEAR_ + ')?', m: 1, d: 2, e: 3, y: 4 },             // Dec 20, 2026, Jan 15-17
  { re: '\\b(\\d{1,2})[/.-](\\d{1,2})[/.-]' + YEAR_, d: 1, n: 2, y: 3 },                                       // 20/12/2026, 20.12.2026
  { re: '\\b' + YEAR_ + '-(\\d{1,2})-(\\d{1,2})(?!\\d)', y: 1, n: 2, d: 3 }                                     // 2026-12-20
];
// A time just after a date. With am/pm it may come a few words later ("20 Dec, from 5 pm"); "2.30 - 4.30 pm"
// starts at 2:30 pm and "11:30 - 1 pm" at 11:30 am. Without am/pm it must follow at once ("at 23:59",
// "1800 hrs", "T16:00").
var AMPM_ = /^[^\n\d]{0,25}?(\d{1,2})(?:[:.](\d{2}))?(?:\s*(?:-|–|to)\s*(\d{1,2})(?:[:.]\d{2})?)?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/i;
var H24_ = /^,?\s*(?:at|@|from|by|till|until|T|-|–)?\s*(?:(\d{2})[:.]?(\d{2})\s*(?:hrs|hours)\b|(\d{1,2})[:.](\d{2})(?!\d))/i;

var WORD_TIME_ = /^[^\n\d]{0,12}?\b(eod|end of (?:the )?day|midnight|noon|mid-?day)\b/i;

function readTime_(after) {
  var t = AMPM_.exec(after), h, mi, w = WORD_TIME_.exec(after);
  // "by 2 Dec EOD", "till midnight": the end of that day; "at noon": 12:00.
  if (w && (!t || w[0].length < t[0].length)) return /noon|mid-?day/i.test(w[1]) ? { hour: 12, minute: 0, length: w[0].length } : { hour: 23, minute: 59, length: w[0].length };
  if (t) {
    h = Number(t[1]); mi = Number(t[2] || 0);
    if (h <= 12) {
      var pm = /^p/i.test(t[4]);
      if (pm && t[3] && h % 12 > Number(t[3]) % 12) pm = false;
      h = h % 12 + (pm ? 12 : 0);
    }
  } else if ((t = H24_.exec(after))) {
    h = Number(t[1] || t[3]); mi = Number(t[2] || t[4]);
    // No am/pm: 13 to 23 (and 0) are 24-hour times; 1 to 6 at college is the afternoon ("viva at 2:30").
    if (!t[1] && h >= 1 && h <= 6) h += 12;
  } else return null;
  return h <= 23 && mi <= 59 ? { hour: h, minute: mi, length: t[0].length } : null;
}

// "today", "tomorrow", "on Monday", "this Friday": a day said in words, counted from the day the email was sent
// (India time). Not next to a written date ("Friday, 4th Dec" and "tomorrow, 24 December" are read as the date).
var DAY_WORDS_ = /\b(?:(today|tonight)|(tomorrow|tmrw)|(?:(?:this|next|coming|on)\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b(?!'s? (?:class|lecture))/gi;
var WEEK_ = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function dayWords_(text, sentDate, written) {
  var out = [], m, ist = new Date(sentDate.getTime() + 330 * 60000);
  DAY_WORDS_.lastIndex = 0;
  while ((m = DAY_WORDS_.exec(text))) {
    var at = m.index, end = at + m[0].length;
    // Next to a written date: only a few characters between, in the same sentence.
    if (written.some(function (x) {
      if (x.index < end && x.stop > at) return true;
      var gap = x.index >= end ? text.slice(end, x.index) : text.slice(x.stop, at);
      return gap.length <= 12 && !/[.!?]\s/.test(gap);
    })) continue;
    var add = m[1] ? 0 : m[2] ? 1 : (WEEK_.indexOf(m[3].toLowerCase()) - ist.getUTCDay() + 7) % 7 || 7;
    var stop = end, hour = 9, minute = 0, hasTime = false, t = readTime_(text.slice(end));
    if (t) { hour = t.hour; minute = t.minute; hasTime = true; stop += t.length; }
    var date = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + add, hour - 5, minute - 30));
    out.push({ index: at, stop: stop, text: clean_(text.slice(at, stop)), date: date, hasTime: hasTime, words: true });
  }
  return out;
}

// A time written before its date: "by 9:30 AM on 5 January", "by 5 PM tomorrow", "noon on 4 January". A written
// date needs "on" or a comma between; the time must not belong to the date before it (from: where that one stops).
var TIME_BEFORE_ = /(?:\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:(a\.?m|p\.?m)\.?)?\s*(?:-|–|to)\s*)?(?:\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m|p\.?m)\b\.?|\b(\d{2})[:.]?(\d{2})\s*(?:hrs|hours)\b|\b(\d{1,2}):(\d{2})|\b(noon|midnight|eod|end of (?:the )?day))(?:\s*IST)?(\s*,?\s*(?:on|of)\s+|\s*,\s*|\s+)(?:the\s+)?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s+)?$/i;
function timeBefore_(text, x, from) {
  var start = Math.max(from, x.index - 60), m = TIME_BEFORE_.exec(text.slice(start, x.index));
  if (!m || (!x.words && !/\S/.test(m[12]))) return null;
  var h, mi = 0;
  if (m[4]) {
    // A range starts at its first time ("10 AM to 1 PM", "2 - 4 PM").
    var half = m[6], first = m[1] && Number(m[1]) <= 12;
    h = Number(first ? m[1] : m[4]); mi = Number((first ? m[2] : m[5]) || 0);
    if (h < 1 || h > 12) return null;
    if (first && m[3]) half = m[3];
    var pm = /^p/i.test(half);
    if (first && !m[3] && pm && h % 12 > Number(m[4]) % 12) pm = false;
    h = h % 12 + (pm ? 12 : 0);
  } else if (m[7]) { h = Number(m[7]); mi = Number(m[8]); }
  else if (m[9]) { h = Number(m[9]); mi = Number(m[10]); if (h >= 1 && h <= 6) h += 12; }
  else { h = /noon/i.test(m[11]) ? 12 : 23; mi = h === 12 ? 0 : 59; }
  return h <= 23 && mi <= 59 ? { hour: h, minute: mi, index: start + m.index } : null;
}

// withWords: also days said in words (dayWords_), marked words: true.
function findDates_(text, sent, withWords) {
  var out = [];
  var sentDate = sent ? new Date(sent) : new Date();
  DATE_FORMS_.forEach(function (p) {
    var re = new RegExp(p.re, 'gi'), m;
    while ((m = re.exec(text))) {
      var day = Number(m[p.d]), word = p.m ? m[p.m] : '';
      if (word === 'may' && !m[p.y]) continue; // "may" in small letters is the verb ("3 may participate"), unless a year follows
      var month = p.n ? Number(m[p.n]) - 1 : MONTHS[word.slice(0, 3).toLowerCase()];
      var year = m[p.y] ? Number(m[p.y]) : sentDate.getFullYear();
      // No "31 Feb", and no month 20 from US-style "12/20/2026".
      if (!(month >= 0 && month <= 11) || new Date(Date.UTC(year, month, day)).getUTCDate() !== day) continue;
      var stop = m.index + m[0].length, hour = 9, minute = 0, hasTime = false;
      var t = readTime_(text.slice(stop));
      if (t) { hour = t.hour; minute = t.minute; hasTime = true; stop += t.length; }
      // India time is UTC+5:30.
      var date = new Date(Date.UTC(year, month, day, hour - 5, minute - 30));
      // A date without a year that already passed long ago is probably next year.
      if (!m[p.y] && date.getTime() < sentDate.getTime() - 60 * 864e5) date.setUTCFullYear(year + 1);
      var item = { index: m.index, stop: stop, text: clean_(text.slice(m.index, stop)), date: date, hasTime: hasTime };
      var last = p.e && m[p.e] ? Number(m[p.e]) : 0;
      if (last > day && last <= 31) item.end = new Date(date.getTime() + (last - day) * 864e5);
      out.push(item);
    }
  });
  if (withWords) out = out.concat(dayWords_(text, sentDate, out.slice()));
  // The same words read twice ("20th Dec 5 pm" and "Dec 5"): the reading that starts first wins (the longer on a tie).
  out.sort(function (a, b) { return a.index - b.index || b.stop - a.stop; });
  var kept = [], until = -1;
  out.forEach(function (x) { if (x.index >= until) { kept.push(x); until = x.stop; } });
  kept.forEach(function (x, i) {
    var t = x.hasTime ? null : timeBefore_(text, x, i ? kept[i - 1].stop : 0);
    if (!t) return;
    var add = ((t.hour - 9) * 60 + t.minute) * 60000;
    x.date = new Date(x.date.getTime() + add);
    if (x.end) x.end = new Date(x.end.getTime() + add);
    x.index = t.index; x.hasTime = true; x.text = clean_(text.slice(x.index, x.stop));
  });
  return kept;
}

// The value written after a label like "Venue:" or "Eligibility -", or in the next cell of a table row ("Where | LH-05").
function labelled_(text, labels) {
  var re = new RegExp('(?:^|\\n|\\s)(?:' + labels + ')\\s*[:\\-–]\\s*([^\\n]{2,160})', 'i');
  var row = new RegExp('(?:^|\\n)\\s*\\|?\\s*(?:' + labels + ')\\s*[|\\t]\\s*([^\\n|\\t]{2,160}?)\\s*\\|?\\s*(?=\\n|$)', 'i');
  var m = re.exec(text) || row.exec(text);
  return m ? short_(m[1], 22).replace(/[.,;:]+$/, '') : '';
}

// The date closest after a keyword (within 120 characters). tight: the date must start right after the
// keyword ("by 20 Dec"), not just somewhere after it ("sent by Rahul on 20 Dec").
// tight may be a number: the date must start within that many characters after the keyword ends.
function dateNear_(text, dates, keywordRe, skip, tight) {
  var re = new RegExp(keywordRe, 'gi'), m, room = tight === true ? 3 : tight || 120;
  while ((m = re.exec(text))) {
    for (var i = 0; i < dates.length; i++) {
      if (skip && dates[i] === skip) continue;
      var gap = dates[i].index - (tight ? m.index + m[0].length : m.index);
      if (gap >= 0 && gap < room) return dates[i];
    }
  }
  return null;
}

// Dates that cannot be a deadline: the day before the email was sent or earlier, "Date of payment: ...", and a
// circular's own date ("Circular No: 41  Date: 28.11.2026").
var PAST_LABEL_ = /(?:date of (?:issue|payment|receipt|transaction)|paid on|received on|issued on|dated)\s*[:\-]?\s*$/i;
function aheadOnly_(flat, dates, sent) {
  var sentDay = Math.floor(((sent ? new Date(sent) : new Date()).getTime() + 330 * 60000) / 864e5);
  var circular = /\b(?:circular|memo|notification|office order)\b|\bref(?:erence)?\.?\s*no\b/i.test(flat.slice(0, 400));
  var ahead = dates.filter(function (d) {
    var day = Math.floor(((d.end || d.date).getTime() + 330 * 60000) / 864e5);
    if (day < sentDay) return false;
    var before = flat.slice(Math.max(0, d.index - 30), d.index);
    if (NOT_YOURS_.test(flat.slice(Math.max(0, d.index - 90), d.index)) && !asked_(flat, d)) return false;
    if (PAST_LABEL_.test(before) || /\b(?:declared|published|announced|released)\b[^.\n]{0,20}$/i.test(before)) return false;
    return !(circular && day <= sentDay && /\bdate\s*[:\-]\s*$/i.test(before));
  });
  // "Last date without fine: 10 Jan. With fine: 20 Jan": the later date with a fine is left out when an earlier
  // date is there. If only the date with a fine is left, it is the one to show.
  return ahead.filter(function (d, i) {
    var before = flat.slice(Math.max(i ? ahead[i - 1].stop : 0, d.index - 80), d.index);
    if (!WITH_FINE_.test(before) && !/^\s*\(\s*with (?:a )?(?:late )?(?:fine|fee|penalty)/i.test(flat.slice(d.stop, d.stop + 30))) return true;
    return !ahead.some(function (x) { return x !== d && x.date < d.date; });
  });
}
var WITH_FINE_ = /\bwith (?:an? |the )?(?:(?:late|extra|additional) )?(?:fine|penalty|late fees?|late charges?)\b[^\n]{0,45}$/i;

// ---------- Is this date one the student is asked to act by? ----------
// "Fill the form by 30 Dec", "All students must confirm by 28 Dec": yes. "Results will be announced by 5 Jan",
// "Do not leave before 30 Dec", "Faculty must enter the marks by 4 Jan": no. Read from the sentence before the
// date: the last sign wins, so "Apply now, results will be out by 5 Jan" is not a deadline.
var DAY_NAME_ = '(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\\s+)?';
// Things the college will do, not the student.
var NOT_YOURS_ = new RegExp('\\b(?:will|shall|to) (?:also )?be (?:\\w+ly )?(?:announced|declared|released|published|uploaded|shared|issued|distributed|printed|posted|displayed|informed|notified|intimated|communicated|emailed|mailed|sent|out|ready|available|opened|completed|repaired|restored|updated|credited)\\b[^.;,\\n]{0,40}\\b(?:on or before|by|before|on|from)\\s+(?:the\\s+)?' + DAY_NAME_ + '$', 'i');
var ASK_VERBS_ = 'accept|activate|add|answer|appear|apply|approach|arrange|attach|attend|book|bring|cancel|change|check|choose|claim|clear|collect|come|complete|confirm|contact|correct|deposit|download|edit|email|enrol|enroll|enter|fill|finali[sz]e|finish|form|forward|get|give|hand|inform|install|join|link|log|mail|make|meet|modify|nominate|obtain|opt|order|pay|pick|post|prepare|present|print|produce|provide|reach|read|register|renew|reply|report|request|reserve|respond|return|review|scan|select|send|set|settle|share|show|sign|submit|surrender|take|turn|update|upload|vacate|validate|verify|visit|vote|withdraw|write';
var MUST_ = '\\b(?:must|should|need(?:s)? to|(?:have|has) to|(?:are|is) (?:hereby )?(?:required|requested|advised|asked|instructed|directed) to|are expected to(?! be \\w+ed\\b)|make sure|ensure|remember to|(?:you|students) (?:can|may))\\b';
var BY_ = new RegExp('\\b(?:on or before|(?:not|no) later than|latest by|by|before|till|until)\\s*(?:the\\s+)?' + DAY_NAME_ + '$', 'i');
var COLLEGE_DOES_ = /\b(?:will|shall|(?:we|they|it|he|she|i|team|management|college|university|department|office|contractor)(?: \w+){0,2} (?:hopes?|plans?|aims?|intends?|wants?|tr(?:y|ies)|expects?|working|going)|(?:is|was) (?:likely|scheduled|planned|expected|supposed) to)\b/gi;
var OTHERS_ = /\b(?:faculty(?: members?)?|staff(?: members?)?|teachers|instructors|coordinators|hods|invigilators|departments|vendors|contractors)\b[^.]{0,20}\b(?:must|should|need|have|are|to)\b/i;
function lastAt_(re, s) { var m, at = -1; re.lastIndex = 0; while ((m = re.exec(s))) { at = m.index; if (!m[0].length) re.lastIndex++; } return at; }
function asked_(flat, hit, bodyAt) {
  var from = Math.max(0, hit.index - 260);
  if (bodyAt && hit.index >= bodyAt) from = Math.max(from, bodyAt);
  var before = flat.slice(from, hit.index).replace(/\b(Dr|Prof|Mr|Mrs|Ms|No|Rs|St)\./g, '$1 ');
  var end = lastAt_(/[!?\n]|\.(?!\d)(?=\s)/g, before);
  var s = before.slice(end + 1);
  if (!BY_.test(s) || OTHERS_.test(s)) return false;
  // "We hope to complete the repairs": the college's own work.
  s = s.replace(/\b((?:hopes?|plans?|aims?|intends?|wants?|tr(?:y|ies|ying)|expects?|working|going|likely|scheduled|planned|supposed|expected) to) \w+/gi, '$1');
  s = s.replace(/\b(?:do not|don'?t|never) (?:forget|fail|miss) to\b/gi, 'please');
  if (/\b(?:do not|don'?t|never|cannot|can'?t|(?:must|should|need) not|not allowed)\b/i.test(s)) return false;
  // A verb that asks: at the start, after "please", "to", "and" or a comma, or with a capital letter after a
  // heading or greeting ("Dear students Fill the form").
  var ask = lastAt_(new RegExp('(?:^[\\s\\-•*>\\d.)]*|[:;,–\\-•*]\\s*|\\b(?:please|kindly|to|and|or|then|also|must|should|can|may)\\s+(?:also\\s+|kindly\\s+)?)(?:' + ASK_VERBS_ + ')\\b(?!\\s+(?:will|is|are|was|has)\\b)', 'gi'), s);
  var caps = lastAt_(new RegExp('\\b(?:' + ASK_VERBS_.replace(/(^|\|)([a-z])/g, function (m, bar, c) { return bar + c.toUpperCase(); }) + ')\\s+(?!will\\b|is\\b|are\\b|has\\b|was\\b)[a-z]', 'g'), s);
  ask = Math.max(ask, caps);
  // "until" needs a verb of doing ("fill it until 30 Dec"); "you must stay until 30 Dec" is not a deadline.
  if (!/\b(?:till|until)\s*(?:the\s+)?(?:\w+day,?\s+)?$/i.test(s)) ask = Math.max(ask, lastAt_(new RegExp(MUST_, 'gi'), s));
  return ask >= 0 && ask >= lastAt_(COLLEGE_DOES_, s);
}
// "Last date to choose your hostel room is 3 January", "Last date without fine: 10 January".
var LAST_DATE_ = new RegExp('\\b(?:deadline|last date|last day|due date)\\b(?: (?:to|for|of|without)\\b[^.\\n:]{0,70})?\\s*(?:is|:|-|–)\\s*(?:on\\s+)?' + DAY_NAME_ + '$', 'i');
// A date written without a time takes the time given with the same day elsewhere ("due 30 Nov" in the subject,
// "by 30th November 2026, 11:59 PM" in the body).
// A timetable gives one time for every date ("Session: FN, 10:00 AM to 1:00 PM", "Time: 10:00 AM"): flat is
// passed to use it when no time is with the same day.
function timed_(hit, dates, flat) {
  if (!hit || hit.hasTime || hit.end) return hit;
  var day = function (x) { return Math.floor((x.date.getTime() + 330 * 60000) / 864e5); };
  var other = dates.filter(function (x) { return x.hasTime && !x.end && day(x) === day(hit); })[0];
  if (other) return { index: hit.index, stop: hit.stop, text: hit.text, date: other.date, hasTime: true };
  var lines = flat ? flat.match(/\b(?:time|timings?|session)\s*[:\-]\s*(?:[A-Z]{2}\s*[,:\-]\s*)?\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m|p\.?m)/gi) || [] : [];
  var t = lines.length === 1 ? readTime_(lines[0].replace(/^[^\d]*/, '')) : null;
  return t ? { index: hit.index, stop: hit.stop, text: hit.text, date: new Date(hit.date.getTime() + ((t.hour - 9) * 60 + t.minute) * 60000), hasTime: true } : hit;
}
// How sure a date is, and the sentence it came from (shown as "From the email: ..."). Sure: a written date right
// after clear words ("by", "last date", "closes on", "postponed to", "Date:", "exam on"). A day in words, or a date
// found only because it was the first one, is "Check this date".
var SURE_BEFORE_ = /(?:\bby|\bbefore|\bdue(?: on| by| date)?|deadline(?: is)?|(?:last date|last day|deadline|due date) (?:to|for|of|without) [^.\n:]{0,50}(?: is|:|-)|last date(?: is| to \w+| for [^.\n]{0,40})?|\bclos(?:e|es|ing)(?: on| by)?|\btill|\buntil|on or before|no later than|\b(?:postponed|rescheduled|extended|moved|shifted|preponed|changed) to|new (?:date|deadline|contest date|exam date|test date)|\bdate\s*[:\-]|\b(?:exam|examination|test|quiz|viva|meeting|session|workshop|event|webinar|talk|hackathon|contest)s?\s+(?:is\s+|will be\s+)?(?:on|from|held on|scheduled (?:on|for))|held on|scheduled (?:on|for)|starts? (?:on|from)|begins? (?:on|from)|will be (?:held|conducted) on|\bnow on|\b(?:postponed|rescheduled|extended|moved|shifted)\b[^.\n]{0,40}\bto|\b(?:today|tomorrow|tonight)\s*[(,])\s*[:\-]?\s*(?:the\s+)?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\s*)?$/i;
function sureOf_(flat, hit) {
  if (!hit) return { sure: false, quote: '' };
  // From the start of its sentence (after a greeting like "Dear students,") to the end of the sentence.
  var head = flat.slice(0, hit.index), from = Math.max(head.lastIndexOf('\n'), head.search(/[!?]\s(?=[^!?]*$)|\.(?!\d)\s(?=(?:[^.]|\.\d)*$)/)) + 1;
  var greet = /^[\s\S]*\b(?:dear|hi|hello|hey)\b[^,!.\n]{0,40}[,!]\s*/i.exec(head.slice(from));
  if (greet) from += greet[0].length;
  var rest = flat.slice(hit.stop), stop = rest.search(/[!?\n]|\.(?!\d)|\s(?:Dear|Hi|Hello|Hey)\b/);
  var quote = clean_(flat.slice(from, hit.stop + (stop < 0 ? rest.length : stop)));
  if (quote.length > 200) { var cut = Math.max(0, hit.index - from - 90); quote = (cut ? '…' : '') + quote.slice(cut, cut + 200).trim() + '…'; }
  var sure = !hit.words && !hit.first && SURE_BEFORE_.test(flat.slice(Math.max(0, hit.index - 60), hit.index));
  return { sure: sure, quote: quote };
}

// The new date of a change: "postponed to 24.12.2026", "rescheduled to Friday, 8 Jan", "New date: 2nd Dec".
var CHANGE_TO_ = '\\b(?:postponed|rescheduled|extended|moved|shifted|preponed|advanced|changed|deferred)\\b(?:[^.\\n]|\\.(?=\\d)){0,40}?\\bto\\b|\\bnew (?:date|deadline|last date|contest date|exam date|test date)\\b\\s*(?:is)?\\s*[:\\-]?|\\bnow (?:due|on|scheduled (?:on|for)|closes? on|close on)\\b';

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
  var dates = aheadOnly_(flat, findDates_(flat, email.date), email.date);
  var withWords = aheadOnly_(flat, findDates_(flat, email.date, true), email.date);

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

  // Registration closes: a date right after the closing words first ("Registrations ... close on 11 Jan"), then
  // a date near them, then a day in words ("Register by Thursday, 6 PM").
  var CLOSE_ = 'deadline|last date|regist\\w*[^.\\n]{0,60}?\\b(?:by|before|till|until|close[sd]?|closing|ends?)|\\bclos(?:e|es|ing) (?:on|by|at|today|tomorrow|tonight)|appl(?:y|ications?)[^.\\n]{0,40}?\\b(?:by|before|till|until|close[sd]?)|submit (?:by|before)|on or before|before|due';
  var deadline = timed_(dateNear_(flat, dates, CLOSE_, null, 30) ||
    dateNear_(flat, dates, 'deadline|last date|register (?:by|before)|registrations? (?:close|closes|ends?)|apply (?:by|before)|submit (?:by|before)|on or before|before|due') ||
    dateNear_(flat, withWords.filter(function (x) { return x.words; }), CLOSE_, null, 30), dates);
  // Strong words first ("the event is on"), then weak ones ("on").
  var moved = dateNear_(flat, dates, CHANGE_TO_, deadline, 30);
  var start = moved || dateNear_(flat, dates, '(?:event|hackathon|workshop|webinar|session|fest|contest|competition|seminar|programme|program|talk|quiz)\\s+(?:is|will be|starts?|begins?)\\s+(?:on|from)|held on|scheduled (?:on|for)|takes? place|starts? (?:on|from)|begins? (?:on|from)|event date|\\bdate\\s*[:\\-]', deadline) ||
    dateNear_(flat, dates, '\\bdate\\b|\\bon\\b|\\bwhen\\b|starts?|scheduled|held|begins?', deadline);
  if (start && deadline && start.index === deadline.index) start = null;
  if (!start && dates.length && (!deadline || dates[0].index !== deadline.index)) start = { index: dates[0].index, stop: dates[0].stop, text: dates[0].text, date: dates[0].date, end: dates[0].end, hasTime: dates[0].hasTime, first: true };
  start = timed_(start, dates);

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
  card.deadline_iso = deadline ? (deadline.end || deadline.date).toISOString() : ''; // a range closes on its last day
  var ds = sureOf_(flat, deadline), ss = sureOf_(flat, start);
  card.deadline_sure = ds.sure; card.deadline_quote = ds.quote;
  card.start_sure = ss.sure; card.start_quote = ss.quote;
  card.source = 'rules';
  card.rules = CARD_RULES;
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
  ['Register by', 'register\\w*|registrations?|enrol\\w*|apply|applications?'],
  ['Meeting', 'meet(?:ing)?s?|mandatory session|orientation|counsell?ing|mentor[- ]mentee']
];
var DUE_WORDS = 'deadline|last date|due date|due on|due by|is due|on or before|no later than';
var DUE_TIGHT = '\\b(?:by|before|deadline(?: is)?|due(?: on| by| date(?: is)?)?|last date(?: is)?|no later than|till|until)\\b\\s*[:\\-–]?\\s*(?:on\\s+|the\\s+)?';

// email = { subject, body, date }; section = the app's section key. Returns { iso, label } or null.
function findDeadline(email, section) {
  if (section !== 'academics' && section !== 'personal') return null;
  var subject = clean_(email.subject).replace(/^(re|fwd?|fw)\s*:\s*/gi, '');
  var flat = (subject + '\n' + stripQuoted_(String(email.body || ''))).replace(/([^\n])\n(?!\n)/g, '$1 ');
  var all = aheadOnly_(flat, findDates_(flat, email.date, true), email.date);
  var dates = all.filter(function (x) { return !x.words; });
  if (!all.length) return null;
  var kinds = DUE_KINDS.map(function (k) { return k[1]; }).join('|');
  var bodyAt = subject.length + 1;
  var first = function (list, test) { return list.filter(test)[0] || null; };
  var near = function (list) {
    return section === 'personal' ? dateNear_(flat, list, DUE_TIGHT, null, true)
      // A change, then a timetable's first date, then clear deadline words, then what students are
      // asked to do by a date (asked_), then any due word near a date.
      : dateNear_(flat, list, CHANGE_TO_, null, 30) || dateNear_(flat, list, '\\btime ?table\\b[^\\n]{0,160}?|following schedule[^\\n]{0,80}?', null, 40) || dateNear_(flat, list, '\\b(?:deadline|last date|due date|on or before|no later than)\\b(?: to \\w+| for [^.\\n:]{0,40})?\\s*(?:is|:|-)?', null, 12) ||
        first(list, function (x) { return LAST_DATE_.test(flat.slice(Math.max(0, x.index - 110), x.index)); }) || first(list, function (x) { return asked_(flat, x, bodyAt); }) ||
        dateNear_(flat, list, '\\b(?:' + DUE_WORDS + '|' + kinds + ')\\b');
  };
  // Written dates first; a day in words ("submit today by 5 PM") only when no written date fits.
  var hit = timed_(near(dates) || near(all.filter(function (x) { return x.words; })), all, flat);
  if (!hit) return null;
  var label = dueLabel_(flat, subject, hit);
  // Over a range ("pay between 15-17 Jan") a deadline is the last day; an exam starts on the first.
  var s = sureOf_(flat, hit);
  return { iso: (label !== 'Exam' && hit.end ? hit.end : hit.date).toISOString(), label: label, sure: s.sure, quote: s.quote };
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

// ---------- AI as a second reader ----------
// Only for a date the rules are not sure about, only after a tap, never for OTP mail. The AI is asked one
// question; its answer counts only if that day is really written in the email (aiDate). So the AI can pick
// between the dates in the mail, but it can never add one.
var AI_DATE_QUESTION = 'When is the main deadline (or, if there is none, the event) in this email? Reply with one line only: ' +
  'DATE: YYYY-MM-DD HH:MM in 24-hour time, or DATE: YYYY-MM-DD if no time is given, or DATE: none if the email gives no date.';
function aiDate(answer, email) {
  var m = /DATE:\s*(?:(none)|(\d{4})-(\d{2})-(\d{2})(?:[ T]+(\d{1,2}):(\d{2}))?)/i.exec(String(answer || ''));
  if (!m || m[1]) return null;
  var key = m[2] + '-' + m[3] + '-' + m[4];
  var subject = clean_(email.subject).replace(/^(re|fwd?|fw)\s*:\s*/gi, '');
  var flat = (subject + '\n' + stripQuoted_(String(email.body || ''))).replace(/([^\n])\n(?!\n)/g, '$1 ');
  var istDay = function (d) { return new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10); };
  var same = findDates_(flat, email.date, true).filter(function (d) {
    if (istDay(d.date) === key) return true;
    return d.end && key > istDay(d.date) && key <= istDay(d.end);
  })[0];
  if (!same) return null; // not written in the email: never trusted
  var h = m[5] != null ? Number(m[5]) : -1, mi = Number(m[6] || 0), iso;
  if (h >= 0 && h <= 23 && mi <= 59) iso = new Date(Date.UTC(Number(m[2]), Number(m[3]) - 1, Number(m[4]), h - 5, mi - 30)).toISOString();
  else iso = istDay(same.date) === key ? same.date.toISOString() : new Date(Date.UTC(Number(m[2]), Number(m[3]) - 1, Number(m[4]), 4, 0)).toISOString();
  return { iso: iso, quote: sureOf_(flat, same).quote };
}

// ---------- Changed and repeated deadlines ----------
// What an email says about an earlier deadline: { kind, from } or null. kind is cancelled, postponed, preponed,
// rescheduled, extended or repeat (a reminder of the same date). from is the old date when the email names it
// ("scheduled on 16.12.2026 is postponed", "extended from 15.12.2026 to ..."), so app/deadlines.js can tell a
// change to one paper of a timetable from a change to the whole deadline. Quoted older replies do not count.
var CHANGE_WORDS_ = [
  ['cancelled', /\b(?:cancel+(?:ed|lation)|called off|will not be (?:held|conducted))\b/i],
  ['postponed', /\b(?:postpon(?:ed|ement)|deferred)\b/i],
  ['preponed', /\b(?:prepon(?:ed|ement)|advanced|brought forward)\b/i],
  ['rescheduled', /\b(?:re-?schedul(?:ed|ing)|moved to|shifted to|changed to)\b/i],
  ['extended', /\b(?:extended|extension of (?:the )?(?:last|due) date)\b/i],
  ['repeat', /\b(?:reminder|remind(?:ing)? you|last (?:call|chance)|last day|closes? (?:today|tomorrow|tonight)|(?:\d+|one|two|three) (?:days?|weeks?) left|only \d+ days?|final notice)\b/i]
];
var CHANGE_FROM_ = /\b(?:from|scheduled (?:on|for)|earlier (?:scheduled|fixed)?\s*(?:on|for|to commence on)?|instead of|originally(?: scheduled)?(?: on| for)?)\s*(?:the\s+)?$/i;
function findChange(email) {
  var subject = clean_(email.subject).replace(/^(re|fwd?|fw)\s*:\s*/gi, '');
  var flat = (subject + '\n' + stripQuoted_(String(email.body || ''))).replace(/([^\n])\n(?!\n)/g, '$1 ');
  var kind = null;
  for (var i = 0; i < CHANGE_WORDS_.length && !kind; i++) if (CHANGE_WORDS_[i][1].test(flat)) kind = CHANGE_WORDS_[i][0];
  if (!kind) return null;
  var out = { kind: kind };
  if (kind !== 'repeat') {
    var dates = findDates_(flat, email.date);
    for (var j = 0; j < dates.length; j++) {
      if (CHANGE_FROM_.test(flat.slice(Math.max(0, dates[j].index - 45), dates[j].index))) { out.from = dates[j].date.toISOString(); break; }
    }
  }
  return out;
}

if (typeof module !== 'undefined') module.exports = { extractCardFree: extractCardFree, findDates_: findDates_, findDeadline: findDeadline, findChange: findChange, aiDate: aiDate, AI_DATE_QUESTION: AI_DATE_QUESTION,
  CARD_RULES: CARD_RULES, checkedCard_: checkedCard_, cardCurrent_: cardCurrent_, keptCard_: keptCard_ };
