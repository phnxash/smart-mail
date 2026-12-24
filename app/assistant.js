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
  var FORGET_ONLY = /^(?:(?:please|pls|can you|could you|kindly)\s+)?(?:forget (?:everything|all(?: of it| that)?|what i (?:said|told you)|my name|about me|me)|(?:clear|delete|reset|wipe|erase) (?:your |the |my )?memory)(?:\s+(?:please|now))?[\s!.?]*$/i;

  function clean(q) { return String(q == null ? '' : q).replace(/\s+/g, ' ').trim(); }

  // What kind of message is this? Returns { kind, text, greeted }.
  // kind: name ("call me Ravi"), forget ("forget everything"), greet, howru, thanks, fine, date, weather (small talk), app, or mail.
  // text: the message without a leading greeting (search with this).
  function classify(q) {
    var text = clean(q);
    if (!text) return { kind: 'mail', text: '', greeted: false };
    var name = nameStatement(text);
    if (name) return { kind: 'name', name: name, text: text, greeted: false };
    if (FORGET_ONLY.test(text)) return { kind: 'forget', text: text, greeted: false };
    if (GREET_ONLY.test(text)) return { kind: 'greet', text: text, greeted: true };
    var greeted = false;
    var lead = GREET_LEAD.exec(text);
    if (lead) { greeted = true; text = text.slice(lead[0].length).trim(); }
    if (!text) return { kind: 'greet', text: clean(q), greeted: true };
    var kind = HOWRU_ONLY.test(text) ? 'howru' : THANKS_ONLY.test(text) ? 'thanks' : FINE_ONLY.test(text) ? 'fine' :
      DATE_ONLY.test(text) ? 'date' : WEATHER_ONLY.test(text) ? 'weather' : '';
    if (kind) return { kind: kind, text: text, greeted: greeted };
    if (greeted && !SIGNAL.test(text) && text.split(' ').length <= 2) return { kind: 'greet', text: clean(q), greeted: true };
    if ((APP_TOPIC.test(text) && (APP_PHRASE.test(text) || APP_NAME.test(text))) || (APP_COST.test(text) && APP_NAME.test(text))) return { kind: 'app', text: text, greeted: greeted };
    return { kind: 'mail', text: text, greeted: greeted };
  }
  function isSmallTalk(kind) { return ['greet', 'howru', 'thanks', 'fine', 'date', 'weather'].indexOf(kind) !== -1; }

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
    [/\b(junk|spam|promotions?|ads?)\b/, 'junk']
  ];
  var MAILISH = /\b(mails?|emails?|inbox|messages?|sent|send|reply|replies|draft|wrote|write|from|unread|starred|pinned|deadlines?|exams?|summari[sz]e|notice|circular|otp|codes?)\b/;
  function words(q) {
    return String(q).toLowerCase().replace(/smart ?mail|mail assistant/g, ' ').replace(/[^a-z0-9@.\s-]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length > 2 && !STOP[w];
    }).map(function (w) { return w.length > 4 ? w.replace(/(ings?|es|s)$/, '') : w; });
  }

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
  // Returns { kind: 'received' | 'happens', from, to (ms, to is not included), label } or null.
  function range(question, now) {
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
    if (!p) return null;
    var happens = p.tense === 'future' || (HAPPEN.test(q) && !ARRIVED_VERB.test(q) && (p.tense === 'present' || !ARRIVED.test(q)));
    var kind = happens ? 'happens' : 'received';
    if (p.week) { p.from = kind === 'happens' ? t0 : w0; p.to = addDays(w0, 7); p.label = 'this week (' + (kind === 'happens' ? 'until ' + fmtDay(addDays(w0, 6)) : 'since ' + fmtDay(w0)) + ')'; }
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
  function wordRe(w) { return new RegExp('(?:^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); }

  // Finds the emails that answer a question. opts: { pinned: [emails to include first], card: fn(m), now: ms }.
  // Returns up to 12 emails, with .strong (a subject or sender word matched), .mailish and .range.
  function search(question, mails, opts) {
    opts = opts || {};
    var q = String(question || '').toLowerCase();
    var ws = words(q), r = range(q, opts.now), card = opts.card;
    var secs = SECTION_WORDS.filter(function (s) { return s[0].test(q); }).map(function (s) { return s[1]; });
    var wantJunk = secs.indexOf('junk') >= 0;
    var future = /\b(upcoming|coming|next|deadline|due|tomorrow|soon|when|schedule|plan)\b/.test(q);
    var now = opts.now == null ? Date.now() : +opts.now;
    var all = (mails || []).filter(function (m) { return m.section !== 'otp' && (wantJunk || m.section !== 'junk'); });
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
    if (anyHit) scored = scored.filter(function (x) { return x.hit > 0 || x.inWindow || secs.indexOf(x.m.section) >= 0; });
    else if (secs.length) scored = scored.filter(function (x) { return x.inWindow || secs.indexOf(x.m.section) >= 0; });
    scored.sort(function (a, b) { return b.s - a.s; });
    var picked = [];
    (opts.pinned || []).forEach(function (m) { if (m && m.section !== 'otp' && picked.indexOf(m) < 0) picked.push(m); });
    scored.forEach(function (x) { if (picked.length < 12 && picked.indexOf(x.m) < 0) picked.push(x.m); });
    picked.strong = scored.some(function (x) { return x.strong > 0; });
    picked.mailish = picked.strong || !!r || secs.length > 0 || future || MAILISH.test(q) || (opts.pinned || []).length > 0;
    picked.range = r;
    return picked;
  }

  var API = { classify: classify, isSmallTalk: isSmallTalk, nameStatement: nameStatement, words: words, range: range, whenOf: whenOf,
    happensIn: happensIn, mailText: mailText, search: search };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMAssist = API;
})(this);
