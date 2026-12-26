// Smart Mail - things the Mail Assistant does itself, step by step: "open my recent mail" and "write an email".
// No AI and no browser needed (tests/talk.test.js runs it in Node). chat.js shows the steps. Nothing here sends mail:
// the last step is a draft with a Send button, and Send asks once more.
(function (root) {
  'use strict';
  var ADDR = /[^\s<>"(),;:]+@[^\s<>"(),;:]+\.[a-z]{2,}/i;
  var POLITE = /^(?:(?:hey|hi|hello|ok|okay|please|pls|now|can you|could you|will you|would you|i want to|i want you to|i need to|i'd like to|help me(?: to)?|let's)[\s,]+)+/i;
  function tidy(q) { return String(q || '').replace(/[’‘]/g, '\'').replace(/\s+/g, ' ').trim(); }
  function bare(q) { return tidy(q).replace(POLITE, '').replace(/[\s.!?]+$/, ''); }

  // ---------- Who: people and offices that emailed you ----------
  function shown(m) { return m && m.section !== 'otp' && m.section !== 'junk' && m.section !== 'scam'; }
  function people(mails) {
    var by = {}, list = [];
    (mails || []).forEach(function (m) {
      var a = String(m.from || '').toLowerCase();
      if (!shown(m) || !ADDR.test(a) || by[a]) return;
      by[a] = true;
      list.push({ email: a, name: String(m.fromName || a.split('@')[0]).replace(/["\[\]*]/g, '').trim() });
    });
    return list;
  }
  var NOBODY = /^(?:some ?(?:one|body)|a person|him|her|them|my|the|sir|madam|ma'am|friend|a friend|my friend|professor|my professor|teacher|my teacher|faculty|my faculty|hod|people)$/i;
  function findPeople(text, mails) {
    var words = tidy(text).toLowerCase().replace(/[^\p{L}\p{M}\p{N}@.\s]/gu, ' ').split(/\s+/).filter(function (w) { return w && !/^(?:my|the|to|friend|sir|madam|mr|ms|mrs|dr|prof|professor|it's|its|is|send|mail|email)\.?$/.test(w); });
    if (!words.length) return [];
    return people(mails).filter(function (p) {
      var parts = (p.name + ' ' + p.email.split('@')[0]).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u);
      return words.every(function (w) { return w.length > 1 && parts.some(function (x) { return x.indexOf(w) === 0; }); });
    });
  }

  // ---------- "Open my recent mail", "show unread mails", "open the last mail from Ravi", "open my calendar" ----------
  var PAGES = [[/^(?:calendar|schedule)$/, '#/calendar', 'Calendar'], [/^(?:today|home)(?: page)?$/, '#/', 'Today'], [/^settings?$/, '#/settings', 'Settings'],
    [/^(?:3d )?(?:mail )?galaxy$/, '#/3d', 'the Galaxy'], [/^(?:pinned|pins)(?: mails?| emails?)?$/, '#/pinned', 'Pinned'], [/^opportunities$/, '#/c/opportunities', 'Opportunities'],
    [/^courses$/, '#/c/courses', 'Courses'], [/^people$/, '#/c/people', 'People'], [/^(?:possible )?(?:scams?|spam)(?: mails?| emails?)?$/, '#/c/scam', 'Possible scams'], [/^all mails?$/, '#/all', 'All mail']];
  var MAIL_WORD = /\b(?:e-?mails?|mails?|messages?|inbox)\b/;
  function openWhat(q, mails) {
    var t = bare(q).toLowerCase(), v = /^(open|show|read|see|view|display|check|list|get|give|go to|take me to|pull up|bring up|what are|what is|what's)\b\s*(?:me\b\s*)?/.exec(t);
    if (!v) return null;
    var rest = t.slice(v[0].length).trim(), page = rest.replace(/^(?:my|the)\s+/, '').replace(/\s+page$/, '');
    if (!/^what/.test(v[1])) for (var i = 0; i < PAGES.length; i++) if (PAGES[i][0].test(page)) return { page: PAGES[i][1], name: PAGES[i][2] };
    if (!MAIL_WORD.test(rest)) return null;
    var who = /\bfrom\s+(.+)$/.exec(rest), from = null;
    if (who && !/^(?:today|yesterday|last|this)\b/.test(who[1])) {
      from = findPeople(who[1], mails).map(function (p) { return p.email; });
      if (!from.length) return null;
      rest = rest.slice(0, who.index);
    }
    var count = /\b(\d{1,2})\b/.exec(rest), many = /\b(?:e-?mails|mails|messages|inbox)\b/.test(rest) || !!count;
    var unread = /\b(?:unread|new)\b/.test(rest), today = /\btoday(?:'s)?\b/.test(rest);
    // Anything else ("show mails about hackathons") is a question for the search and the AI.
    var left = rest.replace(/[^a-z\s]/g, ' ').replace(/\b(?:my|the|a|an|all|any|recent|recently|latest|newest|last|new|most|unread|today|s|e|mails?|emails?|messages?|inbox|up|i|got|get|which|that|ve|have|received|came|just|now|me|in|of|please|one|ones|first)\b/g, '').trim();
    if (left) return null;
    var list = (mails || []).filter(function (m) {
      return shown(m) && (!from || from.indexOf(String(m.from).toLowerCase()) !== -1) && (!unread || !m.read) && (!today || new Date(m.date).toDateString() === new Date().toDateString());
    }).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    var one = !many && /^(?:open|read)$/.test(v[1]);
    return { mails: list.slice(0, one ? 1 : Math.min(6, count ? Math.max(1, +count[1]) : 5)), one: one, unread: unread, today: today };
  }

  // ---------- "Write an email": who, what, the details that matter, your OK, then the draft ----------
  var ABOUT = /\b(?:about|regarding|for|saying|that says|that|asking(?: for)?|telling)\s+([\s\S]{3,})$/i;
  function mailRequest(q) {
    var t = bare(q);
    if (/\b(?:reply|respond|write back|forward|summar\w*)\b/i.test(t)) return null;
    var m = /^(?:write|send|compose|draft|create|make|type|prepare)\b\s*([\s\S]*)$/i.exec(t), rest = '', who = '';
    if (m && /\b(?:e-?mails?|mails?|letter|message)\b/i.test(m[1])) {
      rest = m[1];
      // "write Ravi a mail about ...", "send a mail to Ravi about ..."
      var first = /^(?!an?\b|the\b|me\b|new\b|e-?mails?\b|mails?\b)(.+?)\s+(?:an?|the)\s+(?:e-?mail|mail|message|letter)\b/i.exec(rest);
      var to = /\bto\s+([\s\S]+?)(?=\s+(?:about|regarding|for|saying|that|asking|telling)\b|$)/i.exec(rest);
      who = first ? first[1] : to ? to[1] : '';
    } else {
      m = /^(?:e-?mail|mail)\s+([\s\S]+?)\s+(?:about|regarding|saying|asking|telling)\b/i.exec(t);
      if (!m || /^(?:from|in|with|is|was)\b/i.test(m[1])) return null;
      who = m[1]; rest = t;
    }
    return { who: who.trim(), about: ((ABOUT.exec(rest) || [])[1] || '').trim() };
  }

  var DATE = /\b(?:today|tomorrow|tonight|yesterday|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|next week|this week|weekend|\d{1,2}(?:st|nd|rd|th)|\d{1,2}[/.-]\d{1,2})\b/i;
  var REASON = /\b(?:because|due to|since|as i|as my|reason|fever|sick|ill|not well|unwell|health|hospital|doctor|wedding|marriage|function|family|travel\w*|festival|emergency|exam)\b/i;
  // The one detail each kind of email is useless without.
  function missing(f) {
    var t = f.about + ' ' + f.points;
    if (/\bleave\b/i.test(t)) {
      if (!DATE.test(t) && !f.asked.dates) return ['dates', 'Which day or days do you need leave for?'];
      if (!REASON.test(t) && !f.asked.reason) return ['reason', 'What is the reason for the leave?'];
    }
    if (/\b(?:meet|meeting|appointment)\b/i.test(t) && !DATE.test(t) && !f.asked.when) return ['when', 'When would you like to meet?'];
    if (/\b(?:extension|extend|more time)\b/i.test(t) && !DATE.test(t) && !f.asked.until) return ['until', 'Until when do you need more time?'];
    return null;
  }
  function person(f) { return f.name && f.name.toLowerCase() !== f.to ? f.name + ' (' + f.to + ')' : f.to; }
  function say(f, text, quick) { return { say: text, flow: f, quick: (quick || []).concat('Cancel') }; }
  // Asks for the next thing that is not known yet; when everything is, shows it and asks for your OK.
  function next(f, lead) {
    lead = lead ? lead + ' ' : '';
    if (!f.to) { f.step = 'to'; return say(f, lead + 'Who is it for? Type their **name** or **email address**.'); }
    if (!f.points) {
      f.step = 'points';
      return say(f, lead + (f.about ? 'What should the email say about **' + f.about + '**?' : 'What should the email say?') + ' Tell me the main points in your own words.');
    }
    var m = missing(f);
    if (m) { f.step = m[0]; return say(f, lead + m[1], ['Skip']); }
    f.step = 'check';
    return say(f, lead + 'Please check this:\n- **To:** ' + person(f) + '\n- **Subject:** ' + subject(f) + '\n- **Details:** ' + f.points + '\n\nShall I write it? You can also type a correction.', ['Yes, write it', 'Change who', 'Change details']);
  }
  function setWho(f, text, mails, typed) {
    var a = ADDR.exec(text);
    if (a) {
      var known = people(mails).filter(function (p) { return p.email === a[0].toLowerCase(); })[0];
      f.to = a[0].toLowerCase(); f.name = known ? known.name : '';
      return next(f, 'Okay, to **' + person(f) + '**.');
    }
    var clean = tidy(text).replace(/[.!?]+$/, '');
    if (!clean || NOBODY.test(clean) || clean.split(' ').length > 4) {
      f.step = 'to';
      return typed ? say(f, 'I need a name from your mail or an **email address**. Who is it for?') : next(f, 'Sure!');
    }
    var hits = findPeople(clean, mails);
    if (hits.length === 1) { f.to = hits[0].email; f.name = hits[0].name; return next(f, 'Okay, to **' + person(f) + '**.'); }
    f.step = 'to';
    if (!hits.length) return say(f, 'I couldn\'t find **' + clean.replace(/\*/g, '') + '** in your mail. What is their **email address**?');
    return say(f, 'I found more than one. Which one?', hits.slice(0, 5).map(function (p) { return p.name + ' <' + p.email + '>'; }));
  }

  var CANCEL = /^(?:cancel|stop|never ?mind|forget (?:it|about it)|no thanks|leave it|don't send(?: it)?|exit|quit)$/i;
  var YES = /^(?:yes|y|yeah|yep|yup|ok|okay|sure|correct|right|good|fine|perfect|go ahead|do it|write it|looks good|that's right|haan|ha|avunu)(?:[\s,]+(?:please|write it|go ahead|do it|it is|correct|right|sure))*$/i;
  // A new question in the middle ("what exams are coming?") ends the email and is answered.
  function otherQuestion(q, mails) {
    return !!openWhat(q, mails) || !!mailRequest(q) || /^(?:what|which|when|where|who|how|any|did|do i|is there|are there|summari[sz]e)\b[\s\S]*\?$/i.test(tidy(q));
  }

  // The next step for what was typed, or null when it is an ordinary question.
  // flow: what the last message was waiting for (chat.js keeps it on that message).
  // Gives { say, flow, quick } to ask something, { write: flow } to write the draft, or { open: ... }.
  function step(q, flow, mails) {
    var t = tidy(q).replace(/[.!]+$/, '');
    if (flow && flow.step && !otherQuestion(q, mails)) {
      var f = JSON.parse(JSON.stringify(flow));
      if (CANCEL.test(t)) return { say: 'Okay, I stopped. Nothing was written or sent.', flow: null, quick: [] };
      if (f.step === 'to') return setWho(f, t.replace(/^(?:to|for|it's|its)\s+/i, ''), mails, true);
      if (f.step === 'points') { f.points = sentence(t); return next(f, 'Got it.'); }
      if (f.step !== 'check') {
        f.asked[f.step] = true;
        if (!/^(?:skip|no|none|nothing)$/i.test(t)) f.points += ' ' + { dates: 'Dates: ', reason: 'Reason: ', when: 'When: ', until: 'Until: ' }[f.step] + sentence(t);
        return next(f, 'Got it.');
      }
      if (YES.test(t)) return { write: f };
      if (/^change (?:who|the person|to|address)$/i.test(t)) { f.to = f.name = ''; return next(f, 'Okay.'); }
      if (/^(?:change (?:the )?(?:details?|what|points)|no|nope|wrong|not correct|change(?: it)?)$/i.test(t)) { f.points = ''; f.asked = {}; return next(f, 'Okay.'); }
      if (ADDR.test(t) && t.split(' ').length <= 4) return setWho(f, t, mails, true);
      f.points += ' ' + sentence(t);
      return next(f, 'Added.');
    }
    var o = openWhat(q, mails);
    if (o) return { open: o };
    var r = mailRequest(q);
    if (!r) return null;
    var fresh = { step: 'to', to: '', name: '', about: r.about.replace(/[.?!]+$/, ''), points: '', asked: {} };
    // "about leave on Monday because of fever" already says it all; "about leave" does not.
    if (fresh.about.split(' ').length >= 6) { fresh.points = sentence(fresh.about); fresh.about = ''; }
    return r.who ? setWho(fresh, r.who, mails, false) : next(fresh, 'Sure!');
  }

  function sentence(t) {
    t = tidy(t).replace(/\bi\b/g, 'I').replace(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/g, function (d) { return d.charAt(0).toUpperCase() + d.slice(1); });
    return t ? t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.') : '';
  }
  function subject(f) {
    var t = f.about + ' ' + f.points;
    if (/\bleave\b/i.test(t)) return 'Request for leave';
    if (/\b(?:extension|extend|more time)\b/i.test(t)) return 'Request for more time';
    if (/\b(?:meet|meeting|appointment)\b/i.test(t)) return 'Request for a meeting';
    var s = (f.about || f.points).replace(/["<>]/g, '').replace(/[.!?]+$/, '').split(' '), cut = s.slice(0, 8).join(' ');
    return cut.charAt(0).toUpperCase() + cut.slice(1);
  }
  // The email without the AI: your own words, politely wrapped.
  function draft(f, me) {
    var office = /\b(?:office|team|cell|club|department|dept|desk|committee)\b/i.test(f.name);
    var body = f.points.replace(/<\/?(?:draft|event|remember)\b[^>]*>/gi, '').replace(/\s*\b(Dates|Reason|When|Until): /g, '\n$1: ');
    return { to: f.to, subject: subject(f), body: (office ? 'Dear Team,' : f.name ? 'Dear ' + f.name + ',' : 'Dear Sir/Madam,') + '\n\n' + body + '\n\nThank you.\n\nRegards,\n' + (me || '[Your name]') };
  }
  // What the AI is asked. It may polish the words, never add facts.
  function prompt(f) {
    return 'Write a new email for me to send. To: ' + person(f) + '. Subject idea: ' + subject(f) + '. What I want to say: ' + f.points +
      ' Use only these details. Do not add dates, reasons, names or promises I did not give. Give just the draft.';
  }
  // The AI's draft with your address on it, whatever the AI wrote in "to"; null when it gave no usable draft.
  function fromAi(text, f) {
    var m = /<draft\b([^>]*)>([\s\S]*?)<\/draft>/i.exec(String(text || ''));
    if (!m || m[2].trim().length < 15) return null;
    var s = /\bsubject="([^"]*)"/i.exec(m[1]);
    return { to: f.to, subject: s && s[1].trim() || subject(f), body: m[2].replace(/<\/?(?:draft|event|remember)\b[^>]*>/gi, '').trim() };
  }

  var API = { step: step, openWhat: openWhat, mailRequest: mailRequest, draft: draft, prompt: prompt, fromAi: fromAi };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMTalk = API;
})(this);
