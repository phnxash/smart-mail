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

  var API = { classify: classify, isSmallTalk: isSmallTalk, nameStatement: nameStatement };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMAssist = API;
})(this);
