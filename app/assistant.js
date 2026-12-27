// Smart Mail - how the Mail Assistant reads a question. No AI and no browser needed, so the
// tests can run it in Node (tests/assistant.test.js).
// A message is small talk only when the WHOLE message is small talk: "hi", "how are you?",
// "what time is it?", "will it rain today?". "What time is the Arduino workshop?" is a mail question.
// When unsure, it is a mail question: the mail is searched and the matching emails go to the AI.
(function (root) {
  'use strict';

  var GREET_WORDS = '(?:hi+|hii+|hey+|heyy+|hello+|helo|hlo+|hlw|hai+|hy+|yo|hola|namaste|good (?:morning|afternoon|evening|night)|gm|gn)';
  var FILLER = '(?:there|all|everyone|smart ?mail|mail assistant|assistant|bot|buddy|bro|dude|friend|sir|ma\'?am|ai)';
  var END = '[\\s!.,~:)(?]*$';
  // The whole message is a greeting ("hi", "hello there!", "good morning").
  var GREET_ONLY = new RegExp('^' + GREET_WORDS + '(?:[\\s,!.]+' + FILLER + ')?' + END, 'i');
  // A greeting at the start, followed by something else ("hello, any workshops this week?").
  var GREET_LEAD = new RegExp('^' + GREET_WORDS + '(?:[\\s,!.]+' + FILLER + ')?(?:[\\s,!.:;-]+|$)', 'i');
  var HOWRU_ONLY = new RegExp('^(?:how (?:are|r) (?:you|u|ya)(?: doing)?(?: today)?|how(?:\'?s| is) it going|how do you do|how are things|' +
    'how(?:\'?s| is) (?:your day|life)|what\'?s ?up|wassup|wsp|sup)(?:[\\s,!.]+' + FILLER + ')?' + END, 'i');
  var THANKS_ONLY = new RegExp('^(?:thanks?|thank (?:you|u)(?: so much| a lot| very much)?|thanku|thx|ty|tq|tysm|tnx|ok(?:ay)?|k|cool|nice|great|awesome|' +
    'perfect|alright|got it|bye|good ?bye|see (?:you|ya)(?: later)?)(?:[\\s,!.]+(?:' + FILLER.slice(3, -1) + '|again))?[\\s!.]*$', 'i');
  var FINE_ONLY = /^(?:i'?m|i am|am) (?:fine|good|ok|okay|great|alright|doing (?:good|well|great|fine|ok))(?:,? thanks?| thank you)?(?:,? (?:and|what about|how about) (?:you|u)\??)?[\s!.]*$/i;
  // The whole message asks for the date, day or time ("what time is it?", "what's the date today?").
  var DATE_ONLY = /^(?:(?:what|wat)(?:'?s| is)? ?(?:the )?(?:date|day|time)(?: is it)?(?: (?:today|now|right now))?|what (?:date|day) is (?:it|today)(?: today)?|which (?:date|day) is (?:it|today)(?: today)?|(?:today'?s|todays) date|date today|time now|current (?:time|date)|day today|tell me (?:the )?(?:time|date|day)|(?:date|time|day))[\s?.!]*$/i;
  // The whole message asks about the weather. "Is the sports event cancelled due to rain?" is not one.
  var WHEN_WORDS = '(?: (?:today|now|right now|tomorrow|tonight|outside|here|later|in amaravati|at srm(?: ap)?|on campus))*';
  var WEATHER_ONLY = new RegExp('^(?:(?:what(?:\'?s| is)|how(?:\'?s| is)) (?:the )?(?:weather|temperature|forecast|climate)(?: like)?' + WHEN_WORDS +
    '|(?:the )?(?:weather|temperature|forecast)' + WHEN_WORDS +
    '|(?:is|will) it (?:going to )?(?:rain|be (?:hot|cold|sunny|cloudy|humid|rainy|raining))' + WHEN_WORDS +
    '|is it (?:raining|hot|cold|humid|sunny|cloudy)' + WHEN_WORDS +
    '|(?:any )?(?:rain|chance of rain)(?: (?:today|tomorrow|tonight))+)[\\s?.!]*$', 'i');

  // App questions: about a feature of Smart Mail, asked like a how-to, or naming the app.
  // Words that also appear in mail questions are narrowed: "sign in to the portal", "members of the club",
  // "install Python" and "is the fest free?" are mail questions.
  var APP_TOPIC = new RegExp('\\b(?:smart ?mail|this app|the app|categor(?:y|ies)|sections?|move to|move (?:an? |this |my |the )?(?:e-?mail|mail|message)s?|' +
    '(?<!club )members?(?! of\\b)|member list|admins?|privacy|permissions?|install(?: the)? (?:app|smart ?mail|it)|add to home ?screen|home ?screen|taskbar|' +
    'galaxy|3d|notif\\w*|digest|(?:sign|log) ?(?:in|out)\\b(?! ?(?:to|into|on|for|at) (?!smart ?mail|the app|this app))|logout|themes?|dark mode|light mode|settings|' +
    'pause|sorting|sorted|unsubscrib\\w*|labels?|otp page|undo send|year of study|what can you do|who are you|what are you|features?)\\b', 'i');
  var APP_COST = /\b(?:cost|costs|price|free|pay for|paid)\b/i; // only with the app's name: "is the fest free?" is about mail
  var APP_PHRASE = /^(?:how (?:do|can|should|would|does) \w+|how to|where (?:do|can|is|are) \w+|(?:can|could|will|would|do|does|is|are) \w+|what (?:is|are|does|do|happens)|what'?s|who (?:can|will|is|are)|why \w+|explain|help|tell me about)\b/i;
  var APP_NAME = /\b(?:smart ?mail|this app|the app|mail assistant)\b|^(?:who|what) are you\b|\bwhat can you do\b/i;
  // The app's own words, taken out before checking whether an app question names an email after all.
  var APP_WORDS = new RegExp('(?:' + APP_NAME.source + ')|(?:' + APP_COST.source + ')|(?:' + APP_TOPIC.source + ')', 'gi');
  // OTP questions ("where is my OTP?", "did I get the verification code?") get the answer about the OTPs &
  // passwords page: OTP mail is never searched or sent to the AI, so the mail can't answer them.
  // "The code for the lab" is not an OTP question.
  var OTP_Q = /\b(?:otps?|one[- ]time (?:passwords?|pass ?codes?|codes?|pins?)|verification codes?|login codes?|security codes?|2fa(?: codes?)?|passcodes?)\b/i;
  // A few words with nothing that points to mail ("hi Ravi" after the greeting is taken off).
  var SIGNAL = /[?@]|\b(what|when|where|who|whom|which|why|how|any|anything|did|do|does|is|are|was|were|can|could|will|would|should|show|list|find|tell|give|summar\w*|draft|reply|write|send|sent|mails?|e-?mails?|messages?|inbox|deadlines?|due|exams?|events?|today|tomorrow|week|month)\b/i;

  // "call me Ravi", "my name is Ravi Teja": only when that is the whole message, never inside a question
  // ("did Rahul call me today?" is a mail question and must not rename anyone).
  var NAME_SET = /^(?:(?:hi+|hey+|hello+)[\s,!.]+)?(?:my name is|my name'?s|call me|you can call me|please call me|i'?m called|i am called|i go by)\s+([a-z][a-z'-]{1,20})(?:\s+([a-z][a-z'-]{1,20}))?(?:[\s,]+please)?[\s.!]*$/i;
  var NOT_NAMES = {};
  ('later back again now soon tomorrow today tonight asap maybe sometime when if please once after before anytime then there here up out by at on in ' +
   'the a an that this it him her them me you us what whatever anything nothing not no yes sir madam maam bro dude buddy friend').split(' ').forEach(function (w) { NOT_NAMES[w] = 1; });
  function nameStatement(q) {
    var text = clean(q);
    if (text.indexOf('?') !== -1) return '';
    var m = NAME_SET.exec(text);
    if (!m || NOT_NAMES[m[1].toLowerCase()] || (m[2] && NOT_NAMES[m[2].toLowerCase()])) return '';
    return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  }

  // "forget everything", "clear your memory": only as the whole message. The app asks before deleting.
  // "Did anyone forget all about the lab?" is a mail question.
  // "Forget my roll number" asks about that one note only.
  var FORGET_ASK = '^(?:(?:please|pls|can you|could you|kindly)\\s+)?', FORGET_END = '(?:\\s+(?:please|now))?[\\s!.?]*$';
  var FORGET_ALL = new RegExp(FORGET_ASK + '(?:(?:forget|delete|erase|clear) (?:everything|all(?: of it| that)?|anything|whatever|what)(?: that)?(?: (?:you|i)(?:\'ve| have)? (?:remember(?:ed)?|know|learn(?:ed|t)|saved|stored|said|told you))(?: about me)?' +
    '|forget (?:everything|all(?: of it| that)?)(?: about me)?|forget (?:about )?me|(?:clear|delete|reset|wipe|erase) (?:your |the |my )?memory)' + FORGET_END, 'i');
  var FORGET_ONE = new RegExp(FORGET_ASK + '(?:forget|delete|erase) my (name|nickname|roll (?:number|no\\.?)|(?:registration|phone|mobile|room) number|branch|department|section|year|hostel|room|address|birthday|age|college|course|preferences?|details|info(?:rmation)?)' + FORGET_END, 'i');
  // null, { all: true } or { what: 'roll number' }.
  function forgetWhat(q) {
    var text = clean(q).replace(/[‘’]/g, '\''), one = FORGET_ONE.exec(text);
    if (FORGET_ALL.test(text) || (one && /^(?:details|info)/i.test(one[1]))) return { all: true };
    return one ? { what: one[1].toLowerCase() } : null;
  }

  function clean(q) { return String(q == null ? '' : q).replace(/\s+/g, ' ').trim(); }

  // A first name from an email address, only when it looks like one: "ashish_vegesna@srmap.edu.in" -> "Ashish".
  // A roll number ("ap22110010123@...") or a role ("info@", "test.student@") gives '', and a sign-off says
  // "[Your name]" instead. The server has the same rule (firstName_ in backend/Chat.js).
  var NOT_A_NAME = /^(?:info|admin|office|contact|support|hello|mail|noreply|test|student|user|team|hod|dean|cse|ece|eee|me)$/;
  function nameFromEmail(email) {
    var local = String(email || '').split('@')[0].toLowerCase();
    if (/^[a-z]{0,3}\d{4,}/.test(local)) return ''; // a roll number, not a name
    var w = local.split(/[^a-z]+/)[0] || '';
    return w.length >= 2 && w.length <= 20 && !NOT_A_NAME.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : '';
  }

  // What kind of message is this? Returns { kind, text, greeted }.
  // kind: name ("call me Ravi"), forget ("forget everything"), greet, howru, thanks, fine, date, weather (small talk), app, or mail.
  // text: the message without a leading greeting (search with this).
  function classify(q) {
    var text = clean(q);
    if (!text) return { kind: 'mail', text: '', greeted: false };
    var name = nameStatement(text);
    if (name) return { kind: 'name', name: name, text: text, greeted: false };
    var gone = forgetWhat(text);
    if (gone) return { kind: 'forget', text: text, greeted: false, all: !!gone.all, what: gone.what || '' };
    if (GREET_ONLY.test(text)) return { kind: 'greet', text: text, greeted: true };
    var greeted = false;
    var lead = GREET_LEAD.exec(text);
    if (lead) { greeted = true; text = text.slice(lead[0].length).trim(); }
    if (!text) return { kind: 'greet', text: clean(q), greeted: true };
    var kind = HOWRU_ONLY.test(text) ? 'howru' : THANKS_ONLY.test(text) ? 'thanks' : FINE_ONLY.test(text) ? 'fine' :
      DATE_ONLY.test(text) ? 'date' : WEATHER_ONLY.test(text) ? 'weather' : '';
    if (kind) return { kind: kind, text: text, greeted: greeted };
    if (greeted && !SIGNAL.test(text) && text.split(' ').length <= 2) return { kind: 'greet', text: clean(q), greeted: true };
    if (OTP_Q.test(text)) return { kind: 'app', topic: 'otp', text: text, greeted: greeted };
    if ((APP_TOPIC.test(text) && (APP_PHRASE.test(text) || APP_NAME.test(text))) || (APP_COST.test(text) && APP_NAME.test(text))) return { kind: 'app', text: text, greeted: greeted };
    return { kind: 'mail', text: text, greeted: greeted };
  }
  // Does the question point back at the last answer ("reply to it", "when is that due?", "the first one")?
  // Only then are the emails from the last answer searched again.
  var FOLLOW_UP = /\b(it|its|it's|this|that|them|those|these|they|he|she|him|her|there|the (?:first|second|third|last|other|same) one|first one|second one|tell me more|more (?:about|details|info))\b/i;
  function isFollowUp(q) { return FOLLOW_UP.test(clean(q)); }
  function isSmallTalk(kind) { return ['greet', 'howru', 'thanks', 'fine', 'date', 'weather'].indexOf(kind) !== -1; }
  // Is this app question about an email after all? Only when what is left of it, without the app's own words,
  // still matches an email's subject or sender: "what are the sections in the HackSRM rules?" is about the
  // HackSRM email, but "is smart mail free?" is about the app even when Rahul asks "are you free after class?".
  // OTP questions never are (OTP mail is never searched).
  // Returns the emails found for that rest (searched without the app's words), or null; .query is the rest,
  // for answers that search again.
  function aboutMail(said, mails, opts) {
    if (!said || said.kind !== 'app' || said.topic === 'otp') return null;
    var rest = clean(String(said.text || '').replace(APP_WORDS, ' '));
    if (!words(rest).length) return null;
    var found = search(rest, mails, opts);
    if (!found.strong) return null;
    found.query = rest;
    return found;
  }

  // ---------- Finding the right emails (in the browser; the AI gets only these) ----------
  var STOP = {};
  ('the a an and or of to in on for at by is are was were be been am i me my mine you your it its this that these those ' +
   'what which who whom whose when where why how do does did any anything some all about from with have has had there their ' +
   'them they he she his her our we us can could would should will shall may might must just get got tell show find give list ' +
   'mail mails email emails message messages please pls hey hi hello thanks thank yes no not into than then so if out up down ' +
   'new latest recent last today yesterday tomorrow week weeks month year inbox gmail like also more most much many need want ' +
   'summary summarise summarize draft reply write next this coming tonight weekend days day past').split(' ').forEach(function (w) { STOP[w] = 1; });
  var SECTION_WORDS = [
    [/\b(exams?|tests?|quiz|academic|class(es)?|lectures?|assignments?|marks|results?|timetable|semester|attendance|course|faculty|professor|lab)\b/, 'academics'],
    [/\b(opportunit\w*|hackathons?|internships?|jobs?|events?|competitions?|workshops?|webinars?|placements?|fests?|clubs?|register\w*|prizes?)\b/, 'opportunities'],
    [/\b(personal|friends?|direct|people|person|someone|anyone|dm)\b/, 'personal'],
    [/\b(junk|spam|promotions?|ads?)\b/, 'junk'],
    [/\b(scams?|frauds?|fake)\b/, 'scam']
  ];
  var MAILISH = /\b(mails?|emails?|inbox|messages?|sent|send|reply|replies|draft|wrote|write|from|unread|starred|pinned|deadlines?|exams?|summari[sz]e|notice|circular|otp|codes?)\b/;
  function stem(w) { return w.length > 4 ? w.replace(/(ings?|es|s)$/, '') : w; }
  function tokens(q) {
    // Letters of any script are kept, with their vowel signs (\p{M}): "పరీక్ష" and "परीक्षा" are words too.
    return String(q).toLowerCase().replace(/smart ?mail|mail assistant/g, ' ').replace(/[^\p{L}\p{M}\p{N}@.\s-]/gu, ' ').split(/\s+/).map(function (w) {
      return w.replace(/^[.\-]+|[.\-]+$/g, '');
    }).filter(function (w) { return w.length > 2 && !STOP[w]; });
  }
  function words(q) { return tokens(q).map(stem); }

  // ---------- Time words ----------
  // "Mails from last week" is about when the mail ARRIVED (received). "Exams next week", "what is due this
  // week?" are about when the thing HAPPENS (deadline or event date), and older mail must not be dropped.
  var DAY = 864e5;
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function addDays(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
  function weekStart(t) { var d = new Date(dayStart(t)); return addDays(d.getTime(), -((d.getDay() + 6) % 7)); } // Monday
  function monthStart(t, add) { var d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + (add || 0), 1).getTime(); }
  function fmtDay(t) { return new Date(t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); }
  var HAPPEN = /\b(due|deadlines?|exams?|examinations?|tests?|quiz(?:zes)?|assignments?|submissions?|submit|events?|workshops?|hackathons?|webinars?|seminars?|fests?|meetings?|class(?:es)?|lectures?|labs?|happen\w*|upcoming|coming up|scheduled?|planned|starts?|begins?|held|closes?|closing|registrations?|register|last date|fees?|payments?|pay|holidays?|results?|interviews?|placements?|drives?|contests?|competitions?|convocation)\b/i;
  var ARRIVED = /\b(received|receive|got|get|came|come in|arrived|sent|new|latest|recent|mails?|e-?mails?|messages?|inbox|wrote|written)\b/i;
  var ARRIVED_VERB = /\b(received|got|came|arrived|sent me|did (?:i|we) get|new)\b/i;
  // A weekday ("next friday", "by fri") or a date ("25 dec", "dec 25th"). Short names count only after a cue word,
  // so "I sat for the exam" is not Saturday. "next friday" is Friday of next week, like "next week".
  var DAYS = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6 };
  var WEEKDAY = /\b(?:(next|this|coming|last|on|by|before|until|till)\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)\b/;
  var MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  var DAY_MONTH = new RegExp('\\b(?:(on|by|before|until|till)\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+' + MON + '\\b|\\b(?:(on|by|before|until|till)\\s+)?' + MON + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b');
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function oneDay(cue, d, t0, tense) {
    if (cue === 'by' || cue === 'until' || cue === 'till') return { tense: 'future', from: t0, to: addDays(d, 1), label: 'by ' + fmtDay(d) };
    if (cue === 'before') return { tense: 'future', from: t0, to: d, label: 'before ' + fmtDay(d) };
    return { tense: tense, from: d, to: addDays(d, 1), label: fmtDay(d) };
  }
  function weekdayRange(q, t0, w0) {
    var re = new RegExp(WEEKDAY.source, 'g'), m;
    while ((m = re.exec(q))) {
      if (m[2].length >= 6 || m[1]) return weekdayOf(q, m[1] || '', DAYS[m[2]], t0, w0);
    }
    return null;
  }
  function weekdayOf(q, cue, want, t0, w0) {
    var dow = new Date(t0).getDay();
    if (cue === 'next') return oneDay(cue, addDays(w0, 7 + (want + 6) % 7), t0, 'future');
    if (cue === 'last') return oneDay(cue, addDays(t0, -(((dow - want + 7) % 7) || 7)), t0, 'past');
    if ((!cue || cue === 'on') && ARRIVED_VERB.test(q)) return oneDay(cue, addDays(t0, -((dow - want + 7) % 7)), t0, 'past'); // "mail I got on friday"
    return oneDay(cue, addDays(t0, (want - dow + 7) % 7), t0, 'future');
  }
  function dayMonthRange(q, t0) {
    var m = DAY_MONTH.exec(q);
    if (!m) return null;
    var cue = m[1] || m[4] || '', d = Number(m[2] || m[6]), mon = MONTHS[(m[3] || m[5]).slice(0, 3)], y = new Date(t0).getFullYear(), best = null;
    [y - 1, y, y + 1].forEach(function (yy) { // the nearest one: "5 jan" in December is next January
      var x = new Date(yy, mon, d).getTime();
      if (new Date(x).getDate() === d && (best === null || Math.abs(x - t0) < Math.abs(best - t0))) best = x;
    });
    return best === null ? null : oneDay(cue, best, t0, best >= t0 ? 'future' : 'past');
  }
  // Returns { kind: 'received' | 'happens', from, to (ms, to is not included), label } or null.
  // kind (optional) says what is meant instead of guessing from the words: Ask's "Has deadline" chip means 'happens'.
  function range(question, now, kind) {
    var q = String(question || '').toLowerCase(), t = now == null ? Date.now() : +now, t0 = dayStart(t), w0 = weekStart(t);
    var p = null, n;
    if (/\bday after tomorrow\b/.test(q)) p = { tense: 'future', from: addDays(t0, 2), to: addDays(t0, 3), label: 'the day after tomorrow' };
    else if (/\btomorrow\b/.test(q)) p = { tense: 'future', from: addDays(t0, 1), to: addDays(t0, 2), label: 'tomorrow (' + fmtDay(addDays(t0, 1)) + ')' };
    else if (/\bnext week\b/.test(q)) p = { tense: 'future', from: addDays(w0, 7), to: addDays(w0, 14), label: 'next week (' + fmtDay(addDays(w0, 7)) + ' to ' + fmtDay(addDays(w0, 13)) + ')' };
    else if (/\bnext month\b/.test(q)) p = { tense: 'future', from: monthStart(t, 1), to: monthStart(t, 2), label: 'next month (' + new Date(monthStart(t, 1)).toLocaleDateString('en-IN', { month: 'long' }) + ')' };
    else if ((n = /\b(?:next|coming|within(?: the next)?) (\d{1,3}) days?\b/.exec(q))) p = { tense: 'future', from: t0, to: addDays(t0, +n[1] + 1), label: 'the next ' + n[1] + ' days' };
    else if ((n = /\bin (\d{1,3}) days?\b/.exec(q))) p = { tense: 'future', from: addDays(t0, +n[1]), to: addDays(t0, +n[1] + 1), label: 'in ' + n[1] + ' days' };
    else if (/\bweekend\b/.test(q)) p = { tense: 'present', from: Math.max(t0, addDays(w0, 5)), to: addDays(w0, 7), label: 'this weekend' };
    else if (/\b(?:today|today'?s|tonight)\b/.test(q)) p = { tense: 'present', from: t0, to: addDays(t0, 1), label: 'today' };
    else if (/\byesterday\b/.test(q)) p = { tense: 'past', from: addDays(t0, -1), to: t0, label: 'yesterday' };
    else if (/\blast week\b/.test(q)) p = { tense: 'past', from: addDays(w0, -7), to: w0, label: 'last week (' + fmtDay(addDays(w0, -7)) + ' to ' + fmtDay(addDays(w0, -1)) + ')' };
    else if ((n = /\b(?:last|past) (\d{1,3}) days?\b/.exec(q))) p = { tense: 'past', from: addDays(t0, -n[1]), to: addDays(t0, 1), label: 'the last ' + n[1] + ' days' };
    else if (/\bpast week\b/.test(q)) p = { tense: 'past', from: addDays(t0, -7), to: addDays(t0, 1), label: 'the last 7 days' };
    else if (/\blast month\b/.test(q)) p = { tense: 'past', from: monthStart(t, -1), to: monthStart(t, 0), label: 'last month' };
    else if (/\bthis week\b/.test(q)) p = { tense: 'present', week: true, label: 'this week' };
    else if (/\bthis month\b/.test(q)) p = { tense: 'present', month: true, label: 'this month' };
    if (!p) p = weekdayRange(q, t0, w0) || dayMonthRange(q, t0);
    if (!p) return null;
    var happens = kind ? kind === 'happens' : p.tense === 'future' || (HAPPEN.test(q) && !ARRIVED_VERB.test(q) && (p.tense === 'present' || !ARRIVED.test(q)));
    kind = happens ? 'happens' : 'received';
    // "This week" for something still ahead is today and the next 6 days, as on Today (SMLook.urgency), so on a Saturday it
    // still has Monday's work. For mail that arrived it is since Monday.
    if (p.week) { p.from = kind === 'happens' ? t0 : w0; p.to = addDays(p.from, 7); p.label = 'this week (' + (kind === 'happens' ? 'until ' + fmtDay(addDays(t0, 6)) : 'since ' + fmtDay(w0)) + ')'; }
    if (p.month) { p.from = kind === 'happens' ? t0 : monthStart(t, 0); p.to = monthStart(t, 1); }
    return { kind: kind, from: p.from, to: p.to, label: p.label };
  }
  // When the thing in an email happens: its deadline, or the event/deadline date on its card.
  function whenOf(m, card) {
    var c = card ? card(m) : null, out = [];
    [m && m.deadline, c && c.event_start_iso, c && c.deadline_iso].forEach(function (d) { var x = d ? new Date(d).getTime() : NaN; if (!isNaN(x)) out.push(x); });
    return out;
  }
  function happensIn(m, r, card) { return whenOf(m, card).some(function (x) { return x >= r.from && x < r.to; }); }

  // What the search and the AI read about one email (preview, card details and deadline).
  function mailText(m, card) {
    var c = card ? card(m) : null;
    var extra = c ? [c.event_name, c.summary, c.date_time, c.venue, c.registration_deadline, c.eligibility, c.prizes].filter(function (x) { return x && x !== 'Not mentioned'; }).join(' · ') : '';
    return (m.snippet || '') + (extra ? '\n[Details found: ' + extra + ']' : '') +
      (m.deadline ? '\n[' + (m.deadlineLabel || 'Deadline') + ': ' + new Date(m.deadline).toString().slice(0, 21) + ']' : '');
  }
  // A search word matches from the start of a word ("turn" is not in "return"). Short words must be the whole
  // word with a normal ending ("fee" is not "feedback", "lab" is not "label", but "exam" finds "examination").
  function wordRe(w) {
    var e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var L = '\\p{L}\\p{M}\\p{N}'; // a letter, vowel sign or digit of any script
    return new RegExp('(?:^|[^' + L + '])' + e + (w.length >= 5 ? '' : '(?:s|es|e|ed|d|ing|ings|ination|inations|er|ers)?(?![' + L + '])'), 'u');
  }

  // Finds the emails that answer a question. opts: { pinned: [emails to include first], card: fn(m), now: ms }.
  // Returns up to 12 emails, with .strong (a subject or sender word matched), .mailish and .range.
  function search(question, mails, opts) {
    opts = opts || {};
    var q = String(question || '').toLowerCase();
    // "Upcoming" says when, not what: it must not find "Upcoming hackathon" for a question about exams.
    var ws = words(q).filter(function (w) { return w !== stem('upcoming'); }), r = range(q, opts.now), card = opts.card;
    var secs = SECTION_WORDS.filter(function (s) { return s[0].test(q); }).map(function (s) { return s[1]; });
    var wantJunk = secs.indexOf('junk') >= 0, wantScam = secs.indexOf('scam') >= 0;
    var future = /\b(upcoming|coming|next|deadline|due|tomorrow|soon|when|schedule|plan)\b/.test(q);
    var now = opts.now == null ? Date.now() : +opts.now;
    var all = (mails || []).filter(function (m) { return m.section !== 'otp' && (wantJunk || m.section !== 'junk') && (wantScam || m.section !== 'scam'); });
    if (r && r.kind === 'received') { // when it arrived: keep only mail from that time (if there is any)
      var inRange = all.filter(function (m) { var t = new Date(m.date).getTime(); return t >= r.from && t < r.to; });
      if (inRange.length) all = inRange;
    }
    // A word counts only from the start of a word: "turn" is not in "return".
    var res = ws.map(wordRe);
    var scored = all.map(function (m) {
      var subj = (m.subject || '').toLowerCase(), who = ((m.fromName || '') + ' ' + (m.from || '')).toLowerCase();
      var body = mailText(m, card).toLowerCase(), reason = (m.reason || '').toLowerCase(), hit = 0, strong = 0;
      res.forEach(function (re) {
        if (re.test(subj)) { hit += 4; strong++; }
        if (re.test(who)) { hit += 5; strong++; }
        if (re.test(body)) hit += 1.5;
        if (re.test(reason)) hit += 0.5;
      });
      var s = hit;
      var inWindow = !!(r && r.kind === 'happens' && happensIn(m, r, card)); // when it happens: older mail counts too
      if (inWindow) s += 6;
      if (secs.indexOf(m.section) >= 0) s += 3;
      if (future && m.deadline && new Date(m.deadline).getTime() > now) s += 2.5;
      var age = Math.max(0, (now - new Date(m.date).getTime()) / DAY);
      s += 1.5 * Math.exp(-age / 7);
      if (m.starred || m.pinned) s += 0.5;
      return { m: m, s: s, hit: hit, strong: strong, inWindow: inWindow };
    });
    var anyHit = scored.some(function (x) { return x.hit > 0; });
    // Being on in the time asked about is enough only when no kind of mail was named ("exams this week" is not a workshop).
    if (anyHit) scored = scored.filter(function (x) { return x.hit > 0 || (x.inWindow && !secs.length) || secs.indexOf(x.m.section) >= 0; });
    else if (secs.length) scored = scored.filter(function (x) { return secs.indexOf(x.m.section) >= 0; });
    scored.sort(function (a, b) { return b.s - a.s; });
    var picked = [];
    (opts.pinned || []).forEach(function (m) { if (m && m.section !== 'otp' && picked.indexOf(m) < 0) picked.push(m); });
    scored.forEach(function (x) { if (picked.length < 12 && picked.indexOf(x.m) < 0) picked.push(x.m); });
    picked.strong = scored.some(function (x) { return x.strong > 0; });
    picked.mailish = picked.strong || !!r || secs.length > 0 || future || MAILISH.test(q) || (opts.pinned || []).length > 0;
    picked.range = r;
    return picked;
  }

  // ---------- Basic mode (no AI): answer from the emails themselves ----------
  // A question that names a topic ("when is the fee payment due?") is answered from the emails that really
  // match that topic. Only a general question ("what deadlines are coming up?") lists every deadline.
  var GENERIC = {};
  ('deadline deadlines due upcoming soon schedule scheduled date dates time timing day when where what which who why how there ' +
   'list show tell find give send sent receive received cell office notice notices anything something everything happening happen happened ' +
   'start starts begin begins held close closes closing last venue place location room hall sir madam college university srm ' +
   'opportunity opportunities course courses people personal personally person someone anyone friend friends important unread starred pinned ' +
   'academic academics class classes still yet already ever even only really actually maybe exactly kindly right now currently ' +
   'mail mails email emails message messages update updates info information details detail').split(' ').forEach(function (w) { GENERIC[w] = 1; GENERIC[stem(w)] = 1; });
  var KINDS = [
    ['exam', /\b(exams?|examinations?|tests?|quiz(?:zes)?|mid-?sem\w*|end-?sem\w*|timetable)\b/i],
    ['assignment', /\b(assignments?|submissions?|submit|records?|homework|projects?)\b/i],
    ['event', /\b(events?|workshops?|webinars?|seminars?|fests?|hackathons?|competitions?|contests?|challenges?|meetups?)\b/i],
    ['registration', /\b(registrations?|register|sign-?ups?|apply|applications?)\b/i]
  ];
  var KIND_WORDS = {};
  'exam examination test quiz timetable assignment submission submit record homework project event workshop webinar seminar fest hackathon competition contest challenge meetup registration register signup apply application'
    .split(' ').forEach(function (w) { KIND_WORDS[w] = 1; KIND_WORDS[stem(w)] = 1; });
  // The words that name WHAT the question is about (not "when", "deadline", "workshop" or "mail").
  // Returns stems (for matching) with .raw (the words as typed, for messages).
  function topicWords(q) {
    var raw = tokens(q).filter(function (w) { var st = stem(w); return !GENERIC[w] && !GENERIC[st] && !KIND_WORDS[w] && !KIND_WORDS[st] && !/^\d{1,2}$/.test(w); });
    var out = raw.map(stem);
    out.raw = raw;
    return out;
  }
  function kindsOf(q) { return KINDS.filter(function (k) { return k[1].test(q); }).map(function (k) { return k[0]; }); }
  // Keeps the items about the exact kind word used ("workshops"), else the wider group (events), else all.
  function byKind(items, q, kinds, textOf) {
    var used = tokens(q).filter(function (w) { return KIND_WORDS[w] || KIND_WORDS[stem(w)]; }).map(stem);
    var exact = items.filter(function (x) { var t = textOf(x).toLowerCase(); return used.some(function (w) { return wordRe(w).test(t); }); });
    if (exact.length) return exact;
    var group = items.filter(function (x) { var t = textOf(x); return KINDS.some(function (k) { return kinds.indexOf(k[0]) !== -1 && k[1].test(t); }); });
    return group.length ? group : items;
  }
  // For a general question about one kind ("what exams are coming?"): only that kind, or nothing. The subject says what
  // an email is; the text counts only in the category that kind belongs to ("after your exams" is in many posters).
  var KIND_HOME = { exam: ['academics'], assignment: ['academics', 'personal'], event: ['opportunities'], registration: ['opportunities'] };
  var KIND_NAME = { exam: 'exams', assignment: 'assignments', event: 'events', registration: 'registrations' };
  function isKind(m, kind) {
    var re = KINDS.filter(function (k) { return k[0] === kind; })[0][1], head = (m.subject || '') + ' ' + (m.deadlineLabel || '');
    if (re.test(head)) return true;
    var other = KINDS.some(function (k) { return k[0] !== kind && k[1].test(head); });
    return !other && KIND_HOME[kind].indexOf(m.section) !== -1 && re.test(plainText(m));
  }
  function onlyKinds(items, q, kinds) {
    // "Which hackathons can I register for?" is about hackathons; "register" only says they must still be open.
    if (kinds.length === 2 && kinds.indexOf('event') !== -1 && kinds.indexOf('registration') !== -1) { kinds = ['event']; q = q.replace(/\b(?:register\w*|registrations?|apply|sign ?up)\b/gi, ' '); }
    var list = items.filter(function (x) { return kinds.some(function (k) { return isKind(x.m, k); }); });
    if (kinds.length === 1 && kinds[0] === 'exam') { // a quiz is an exam too, but "when is my quiz" wants the quiz when there is one
      var quiz = /\bquiz/i.test(q) && !/\b(?:exams?|examinations?|tests?)\b/i.test(q) ? list.filter(function (x) { return /\bquiz/i.test(x.m.subject || ''); }) : [];
      return quiz.length ? quiz : list;
    }
    if (kinds.length !== 1) return list;
    return byKind(list, q, kinds, function (x) { return (x.m.subject || '') + ' ' + (x.m.deadlineLabel || ''); });
  }
  function fmtWhen(t) {
    var d = new Date(t);
    return d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }
  function daysLeft(t, now) {
    var n = Math.round((dayStart(t) - dayStart(now)) / DAY);
    return n < 0 ? 'passed' : n === 0 ? 'today' : n === 1 ? 'tomorrow' : n + ' days left';
  }
  function plainText(m) { return String((m.body || m.snippet || '')).replace(/\s+/g, ' ').trim(); }
  // How well one email matches the topic words: how many are in it, and how many in its subject or sender.
  // Words in many senders' names ("Coding Club", "Placement Cell"): alone they do not say who sent it.
  var ORG_WORDS = { club: 1, team: 1, cell: 1, office: 1, committee: 1, department: 1, dept: 1, society: 1, council: 1, desk: 1, centre: 1, center: 1, group: 1, university: 1, srm: 1, ap: 1, program: 1, programme: 1, network: 1 };
  function topicMatch(m, tw) {
    var subj = (m.subject || '').toLowerCase(), who = ((m.fromName || '') + ' ' + (m.from || '')).toLowerCase();
    var body = plainText(m).toLowerCase(), found = 0, strong = 0, sender = 0;
    tw.forEach(function (w) {
      var re = wordRe(w);
      var bySender = re.test(who), inHead = bySender || re.test(subj);
      if (bySender && !ORG_WORDS[w]) sender++;
      if (inHead) strong++;
      if (inHead || re.test(body)) found++;
    });
    return { found: found, strong: strong, sender: sender };
  }
  // Really about the topic: the question names who sent it ("did Rahul..."), or most topic words are in it
  // and at least one is in the subject. ("Free" in "are you free after class?" is not a free elective notice.)
  function really(mt, n) { return mt.sender >= 1 || (n === 1 ? mt.found === 1 : mt.strong >= 1 && mt.found / n >= 0.6); }
  // The sentence of an email that says the most about the topic.
  function excerpt(m, tw) {
    var parts = plainText(m).split(/(?<=[.!?])\s+/), best = '', score = -1;
    var G = root.SMGuard || (typeof require === 'function' ? require('./guard.js') : null);
    parts.forEach(function (p) {
      if (G && G.injected(p)) return; // never quote text that gives orders to an AI
      var n = tw.filter(function (w) { return wordRe(w).test(p.toLowerCase()); }).length;
      if (n > score) { score = n; best = p; }
    });
    best = best || (G && G.injected(plainText(m)) ? '' : plainText(m));
    return best.length > 220 ? best.slice(0, 217).replace(/\s+\S*$/, '') + '…' : best;
  }
  function whenLines(m, card, now) {
    var out = [], c = card ? card(m) : null;
    if (m.deadline && !isNaN(new Date(m.deadline))) out.push((m.deadlineLabel || 'Deadline') + ': **' + fmtWhen(m.deadline) + '** (' + daysLeft(new Date(m.deadline).getTime(), now) + ')');
    if (c && c.date_time && c.date_time !== 'Not mentioned') out.push('When: ' + c.date_time);
    if (c && c.registration_deadline && c.registration_deadline !== 'Not mentioned' && !m.deadline) out.push('Register by: ' + c.registration_deadline);
    return out;
  }
  function whereLine(m, card) {
    var c = card ? card(m) : null;
    return c && c.venue && c.venue !== 'Not mentioned' ? 'Where: **' + c.venue + '**' : '';
  }
  function fromLine(m) { return (m.fromName || m.from || 'someone') + ', ' + new Date(m.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }

  // The emails whose date a newer email changed (app/deadlines.js): opts.hidden, else worked out here.
  function replacedIds(mails, opts) {
    if (opts.hidden) return opts.hidden;
    var D = root.SMDeadlines;
    if (!D && typeof require === 'function') { try { D = require('./deadlines.js'); } catch (e) { D = null; } }
    if (!D) return {};
    try { return D.merge(mails, { findChange: root.SMRules && root.SMRules.findChange }).hidden; } catch (e) { return {}; }
  }

  // opts: { card: fn(m), now: ms, found: search results, hidden: mail ids to leave out (optional) }. Returns { text, sources } or null.
  function basicAnswer(question, mails, opts) {
    opts = opts || {};
    var q = String(question || ''), lower = q.toLowerCase(), now = opts.now == null ? Date.now() : +opts.now, card = opts.card;
    var pool = (mails || []).filter(function (m) { return m.section !== 'otp' && m.section !== 'junk' && m.section !== 'scam'; });
    var r = range(q, now), tw = topicWords(q), kinds = kindsOf(lower);
    var whenQ = /\b(when|what time|what day|what date|which day|which date|deadline|due|last date|until|by when|how long|how many days|closes?|starts?|begins?)\b/i.test(q);
    var whereQ = /\b(where|venue|location|room|hall|place)\b/i.test(q);
    var deadlineQ = whenQ || /\b(upcoming|coming up|next|schedule|soon|exams?|deadlines?|register|registration|apply|sign ?up|still open)\b/i.test(q) || (r && r.kind === 'happens');
    if (tw.length) {
      // A topic was named: answer only from the emails that really match it.
      if (r && r.kind === 'received') pool = pool.filter(function (m) { var t = new Date(m.date).getTime(); return t >= r.from && t < r.to; });
      var hits = pool.map(function (m) { return { m: m, mt: topicMatch(m, tw) }; }).filter(function (x) { return really(x.mt, tw.length); });
      if (kinds.length) hits = byKind(hits, q, kinds, function (x) { return (x.m.subject || '') + ' ' + plainText(x.m) + ' ' + (x.m.deadlineLabel || ''); });
      hits.sort(function (a, b) { return (b.mt.found - a.mt.found) || (b.mt.strong - a.mt.strong) || (new Date(b.m.date) - new Date(a.m.date)); });
      hits = hits.slice(0, 3);
      if (!hits.length) {
        return { sources: [], text: 'I couldn\'t find ' + (whereQ ? 'where that is' : whenQ ? 'that date' : 'that') + ' in your mail. I looked for **' + tw.raw.join(', ') + '**' + (r ? ' (' + r.label + ')' : '') + '.' };
      }
      var lines = hits.map(function (x, k) {
        var m = x.m, bits = [], n = '[' + (k + 1) + ']';
        if (whereQ) { var wl = whereLine(m, card); if (wl) bits.push(wl); }
        if (whenQ || deadlineQ) bits = bits.concat(whenLines(m, card, now));
        if (!bits.length || (whereQ && !whereLine(m, card))) { var ex = excerpt(m, tw); bits.push(ex ? '"' + ex + '"' : 'open the email to read it'); }
        return '- **' + (m.subject || '(no subject)') + '** (' + fromLine(m) + ') ' + n + ': ' + bits.join('; ');
      });
      var lead = whereQ && !hits.some(function (x) { return whereLine(x.m, card); }) ? 'The email' + (hits.length > 1 ? 's don\'t' : ' doesn\'t') + ' say where exactly. Here\'s what ' + (hits.length > 1 ? 'they say' : 'it says') + ':' :
        /^\s*(did|has|have|is there|are there|any)\b/i.test(q) ? 'Yes, I found ' + (hits.length > 1 ? 'these:' : 'this:') : 'Here\'s what I found:';
      return { sources: hits.map(function (x) { return x.m.id; }), text: lead + '\n' + lines.join('\n') };
    }
    if (deadlineQ) {
      // A general question: every deadline or event date in the time asked about (or coming up). A date that a
      // newer email moved or cancelled is left out, as on Today.
      var items = [], gone = replacedIds(mails, opts);
      pool.forEach(function (m) {
        if (gone[m.id]) return;
        whenOf(m, card).forEach(function (t) {
          var inside = r && r.kind === 'happens' ? t >= r.from && t < r.to : t >= now;
          if (inside && !items.some(function (x) { return x.m === m; })) items.push({ m: m, t: t });
        });
      });
      if (kinds.length && !/\bdeadlines?\b/i.test(q)) {
        items = onlyKinds(items, q, kinds);
        if (!items.length) {
          var what = kinds.map(function (k) { return KIND_NAME[k]; }).join(' or '), when = r && r.kind === 'happens' ? ' for ' + r.label : '';
          // Mail about it from the last month that names no date: say so, instead of listing other things.
          var undated = pool.filter(function (m) { return !gone[m.id] && !whenOf(m, card).length && now - new Date(m.date).getTime() < 30 * DAY && !/\bresults?\b/i.test(m.subject || ''); })
            .map(function (m) { return { m: m }; });
          undated = onlyKinds(undated, q, kinds).sort(function (a, b) { return new Date(b.m.date) - new Date(a.m.date); }).slice(0, 3);
          return { sources: undated.map(function (x) { return x.m.id; }), text: 'I couldn\'t find any ' + (when ? '' : 'upcoming ') + what + when + ' in your mail.' +
            (undated.length ? ' These emails are about ' + what + ', but I found no date ahead in them:\n' + undated.map(function (x, k) { return '- **' + (x.m.subject || '(no subject)') + '** (' + fromLine(x.m) + ') [' + (k + 1) + ']'; }).join('\n') : '') };
        }
      }
      items.sort(function (a, b) { return a.t - b.t; });
      if (!items.length) return { sources: [], text: r && r.kind === 'happens' ? 'Nothing is due ' + r.label + ' in your mail.' : 'I couldn\'t find any upcoming deadlines in your mail.' };
      items = items.slice(0, 8);
      return { sources: items.map(function (x) { return x.m.id; }), text: (r && r.kind === 'happens' ? 'Here\'s what\'s on ' + r.label + ':' : 'Here\'s what\'s coming up:') + '\n' +
        items.map(function (x, k) { return '- **' + new Date(x.t).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + '**: ' + (x.m.subject || '') + ' (' + daysLeft(x.t, now) + ') [' + (k + 1) + ']'; }).join('\n') };
    }
    if (kinds.length) { // "what happened to quiz 2"
      var about = onlyKinds(pool.map(function (m) { return { m: m }; }), q, kinds).sort(function (a, b) { return new Date(b.m.date) - new Date(a.m.date); }).slice(0, 3);
      if (about.length) return { sources: about.map(function (x) { return x.m.id; }), text: 'Newest first:\n' + about.map(function (x, k) { return '- **' + (x.m.subject || '(no subject)') + '** (' + fromLine(x.m) + ') [' + (k + 1) + ']'; }).join('\n') };
    }
    return null; // not about a topic or deadlines: the caller lists what the search found
  }

  var API = { classify: classify, aboutMail: aboutMail, nameFromEmail: nameFromEmail, isSmallTalk: isSmallTalk, isFollowUp: isFollowUp, nameStatement: nameStatement, words: words, range: range, whenOf: whenOf,
    happensIn: happensIn, mailText: mailText, search: search, topicWords: topicWords, basicAnswer: basicAnswer, replacedIds: replacedIds };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMAssist = API;
})(this);
