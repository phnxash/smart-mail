// Smart Mail - Ask search. What you type in the Ask box and the filter chips become ONE search with one set of
// rules, so "deadlines this week" and the chips Has deadline + This week always find the same mail.
// It runs on the mail kept on this device (the newest 400 emails). OTP mail is never searched; Junk only when asked.
// With Smart search on (Settings), the AI reads only the words you typed and says what they mean (see fromAi,
// which checks its answer). Your emails, the results and attachments are never sent. Without the AI, or when it
// is slow or unsure, parse() reads the same words here. Dates ("this week", "next Friday") are always worked
// out here, from this device's date and time zone.
// Plain JavaScript; tests/search.test.js loads it in Node.
(function (root) {
  'use strict';

  function assist() { return root.SMAssist || (typeof require === 'function' ? require('./assistant.js') : null); }
  function set(words) { var o = {}; words.split(' ').forEach(function (w) { o[w] = 1; }); return o; }

  // ---------- Words ----------
  function norm(text) { return String(text || '').toLowerCase().replace(/[‘’`]/g, '\'').replace(/\s+/g, ' ').trim(); }
  function tokens(text) {
    return norm(text).replace(/[^\p{L}\p{M}\p{N}@.'\s-]/gu, ' ').split(/\s+/).map(function (w) {
      return w.replace(/^[.'\-]+|[.'\-]+$/g, '').replace(/'s$/, '');
    }).filter(Boolean);
  }
  // Words that only hold a question together. They are never searched for.
  var SKIP = set('a an the and or of to in on at for with by from as is are was were be been am do does did done i me my mine we us our ' +
    'you your it its this that these those there here what which who whom whose when where why how any all every some anything something ' +
    'everything show find list give tell get got see check look search searching please pls kindly want wants need about regarding related ' +
    'info information details detail update updates mail mails email emails message messages inbox thing things stuff can could would ' +
    'should will shall may might must have has had just only also still yet already ever even really new latest recent last next coming ' +
    'this past today tonight tomorrow yesterday week weeks weekend month months year years day days within until till before after soon ' +
    'ago time date dates hi hey hello ok okay pm am ' +
    'january february march april june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec ' +
    'monday tuesday wednesday thursday friday saturday sunday');
  var DAY_CUE = /\b(?:next|this|coming|last|on|by|before|until|till)\s+(?:mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)\b/g;
  // "Has a date still ahead": deadlines, due and closing dates, and when something happens, starts or ends.
  var DEADLINE_W = set('deadline deadlines due dues close closes closing closed end ends ending expire expires expiring expiry upcoming start starts starting begin begins beginning');
  var DEADLINE_RE = /\b(?:deadlines?|due|dues|clos(?:e|es|ing|ed)|ends?|ending|expir(?:e|es|ing|y)|upcoming|coming up|last (?:date|day)|starts?|starting|begins?|beginning)\b|\bwhen\b(?!\s+(?:did|was|were|had)\b)/;
  // Needs reply: said in so many words. "Volunteers needed" is a topic, not this.
  var REPLY_RE = /\b(?:needs? (?:a |my |an )?(?:repl(?:y|ies)|respon(?:se|ses|d))|(?:need|have|has|got) to (?:reply|respond|answer)|(?:awaiting|waiting for|pending) (?:a |my )?(?:repl(?:y|ies)|respon(?:se|d))|(?:not|haven'?t|didn'?t|never) (?:yet )?(?:replied|responded|answered)|unanswered|unreplied|to reply(?: to)?|reply to|respond to)\b/;
  var REPLY_W = set('need needs reply replies replied respond response responses answer answered unanswered unreplied awaiting waiting pending haven havent didn didnt never not yet');
  var FACULTY_W = set('faculty faculties professor professors prof profs teacher teachers lecturer lecturers instructor instructors hod hods');
  var JUNK_W = set('junk spam scam scams promotion promotions');

  // A typed word without its ending, so "registration" also finds "register" and "workshops" finds "Workshop".
  function stemWord(w) {
    w = String(w || '').toLowerCase();
    if (w === 'quizzes') return 'quiz';
    var m;
    if (w.length >= 7 && (m = /^(.{4,}?)ations?$/.exec(w))) return m[1].replace(/tr$/, 't'); // registration → regist (register)
    if (w.length >= 7 && (m = /^(.{4,}?)ings?$/.exec(w))) return m[1];
    if (/(?:ss|x|z|ch|sh)es$/.test(w) && w.length > 4) return w.slice(0, -2);
    if (w.length >= 4 && /[^s]s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  // A word counts only from the start of a word ("turn" is not in "return"). Short words must be the whole word
  // with a normal ending ("fee" is not "feedback", "lab" is not "label", but "exam" finds "examination").
  function wordRe(w) {
    var e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), L = '\\p{L}\\p{M}\\p{N}';
    return new RegExp('(?:^|[^' + L + '])' + e + (w.length >= 5 ? '' : '(?:s|es|e|ed|d|ing|ings|ination|inations|er|ers|zes)?(?![' + L + '])'), 'u');
  }

  // A course code: "cse 101", "CSE-101" and "cse101" are the same thing, however the email writes it. Years are not
  // codes ("fest 2027").
  var CODE = /^([a-z]{2,4})-?(\d{3,4})([a-z]?)$/;
  function isCode(w) { var m = CODE.exec(w); return m && !/^(?:19|20)\d\d$/.test(m[2]) ? m : null; }
  function joinCodes(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var two = list[i + 1] && /^[a-z]{2,4}$/.test(list[i]) && !SKIP[list[i]] && /^\d/.test(list[i + 1]) ? isCode(list[i] + list[i + 1]) : null, one = isCode(list[i]);
      if (two) { out.push(two[1] + two[2] + two[3]); i++; } else out.push(one ? one[1] + one[2] + one[3] : list[i]);
    }
    return out;
  }
  function topicRe(w) {
    var m = isCode(w);
    return m ? new RegExp('(?:^|[^\\p{L}\\p{N}])' + m[1] + '[\\s-]?' + m[2] + (m[3] || '[a-z]?') + '(?![\\p{L}\\p{N}])', 'u') : wordRe(stemWord(w));
  }

  // ---------- Plans ----------
  // { words: [topic words, all must match], from: 'sender words', faculty, deadline (a date still ahead),
  //   reply (needs reply), junk (Junk too), when: [{ text: words with a time in them, kind: 'happens' | 'received' | '' }] }
  function empty() { return { words: [], from: '', faculty: false, deadline: false, reply: false, junk: false, when: [] }; }
  function usable(p) { return !!p && (p.words.length > 0 || !!p.from || p.faculty || p.deadline || p.reply || p.junk || p.when.length > 0); }

  // Reads the typed words here, without the AI.
  function parse(text) {
    var p = empty(), q = norm(text);
    if (!q) return p;
    var A = assist();
    p.reply = REPLY_RE.test(q);
    p.deadline = DEADLINE_RE.test(q);
    p.junk = /\b(?:junk|spam|scams?|promotions?)\b/.test(q);
    if (A && A.range(q, Date.now())) p.when.push({ text: q, kind: '' }); // the time words are read again at search time
    var sender = [], tw = joinCodes(tokens(q.replace(DAY_CUE, ' ')));
    var at = tw.indexOf('from');
    if (at >= 0) {
      var rest = tw.slice(at + 1);
      while (rest.length && /^(?:the|my|our|a|an)$/.test(rest[0])) rest.shift();
      if (rest.length && FACULTY_W[rest[0]]) { p.faculty = true; rest.shift(); }
      for (var i = 0; i < rest.length && sender.length < 3; i++) {
        var w = rest[i];
        if (SKIP[w] || DEADLINE_W[w] || REPLY_W[w] || JUNK_W[w] || /^\d{1,2}(?:st|nd|rd|th)?$/.test(w)) break;
        sender.push(w);
      }
      p.from = sender.join(' ');
    }
    if (tw.some(function (w) { return FACULTY_W[w]; })) p.faculty = true;
    var replyOnly = tw.filter(function (w) { return !SKIP[w]; });
    if (!p.reply && replyOnly.length === 1 && /^(?:reply|replies|respond)$/.test(replyOnly[0])) p.reply = true;
    p.words = tw.filter(function (w) {
      if (SKIP[w] || DEADLINE_W[w] || FACULTY_W[w] || JUNK_W[w] || sender.indexOf(w) >= 0) return false;
      if (p.reply && REPLY_W[w]) return false;
      if (/^\d+(?:st|nd|rd|th)?$/.test(w) && w.length < 3) return false; // "quiz 2", "25th"
      return w.length > 1;
    }).filter(function (w, k, all) { return all.indexOf(w) === k; }).slice(0, 6);
    return p;
  }

  // The chips: Has deadline, From faculty, This week, Needs reply.
  function fromChips(chips) {
    var p = empty(), c = chips || [];
    p.deadline = c.indexOf('deadline') >= 0;
    p.faculty = c.indexOf('faculty') >= 0;
    p.reply = c.indexOf('reply') >= 0;
    if (c.indexOf('week') >= 0) p.when.push({ text: 'this week', kind: 'received' }); // with a deadline: when it is due
    return p;
  }
  function merge(a, b) {
    var p = empty();
    [a, b].forEach(function (x) {
      if (!x) return;
      x.words.forEach(function (w) { if (p.words.indexOf(w) < 0) p.words.push(w); });
      p.from = p.from || x.from;
      p.faculty = p.faculty || x.faculty; p.deadline = p.deadline || x.deadline; p.reply = p.reply || x.reply; p.junk = p.junk || x.junk;
      p.when = p.when.concat(x.when);
    });
    return p;
  }

  // ---------- The AI's plan: checked before it is used ----------
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 9;
    var row = [], i, j;
    for (j = 0; j <= b.length; j++) row[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = row[0]; row[0] = i;
      for (j = 1; j <= b.length; j++) { var t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return row[b.length];
  }
  // Was this word typed, or is it a spelling fix of a typed word? The AI may not add words of its own.
  function near(w, typed) {
    return typed.some(function (t) {
      if (t === w || stemWord(t) === stemWord(w)) return true;
      return t.length >= 4 && w.length >= 4 && lev(t, w) <= (w.length >= 8 ? 3 : 2);
    });
  }
  // ai: { words, from, faculty, deadline, reply, date } from the server. Returns a plan, or null if it can't be used.
  function fromAi(ai, text) {
    if (!ai || typeof ai !== 'object' || Array.isArray(ai)) return null;
    if (ai.words !== undefined && !Array.isArray(ai.words)) return null;
    var typed = tokens(text), p = empty(), A = assist();
    typed = typed.concat(joinCodes(typed));
    joinCodes((ai.words || []).filter(function (w) { return typeof w === 'string'; }).reduce(function (all, w) { return all.concat(tokens(w)); }, [])).forEach(function (w) {
      [w].forEach(function (x) {
        if (x.length > 1 && !SKIP[x] && !DEADLINE_W[x] && !FACULTY_W[x] && near(x, typed) && p.words.indexOf(x) < 0 && p.words.length < 4) p.words.push(x);
      });
    });
    if (typeof ai.from === 'string') p.from = tokens(ai.from).filter(function (x) { return !SKIP[x] && near(x, typed); }).slice(0, 3).join(' ');
    p.faculty = ai.faculty === true; p.deadline = ai.deadline === true; p.reply = ai.reply === true;
    p.junk = /\b(?:junk|spam|scams?|promotions?)\b/.test(norm(text)); // only from the typed words
    var q = norm(text), date = typeof ai.date === 'string' ? norm(ai.date).replace(/[^\p{L}\p{N} \/-]/gu, ' ').slice(0, 40) : '';
    if (A && A.range(q, Date.now())) p.when.push({ text: q, kind: '' }); // this device reads the time words itself
    else if (A && date && A.range(date + ' ' + q, Date.now())) p.when.push({ text: date + ' ' + q, kind: '' }); // only the AI could read them
    return usable(p) ? p : null;
  }

  // ---------- Running a plan on the mail ----------
  var FACULTY_RE = /\b(dr|prof|professor|faculty|lecturer|instructor|classroom|hod|dean)\b/i;
  function isFaculty(m) { return FACULTY_RE.test((m.fromName || '') + ' ' + (m.from || '')) || m.section === 'academics'; }
  function needsReplyBasic(m) { return m.section === 'personal' && !m.read && /\?/.test((m.subject || '') + ' ' + (m.snippet || '')); }
  // Names of attached files (their contents are never read here).
  function fileNames(m) { return (m.files || []).concat((m.attachments || []).map(function (a) { return a.name; })).filter(Boolean).join('\n'); }
  function haystack(m, card) {
    var A = assist();
    return ((m.subject || '') + '\n' + (m.fromName || '') + ' ' + (m.from || '') + '\n' + (A ? A.mailText(m, card) : m.snippet || '') + '\n' +
      (m.deadlineLabel || '') + '\n' + fileNames(m) + '\n' + (m.body || '')).toLowerCase();
  }
  function datesOf(m, card) {
    var A = assist();
    var out = A ? A.whenOf(m, card) : [m.deadline ? new Date(m.deadline).getTime() : NaN];
    return out.filter(function (x) { return isFinite(x); }).sort(function (a, b) { return a - b; });
  }

  // opts: { now, card: fn(m) → smart card, needsReply: fn(m), replaced: fn(m) → a newer email changed its date, so a search
  // about dates leaves it out }. Returns { list: [{ m, at }], sort: 'soonest' | 'newest' }.
  // at: the date that matched, for searches about dates.
  function run(plan, mails, opts) {
    opts = opts || {};
    var p = plan || empty(), A = assist(), card = opts.card, now = opts.now == null ? Date.now() : +opts.now;
    var needsReply = opts.needsReply || needsReplyBasic;
    var wins = p.when.map(function (w) { return A ? A.range(w.text, now, p.deadline ? 'happens' : w.kind || undefined) : null; }).filter(Boolean);
    var topic = p.words.map(function (w) { return topicRe(w); });
    var sender = tokens(p.from).map(wordRe);
    var byDate = p.deadline || wins.some(function (w) { return w.kind === 'happens'; });
    var out = [];
    (mails || []).forEach(function (m) {
      if (!m || m.section === 'otp' || ((m.section === 'junk' || m.section === 'scam') && !p.junk)) return;
      if (p.reply && !needsReply(m)) return;
      if (p.faculty && !isFaculty(m)) return;
      if (sender.length) { var who = ((m.fromName || '') + ' ' + (m.from || '')).toLowerCase(); if (!sender.every(function (re) { return re.test(who); })) return; }
      if (topic.length) { var h = haystack(m, card); if (!topic.every(function (re) { return re.test(h); })) return; }
      var lo = p.deadline ? now : -Infinity, hi = Infinity, arrived = new Date(m.date).getTime();
      for (var i = 0; i < wins.length; i++) {
        if (wins[i].kind === 'happens') { lo = Math.max(lo, wins[i].from); hi = Math.min(hi, wins[i].to); }
        else if (!(arrived >= wins[i].from && arrived < wins[i].to)) return;
      }
      var when = null;
      if (byDate) {
        if (opts.replaced && opts.replaced(m)) return;
        when = datesOf(m, card).filter(function (x) { return x >= lo && x < hi; })[0];
        if (when === undefined) return;
      }
      out.push({ m: m, at: when });
    });
    out.sort(byDate ? function (a, b) { return a.at - b.at || new Date(b.m.date) - new Date(a.m.date); }
      : function (a, b) { return new Date(b.m.date) - new Date(a.m.date); });
    return { list: out, sort: byDate ? 'soonest' : 'newest' };
  }

  // The search Ask shows. ai: the checked AI plan (or null). If the AI's plan finds nothing, the words are read
  // here instead, in case the AI picked the wrong ones. Returns { plan, list, sort, source: 'ai' | 'keyword' }.
  function choose(ai, text, chips, mails, opts) {
    var c = fromChips(chips);
    if (ai) {
      var withAi = merge(ai, c), a = run(withAi, mails, opts);
      if (a.list.length) return { plan: withAi, list: a.list, sort: a.sort, source: 'ai' };
    }
    var plan = merge(parse(text), c), k = run(plan, mails, opts);
    return { plan: plan, list: k.list, sort: k.sort, source: 'keyword' };
  }

  // One plain line for "What I found". o: { text, chips: [labels], count, shown, sort, empty }
  function summary(o) {
    var chips = (o.chips || []).slice(), text = String(o.text || '').trim();
    var named = chips.length > 1 ? chips.slice(0, -1).join(', ') + ' and ' + chips[chips.length - 1] : chips[0] || '';
    var what = text ? '"' + text + '"' + (named ? ' and ' + named : '') : named;
    if (o.empty && !chips.length) return o.count ? 'Your newest mail. Type a word from the email, a sender or a date to narrow it down.' : 'There is no mail on this device yet.';
    if (!o.count) return 'No mail matches ' + what + '.';
    var line = o.count + (o.count === 1 ? ' mail matches ' : ' mails match ') + what + '.';
    if (o.shown < o.count) line += ' Showing the ' + (o.sort === 'soonest' ? 'soonest ' : 'newest ') + o.shown + '.';
    return line;
  }

  // The plan in the shape the server's AI returns (used by test mode's stand-in for the AI).
  function toAi(p) { return { words: p.words.slice(0, 4), from: p.from, faculty: p.faculty, deadline: p.deadline, reply: p.reply, date: '' }; }

  var API = { norm: norm, parse: parse, fromChips: fromChips, merge: merge, fromAi: fromAi, usable: usable, run: run, choose: choose,
    summary: summary, toAi: toAi, isFaculty: isFaculty, stemWord: stemWord, fileNames: fileNames, joinCodes: joinCodes, tokens: tokens };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SMSearch = API;
})(this);
