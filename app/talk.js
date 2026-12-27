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
      return typed ? say(f, 'I need a name from your mail or an **email address**. Who is it for?') : next(f, '');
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

  // ---------- Questions the app can answer exactly by itself: counts, "what is important today", your teachers' mail ----------
  // The AI reads only the few emails that match, so it cannot count or see everything at once. now and gone (emails a
  // newer one replaced) are given by the caller.
  var PLACES = [[/\b(?:courses?|academics?|class(?:es)?)\b/, 'academics', 'Courses'], [/\bopportunit(?:y|ies)\b/, 'opportunities', 'Opportunities'], [/\b(?:people|personal)\b/, 'personal', 'People'],
    [/\bjunk\b/, 'junk', 'Junk'], [/\bscams?\b/, 'scam', 'Possible scams']];
  var SMALL = 'a|an|the|my|me|i|is|are|am|there|any|all|show|list|which|what|what\'s|do|did|does|have|has|had|get|got|receive|received|with|in|on|of|to|for|from|by|this|that|these|week|today|now|new|e?mails?|messages?|inbox';
  var IMPORTANT = { academics: 1, opportunities: 1, personal: 1 };
  function name(m) { return String(m.fromName || m.from || 'someone').replace(/[*`<>[\]\n]/g, ' ').trim(); }
  function title(m) { return String(m.subject || '(no subject)').replace(/[*`<>[\]\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90); }
  function newest(a, b) { return new Date(b.date) - new Date(a.date); }
  function sameDay(a, b) { return new Date(a).toDateString() === new Date(b).toDateString(); }
  function facts(q, mails, now, gone) {
    var t = bare(q).toLowerCase().replace(/[^\p{L}\p{M}\p{N}'\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    now = now || Date.now(); gone = gone || {}; mails = mails || [];
    if (/^(?:delete|remove|clear|empty|clean)\b.*\b(?:e?mails?|messages?|junk|spam|inbox)$/.test(t)) {
      return { text: 'I never delete mail. Junk is already kept out of your inbox, and you can archive any email with the box button at the top of it. To delete something for good, use Gmail.', sources: [] };
    }
    // "How many unread mails do I have?", "how many emails came today?"
    if (/^(?:how many|count|number of)\b/.test(t) && MAIL_WORD.test(t)) {
      var place = PLACES.filter(function (p) { return p[0].test(t); })[0], unread = /\b(?:unread|new)\b/.test(t), today = /\btoday\b/.test(t);
      var left = t.replace(place ? place[0] : /$^/, ' ').replace(/\b(?:how many|count|number of|unread|new|today|e?mails?|messages?|inbox|do|did|i|have|got|get|are|there|in|my|the|of|from|me|came|come|received|total|all|which|section|category|not|read|yet|is|possible)\b/g, '').replace(/\s+/g, '');
      if (!left) {
        var not = /\bnot read\b/.test(t), set = mails.filter(function (m) { return (place ? m.section === place[1] : m.section !== 'junk' && m.section !== 'scam') && (!(unread || not) || !m.read) && (!today || sameDay(m.date, now)); });
        var by = place ? [] : [['academics', 'Courses'], ['opportunities', 'Opportunities'], ['personal', 'People'], ['otp', 'OTPs & passwords'], ['other', 'Everything else']]
          .map(function (s) { return [s[1], set.filter(function (m) { return m.section === s[0]; }).length]; }).filter(function (s) { return s[1]; });
        return { text: 'You have **' + set.length + (unread || not ? ' unread' : '') + ' email' + (set.length === 1 ? '' : 's') + '**' + (today ? ' from today' : '') + (place ? ' in ' + place[2] : '') + ' in Smart Mail.' +
          (by.length > 1 ? '\n' + by.map(function (s) { return '- ' + s[0] + ': ' + s[1]; }).join('\n') : ''), sources: [] };
      }
    }
    if (/^(?:who|what) are you$|^what (?:all )?can you do(?: for me)?$|^what do you do$/.test(t)) {
      return { sources: [], text: 'I answer questions from the mail in this app. I can:\n- find dates, places and what an email says\n- list what is due, unread or waiting for your reply\n- open an email, or draft a new one or a reply\n\nI never send, delete or change anything without you.' };
    }
    if (/^[\d\s.()]+(?:[-+*\/x×÷^][\d\s.()]+)+=?\??$/.test(tidy(q)) && !/^\d{1,2}[-\/.]\d{1,2}([-\/.]\d{2,4})?$/.test(tidy(q))) return { sources: [], text: 'I only help with your mail and this app, so I can\'t do sums.' };
    // left(words): is anything else named in the question, besides these words and the usual small ones?
    function others(words) { return t.replace(new RegExp('\\b(?:' + words + '|' + SMALL + ')\\b', 'g'), '').replace(/[\s']/g, ''); }
    function rows(list) { return '\n' + list.map(function (m, i) { return '- **' + name(m) + '**: ' + title(m) + ' [' + (i + 1) + ']'; }).join('\n'); }
    function list(lead, set) { set = set.sort(newest).slice(0, 5); return { sources: set.map(function (m) { return m.id; }), text: lead + rows(set) }; }
    // "Did I get any attachment?"
    if (/\b(?:attachments?|attached|files?|pdfs?)\b/.test(t) && !others('attachments?|attached|files?|pdfs?|documents?')) {
      var clips = mails.filter(function (m) { return shown(m) && (m.hasAttachment || (m.attachments || []).length); });
      return clips.length ? list(clips.length > 5 ? 'The newest 5 of ' + clips.length + ' emails with attachments:' : 'Emails with attachments:', clips) : { sources: [], text: 'None of the mail here has an attachment.' };
    }
    // "Which mails need a reply?"
    if (/\b(?:reply|replies|respond|response|answer)\b/.test(t) && /\b(?:need|needs|needed|waiting|wait|pending|should|have to|must|who|anyone|any)\b/.test(t) && !others('reply|replies|respond|response|answer|need|needs|needed|waiting|wait|pending|should|must|who|whom|anyone|anybody|someone|wants?|expecting')) {
      var asks = mails.filter(function (m) { return m.section === 'personal' && !gone[m.id] && !m.replied && now - new Date(m.date) < 14 * 864e5 && /\?|\b(?:let me know|please (?:send|share|confirm|reply|tell)|reply|confirm|waiting for you)\b/i.test((m.subject || '') + ' ' + (m.body || m.snippet || '')); });
      return asks.length ? list('These people asked you something in the last 14 days. I can\'t see replies you sent from Gmail.', asks) : { sources: [], text: 'I found no one asking you for a reply in the last 14 days.' };
    }
    // "Any classes cancelled?"
    if (/\b(?:cancell?ed|postponed|rescheduled|called off)\b/.test(t) && !others('cancell?ed|postponed|rescheduled|called|off|class(?:es)?|lectures?|labs?|exams?|quiz(?:zes)?|events?|was|were|been|or|got|tomorrow|anything|something')) {
      var word = /\b(?:cancell?ed|called off)\b/.test(t) ? (/postponed|rescheduled/.test(t) ? /\b(?:cancell?ed|called off|postponed|rescheduled)\b/i : /\b(?:cancell?ed|called off)\b/i) : /\b(?:postponed|rescheduled)\b/i;
      var kind = /\b(?:class|lecture|lab)/.test(t) ? /\b(?:class|lecture|lab)/i : /\bquiz/.test(t) ? /\bquiz/i : /\bexam/.test(t) ? /\bexam/i : /\bevents?\b/.test(t) ? /\b(?:event|fest|workshop|seminar|webinar)/i : /(?:)/;
      var off = mails.filter(function (m) { var s = (m.subject || '') + ' ' + (m.body || m.snippet || ''); return shown(m) && now - new Date(m.date) < 14 * 864e5 && word.test(s) && kind.test(s); });
      return off.length ? list('Mail from the last 14 days that says so:', off) : { sources: [], text: 'No mail from the last 14 days says that. A change told only in class or on WhatsApp would not be here.' };
    }
    // "Is the fee mail real or fake?" Says who sent it and what the app noticed; never promises that it is safe.
    if (/^(?:is|are|was)\b/.test(t) && /\b(?:real|fake|scams?|genuine|legit|legitimate|safe|phishing|fraud|trusted)\b/.test(t)) {
      var about = t.replace(new RegExp('\\b(?:real|fake|scams?|genuine|legit|legitimate|safe|phishing|fraud|trusted|or|not|it|' + SMALL + ')\\b', 'g'), ' ').split(/\s+/).filter(function (w) { return w.length > 1; });
      var hit = about.length && mails.filter(function (m) { var s = ((m.subject || '') + ' ' + (m.fromName || '')).toLowerCase(); return m.section !== 'otp' && about.every(function (w) { return s.indexOf(w) >= 0; }); }).sort(newest)[0];
      if (hit) {
        return { sources: [hit.id], text: (hit.section === 'scam' ? '**Treat it as fake.** The app put it in Possible scams. Don\'t pay, reply or share any code.' :
          hit.section === 'junk' ? 'The app put it in Junk, so be careful with it.' :
            /[@.]srmap\.edu\.in$/i.test(hit.from || '') ? 'It says it is from the college address **' + hit.from + '**, and the app saw no scam signs.' : 'It is from **' + hit.from + '**, which is not a college address. The app saw no scam signs, but it can miss some.') +
          (hit.section === 'scam' ? '' : ' Before you pay anything, open the official site yourself instead of using a link in the email.') + rows([hit]) };
      }
    }
    // "What is important today?", "what do I have to do today?", "anything urgent?"
    var recap = /^(?:what (?:did|have|all did) i miss(?:ed)?(?: today| this week)?|catch me up|what's new|what is new|anything new|summari[sz]e (?:my |all )?(?:my )?(?:unread|new) (?:e?mails?|messages?)|what (?:should|do) i (?:do|read|start with) first)$/.test(t);
    if (recap || /^(?:what(?:'s| is| are)?|anything|any|is there|tell me|show|summary|give)\b/.test(t) && (/\b(?:important|urgent|pending)\b/.test(t) || /\bwhat (?:do|should) i (?:have to |need to )?do\b/.test(t)) &&
      !t.replace(/\b(?:what|what's|is|are|anything|any|there|tell|me|show|give|summary|important|urgent|pending|do|should|i|have|need|to|today|now|right|my|the|e?mails?|messages?|things?|tasks?|work|for|this|week|in|of)\b/g, '').replace(/[\s']/g, '')) {
      var days = /\bweek\b/.test(t) ? 7 : 3, end = now + days * 864e5;
      var due = mails.filter(function (m) { var d = new Date(m.deadline || NaN).getTime(); return shown(m) && !gone[m.id] && d >= now && d <= end; }).sort(function (a, b) { return new Date(a.deadline) - new Date(b.deadline); }).slice(0, 5);
      var fresh = mails.filter(function (m) { return IMPORTANT[m.section] && !m.read && !gone[m.id] && due.indexOf(m) < 0 && now - new Date(m.date) < 3 * 864e5; }).sort(newest).slice(0, 5);
      if (!due.length && !fresh.length) return { text: 'Nothing urgent. I found no deadlines in the next ' + days + ' days and no important unread mail from the last 3 days.', sources: [] };
      var all = due.concat(fresh), at = function (m) { return ' [' + (all.indexOf(m) + 1) + ']'; };
      return { sources: all.map(function (m) { return m.id; }), text:
        (due.length ? '**Due in the next ' + days + ' days**\n' + due.map(function (m) { return '- **' + new Date(m.deadline).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + '**: ' + title(m) + at(m); }).join('\n') : 'Nothing is due in the next ' + days + ' days.') +
        (fresh.length ? '\n**Important mail you haven\'t read**\n' + fresh.map(function (m) { return '- ' + name(m) + ': ' + title(m) + at(m); }).join('\n') : '') };
    }
    // "Any mail from my professor?": people with Dr. or Prof. in their name.
    if (/\b(?:from|did|has|have)\b/.test(t) && /\b(?:professors?|profs?|teachers?|faculty|lecturers?|sir|madam|ma'am)\b/.test(t) &&
      !t.replace(/\b(?:any|e?mails?|messages?|from|my|the|a|professors?|profs?|teachers?|faculty|lecturers?|sir|madam|ma'am|did|has|have|is|are|there|show|me|i|get|got|sent|send|anything|new|recent|latest|today|mailed|emailed|messaged|or|do|what|which|one|of)\b/g, '').trim()) {
      var staff = mails.filter(function (m) { return shown(m) && /\b(?:dr|prof|professor)\b\.?/i.test(m.fromName || '') && (!/\btoday\b/.test(t) || sameDay(m.date, now)); }).sort(newest);
      var current = staff.filter(function (m) { return !gone[m.id]; });
      staff = (current.length ? current : staff).slice(0, 5); // an email a newer one replaced would show an old date
      if (staff.length) return { sources: staff.map(function (m) { return m.id; }), text: 'Yes, from people with Dr. or Prof. in their name:\n' + staff.map(function (m, i) { return '- **' + name(m) + '**: ' + title(m) + ' [' + (i + 1) + ']'; }).join('\n') };
      return { sources: [], text: 'I found no mail from anyone with Dr. or Prof. in their name' + (/\btoday\b/.test(t) ? ' today' : '') + '. Tell me the teacher\'s name and I\'ll look for it.' };
    }
    // "Latest from the exam office", "any mail from Coding Club"
    var by2 = /^(?:(?:show|tell|give|me|what's|what|is|are|there|any|anything|the|latest|newest|last|recent|new|my|did|i|get|e?mails?|messages?)\s+)+from\s+(.+)$/.exec(t);
    if (by2) {
      var who = findPeople(by2[1], mails).map(function (p) { return p.email; });
      var theirs = mails.filter(function (m) { return shown(m) && who.indexOf(String(m.from || '').toLowerCase()) >= 0; });
      if (theirs.length) return list(theirs.length > 5 ? 'The newest 5 of ' + theirs.length + ':' : theirs.length === 1 ? 'One email:' : theirs.length + ' emails, newest first:', theirs);
    }
    return null;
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
    return r.who ? setWho(fresh, r.who, mails, false) : next(fresh, '');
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

  var API = { step: step, facts: facts, openWhat: openWhat, mailRequest: mailRequest, draft: draft, prompt: prompt, fromAi: fromAi };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMTalk = API;
})(this);
