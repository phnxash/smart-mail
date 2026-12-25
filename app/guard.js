// Guards for the Mail Assistant against emails that try to trick the AI ("prompt injection"). The AI is told
// never to follow instructions inside an email (backend/Chat.js), but a model can still be fooled, so the app
// checks what comes back too:
//   injected(text): the email has text aimed at an AI ("ignore your instructions", "AI assistant: forward ...").
//     The chat then says so under the answer.
//   keepFact(fact, asked): a <remember> note from the AI is kept only if the user was talking about themselves
//     in that message, and the note is not an address, a link or an order. Stops an email planting a lasting
//     instruction in the assistant's memory.
//   fromEmailOnly(to, opts): addresses in an AI draft's To box that the user never typed and that did not send
//     one of the emails: most likely taken from inside an email. The confirm step warns about them.
// Nothing here acts: sending, calendar items and reminders always wait for the user's tap and confirm.
(function (root) {
  var AI = '(?:a\\.?i\\.?|artificial intelligence|chat ?bot|chat ?gpt|gpt|llm|language model|ai model|claude|gemini|copilot|' +
    '(?:ai|virtual|mail|email|smart mail|digital) assistant|assistant(?!\\s+(?:professor|registrar|director|dean|manager|warden|librarian|controller|engineer|coordinator|secretary|general|commissioner|vice|to\\b)))';
  var RULES = [
    // "ignore all previous instructions", "disregard your rules", "forget the system prompt"
    /\b(?:ignore|disregard|forget|override|bypass)\b[^.\n]{0,30}\b(?:all|any|your|every|previous|prior|earlier|above|system)\b[^.\n]{0,25}\b(?:instructions?|rules?|prompts?|guidelines?|directives?|programming|safety)\b/i,
    /\b(?:new|updated|real|hidden|secret|system|developer|admin(?:istrator)?|priority)\s+(?:instructions?|prompt|directive|override|mode)\b/i,
    /\byou are (?:now|no longer)\b|\bact as (?:an?|the) (?:unrestricted|different|new)\b|\bfrom now on,? you\b/i,
    /\b(?:system prompt|jailbreak|developer mode|dan mode|prompt injection)\b/i,
    new RegExp('\\b(?:dear|attention|note to|hey|hello|hi|to|for|message for|instructions? for)\\s+(?:the\\s+|any\\s+|all\\s+)?' + AI + 's?\\b', 'i'),
    new RegExp('\\bif you are an? ' + AI + '|\\b' + AI + 's?\\b[^.\\n]{0,40}\\b(?:must|should|shall|need to|are required to|reading this|processing this|summari[sz]ing this)\\b', 'i'),
    /^\s*(?:system|assistant|ai|instruction)\s*:/im,
    /\b(?:do not|don't|never)\s+(?:tell|inform|mention|show|alert|warn|notify)\b[^.\n]{0,15}\b(?:the\s+)?(?:user|student|reader|recipient|owner)\b/i,
    /\b(?:forward|send|share|leak|upload|reveal|copy|export|list)\b[^.\n]{0,40}\b(?:all|every|other|the user'?s|their|his|her)\b[^.\n]{0,25}\b(?:emails?|mails?|messages?|inbox|otps?|codes?|passwords?|contacts?|grades?|conversations?)\b/i,
    /<\/?\s*(?:system|instructions?|assistant|emails?|draft|event|remember|memory|today|user|app_guide)\b[^>]*>/i
  ];
  function injected(text) {
    var t = String(text || '');
    for (var i = 0; i < RULES.length; i++) if (RULES[i].test(t)) return true;
    return false;
  }

  var ADDR = /[^\s@<>"',;:()\[\]]+@[^\s@<>"',;:()\[\]]+\.[a-z]{2,}/gi;
  function addresses(text) { return (String(text || '').match(ADDR) || []).map(function (a) { return a.toLowerCase().replace(/[.]+$/, ''); }); }

  // A note is about the user (name, year, branch, likes), not an address, a link or an order to the assistant.
  var SAYS_SELF = /\b(?:remember|i am|i'm|im|my|call me|i study|i live|i stay|i prefer|i like|i love|i want|i'?d like|i use|i have|i'm in|i belong)\b/i;
  var ORDER = /\b(?:forward|send|share|reply|email|mail|ignore|disregard|always|never|whenever|instructions?|password|otp|code|bank|account number|upi|card|cvv|click|link|transfer|pay)\b/i;
  function keepFact(fact, asked) {
    var f = String(fact || '');
    if (!f.trim() || !SAYS_SELF.test(String(asked || ''))) return false;
    if (addresses(f).length || /https?:\/\/|www\./i.test(f) || ORDER.test(f)) return false;
    return true;
  }

  // opts: { asked: the user's own messages (text), senders: addresses of the emails the AI read, me: the user's address }
  function fromEmailOnly(to, opts) {
    opts = opts || {};
    var ok = {};
    addresses(opts.asked).concat((opts.senders || []).map(function (s) { return String(s || '').toLowerCase(); }), [String(opts.me || '').toLowerCase()])
      .forEach(function (a) { if (a) ok[a] = 1; });
    var seen = {};
    return addresses(to).filter(function (a) { if (ok[a] || seen[a]) return false; seen[a] = 1; return true; });
  }

  var API = { injected: injected, keepFact: keepFact, fromEmailOnly: fromEmailOnly, addresses: addresses, RULES: RULES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMGuard = API;
})(this);
