// Smart Mail: works out which year of study someone is probably in, from facts already on this device.
// Pure functions (no page access), so tests can run them in Node. Nothing is sent anywhere.
//
// Nothing here is built for one college. It looks at:
//   1. the sign-in email address (a roll number in it, like 21bce1234 or cs24b001), and
//   2. the subjects and previews of the mail on this device (a "2024-28 batch", "II year students", "semester 3").
// A year is shown under someone's name automatically only when it is detected confidently (their own address).
// Anything found from mail is only a suggestion in Settings, because colleges also send notices about other years.
(function (root) {
  'use strict';

  var LABELS = ['', 'First year', 'Second year', 'Third year', 'Fourth year', 'Fifth year'];
  var MAX_YEAR = 5;
  var MAX_MAIL = 800;

  // The academic year starts in July, and the year of study moves up then.
  function academicStart(now) { var d = now || new Date(); return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; }
  function yearFromStart(start, now) {
    var y = academicStart(now) - Number(start) + 1;
    return y >= 1 && y <= MAX_YEAR ? y : 0;
  }
  function startFromYear(y, now) { return academicStart(now) - y + 1; }
  function labelFor(y) { return LABELS[y] || ''; }
  function plausibleStart(start, now) { return yearFromStart(start, now) > 0; }

  // ---- 1. The sign-in address ----
  var CONSUMER = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|proton|protonmail|aol|rediffmail|zoho)\./;

  function fromEmail(email, now) {
    var m = /^([^@\s]+)@([^@\s]+)$/.exec(String(email || '').toLowerCase());
    if (!m || CONSUMER.test(m[2])) return null; // a personal address says nothing about a college year
    var local = m[1], plain = local.replace(/[._-]/g, '');
    var found = [];
    var a = /^(\d{2})[a-z]{2,5}\d{2,5}$/.exec(local);          // 21bce1234, 22cs0123
    var b = /^[a-z]{1,4}(\d{2})[a-z]\d{2,4}$/.exec(local);      // cs24b001
    var c = /^[a-z]{2}(\d{2})\d{7,10}$/.exec(local);            // ap26110099999
    var d = /^[a-z]{3,}(20\d{2})$/.exec(plain);                 // ashish.vegesna2021
    if (a) found.push({ start: 2000 + Number(a[1]), digits: a[1], confidence: 'high' });
    if (b) found.push({ start: 2000 + Number(b[1]), digits: b[1], confidence: 'medium' });
    if (c) found.push({ start: 2000 + Number(c[1]), digits: c[1], confidence: 'high' });
    if (d) found.push({ start: Number(d[1]), digits: d[1], confidence: 'medium' });
    found = found.filter(function (f) { return plausibleStart(f.start, now); });
    if (found.length !== 1) return null; // nothing, or more than one reading: not sure
    var f = found[0], y = yearFromStart(f.start, now);
    return { source: 'email', confidence: f.confidence, year: y,
      why: 'Your email address contains ' + f.digits + ', which looks like the year you joined (' + f.start + ').' };
  }

  // ---- 2. The mail on this device ----
  var ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
  var WORDS = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, fifth: 5, '5th': 5 };
  var CONTEXT = /\b(students?|undergraduates?|b\.?\s?tech|b\.?\s?e|m\.?\s?tech|bca|mca|b\.?\s?sc|m\.?\s?sc|mba|b\.?\s?com|ug|pg|batch|section|semester|sem|cohort|class(?:es)?|programme?|course|department|dept|branch|hostel|exams?|examinations?|time\s?table|syllabus)\b/i;
  var SEM = '(?:[Ss]em(?:ester)?|SEM(?:ESTER)?)';

  function near(text, index, length) { return CONTEXT.test(text.slice(Math.max(0, index - 40), index + length + 40)); }

  // Every year of study this text is about: [{ year, kind, text }].
  function yearsIn(text, now) {
    var out = [], m, re;
    function add(year, kind, shown) { if (year >= 1 && year <= MAX_YEAR) out.push({ year: year, kind: kind, text: shown }); }

    re = /\bbatch(?:\s+of)?\s*[:\-]?\s*(20\d{2})\s*[-–—\/]\s*(?:20)?(\d{2})\b/gi;
    while ((m = re.exec(text))) addBatch(m);
    re = /\b(20\d{2})\s*[-–—\/]\s*(?:20)?(\d{2})\s*\(?\s*batch\b/gi;
    while ((m = re.exec(text))) addBatch(m);
    function addBatch(mm) {
      var start = Number(mm[1]), end = 2000 + Number(mm[2]), len = end - start;
      if (len < 2 || len > 5) return; // "academic year 2026-27" is not a batch
      var y = yearFromStart(start, now);
      if (y) add(y, 'batch', start + '–' + String(end).slice(2));
    }

    re = /\b(1st|2nd|3rd|4th|5th|first|second|third|fourth|fifth)[\s-]*(?:year|yr)s?\b/gi;
    while ((m = re.exec(text))) if (near(text, m.index, m[0].length)) add(WORDS[m[1].toLowerCase()], 'year');
    re = /\b(I|II|III|IV|V)[\s-]*(?:year|yr)s?\b/g;       // capital roman numerals only, so "I year" in a sentence is not a cohort
    while ((m = re.exec(text))) if (near(text, m.index, m[0].length)) add(ROMAN[m[1]], 'year');
    re = /\b(?:year|yr)[\s-]*([1-5])\b/gi;
    while ((m = re.exec(text))) if (near(text, m.index, m[0].length)) add(Number(m[1]), 'year');

    function addSem(n) { if (n >= 1 && n <= 10) add(Math.ceil(n / 2), 'sem'); }
    re = new RegExp('\\b' + SEM + '[\\s.:-]*(10|[1-9])\\b', 'g');
    while ((m = re.exec(text))) addSem(Number(m[1]));
    re = new RegExp('\\b(10|[1-9])(?:st|nd|rd|th)?[\\s-]*' + SEM + '\\b', 'g');
    while ((m = re.exec(text))) addSem(Number(m[1]));
    re = new RegExp('\\b(X|IX|VIII|VII|VI|IV|V|III|II|I)[\\s-]*' + SEM + '\\b', 'g');
    while ((m = re.exec(text))) addSem(ROMAN[m[1]]);
    re = new RegExp('\\b' + SEM + '[\\s.:-]*(X|IX|VIII|VII|VI|IV|V|III|II|I)\\b', 'g');
    while ((m = re.exec(text))) addSem(ROMAN[m[1]]);
    return out;
  }

  function fromMail(mail, now) {
    var since = new Date(academicStart(now), 6, 1).getTime(), until = (now || new Date()).getTime();
    var threads = {}, order = [];
    (mail || []).slice(0, MAX_MAIL).forEach(function (m) {
      var t = new Date(m.date).getTime();
      if (!(t >= since && t <= until)) return; // only this academic year
      var found = yearsIn((String(m.subject || '') + '\n' + String(m.snippet || '')).slice(0, 600), now);
      if (!found.length) return;
      var years = {};
      found.forEach(function (f) { years[f.year] = true; });
      var pick = found.filter(function (f) { return f.kind === 'batch'; })[0] || found.filter(function (f) { return f.kind === 'year'; })[0] || found[0];
      var vote = Object.keys(years).length === 1 ? { year: pick.year, kind: pick.kind, text: pick.text } : null; // a notice about several years is no vote
      var key = String(m.threadId || m.id || order.length);
      if (!(key in threads)) { threads[key] = vote; order.push(key); }
      else if (!vote || !threads[key] || threads[key].year !== vote.year) threads[key] = null; // a thread that disagrees with itself counts for nothing
    });
    var votes = order.map(function (k) { return threads[k]; }).filter(Boolean);
    if (votes.length < 3) return null;
    var tally = {};
    votes.forEach(function (v) { tally[v.year] = (tally[v.year] || 0) + 1; });
    var best = Object.keys(tally).sort(function (x, y) { return tally[y] - tally[x]; })[0];
    var n = tally[best];
    if (n < 3 || n / votes.length < 0.7) return null; // not clear enough
    var mine = votes.filter(function (v) { return String(v.year) === best; });
    var batch = mine.filter(function (v) { return v.kind === 'batch'; })[0];
    var kinds = {};
    mine.forEach(function (v) { kinds[v.kind] = (kinds[v.kind] || 0) + 1; });
    var kind = Object.keys(kinds).sort(function (x, y) { return kinds[y] - kinds[x]; })[0];
    var y = Number(best);
    var why = kind === 'batch' && batch ? n + ' of your mails mention the ' + batch.text + ' batch.'
      : kind === 'sem' ? n + ' of your mails are about semesters of the ' + labelFor(y).toLowerCase() + '.'
      : n + ' of your mails are about ' + labelFor(y).toLowerCase() + ' students.';
    // Colleges also send notices about other years, so mail alone is never "confident".
    return { source: 'mail', confidence: 'medium', year: y, count: n, why: why };
  }

  // ---- Putting it together ----
  // o: { email, mail: [{ subject, snippet, date, threadId, id }], now }. Returns null when unsure.
  function detect(o) {
    o = o || {};
    var now = o.now || new Date();
    var found = [fromEmail(o.email, now), fromMail(o.mail, now)].filter(Boolean);
    if (!found.length) return null;
    if (found.some(function (f) { return f.year !== found[0].year; })) return null; // they disagree: say nothing
    var strong = found.filter(function (f) { return f.confidence === 'high'; })[0];
    var first = strong || found[0];
    var confidence = strong || found.length > 1 ? 'high' : 'medium';
    return { year: first.year, label: labelFor(first.year), start: startFromYear(first.year, now), confidence: confidence,
      source: first.source, why: found.length > 1 ? found.map(function (f) { return f.why; }).join(' ') : first.why };
  }

  // What to show under someone's name, and why. profile: { year (typed), yearStart (accepted), yearNo (rejected) }.
  function shown(profile, detected, now) {
    var p = profile || {};
    if (p.year) return { label: p.year, source: 'you' };
    if (p.yearStart) {
      var y = yearFromStart(p.yearStart, now);
      return y ? { label: labelFor(y), source: 'accepted' } : null; // after graduation: nothing
    }
    if (detected && detected.confidence === 'high' && detected.start !== p.yearNo) return { label: detected.label, source: 'detected' };
    return null;
  }

  // Should Settings offer the detected year? Not if they typed one, accepted one, or said it is wrong.
  function suggestion(profile, detected) {
    var p = profile || {};
    if (!detected || p.year || p.yearStart || detected.start === p.yearNo) return null;
    return detected;
  }

  var api = { detect: detect, shown: shown, suggestion: suggestion, academicStart: academicStart, yearFromStart: yearFromStart, startFromYear: startFromYear,
    labelFor: labelFor, yearsIn: yearsIn, fromEmail: fromEmail, fromMail: fromMail };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SMYear = api;
})(this);
