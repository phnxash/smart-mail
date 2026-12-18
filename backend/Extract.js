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

// The date closest after a keyword (within 120 characters).
function dateNear_(text, dates, keywordRe, skip) {
  var re = new RegExp(keywordRe, 'gi'), m;
  while ((m = re.exec(text))) {
    for (var i = 0; i < dates.length; i++) {
      if (skip && dates[i] === skip) continue;
      var gap = dates[i].index - m.index;
      if (gap >= 0 && gap < 120) return dates[i];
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

if (typeof module !== 'undefined') module.exports = { extractCardFree: extractCardFree, findDates_: findDates_ };
