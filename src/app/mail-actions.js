  // ---------- Mail actions service ----------
  // Refine with AI, Reply with AI and the Ask summary go through app/aiwrite.js: Smart Mail's AI service if it is
  // switched on in Settings, else your browser's built-in AI (stays on this device), else a basic on-device rewrite.
  // Each starts from a tap. Nothing is ever sent as mail by the AI.
  var MAIL_ACTIONS_LIVE = true;
  // The sign-off name: the profile name, else one from the address if it looks like a name (never a roll number).
  function aiName() { return firstName(profile().name) || (window.SMAssist ? SMAssist.nameFromEmail(SMme()) : ''); }
  function mailSourceText(m) {
    var r = readerCache[m.id];
    return (r && (String(r.text || '').trim() || (r.html ? htmlToText(r.html) : ''))) || m.snippet || '';
  }
  var mailActions = {
    live: function () { return MAIL_ACTIONS_LIVE; },
    send: function (out) { return window.SM.send(out); },
    refine: function (text, how) {
      SMAI.setName(aiName());
      return SMAI.refine(text, how, function () { return localRefine(text, how); });
    },
    replyWithAI: function (m, tone, notes) {
      SMAI.setName(aiName());
      return SMAI.reply({ fromName: m.fromName, from: m.from, subject: m.subject, text: mailSourceText(m), allowServer: m.section !== 'otp' && m.section !== 'junk' && m.section !== 'scam' },
        tone, notes || '', function () { return localReply(m, tone); });
    },
    summarize: function (q, list) {
      SMAI.setName(aiName());
      return SMAI.summary(q, list.map(function (m) { return { fromName: m.fromName, from: m.from, subject: m.subject, section: m.section, text: mailSourceText(m) }; }));
    }
  };
  function firstName(n) { var w = String(n || '').replace(/["']/g, '').replace(/^(dr|prof|mr|ms|mrs)\.?\s+/i, '').trim().split(/\s+/)[0] || ''; return /^[A-Za-z]{2,}$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''; }
  function fixGrammar(t) {
    return String(t).replace(/[ \t]{2,}/g, ' ').replace(/\bi\b/g, 'I').replace(/\bim\b/gi, "I'm").replace(/\bdont\b/gi, "don't").replace(/\bcant\b/gi, "can't").replace(/\bpls\b|\bplz\b/gi, 'please')
      .replace(/\bu\b/g, 'you').replace(/\bur\b/g, 'your').replace(/ ([,.!?])/g, '$1').replace(/(^|[.!?]\s+|\n)([a-z])/g, function (x, a, b) { return a + b.toUpperCase(); })
      .replace(/([^.!?,:\s])\s*$/, '$1.');
  }
  function localRefine(text, how) {
    var t = String(text || '').trim();
    if (!t) return '';
    if (how === 'grammar' || how === 'improve') t = fixGrammar(t);
    if (how === 'improve') t = t.replace(/\b(very|really|just|actually|basically)\s+/gi, '');
    if (how === 'shorter') {
      var s = fixGrammar(t).split(/([.!?])\s+/).reduce(function (acc, part, i, arr) { if (i % 2 === 0) acc.push(part + (arr[i + 1] || '')); return acc; }, [])
        .filter(function (x) { return !/^(hope you('re| are) (doing )?well|i hope this (email|message) finds you well)/i.test(x); });
      t = s.slice(0, Math.max(1, Math.ceil(s.length / 2))).join(' ');
    }
    if (how === 'friendly') { t = fixGrammar(t); if (!/^(hi|hey|hello)\b/i.test(t)) t = 'Hi,\n\n' + t; if (!/thanks|thank you|cheers/i.test(t)) t += '\n\nThanks so much!'; }
    if (how === 'formal') {
      t = fixGrammar(t).replace(/\b(hi|hey|hello)\b,?/i, 'Dear Sir/Madam,').replace(/\bcan't\b/gi, 'cannot').replace(/\bdon't\b/gi, 'do not').replace(/\bI'm\b/g, 'I am').replace(/\bwon't\b/gi, 'will not').replace(/\bthanks\b!?/gi, 'Thank you');
      if (!/regards|sincerely/i.test(t)) t += '\n\nKind regards,';
    }
    return t;
  }
  function localReply(m, tone) {
    var who = firstName(m.fromName), topic = shortTitle(m.subject);
    var hi = who ? 'Hi ' + who + ',' : 'Hello,';
    if (tone === 'short') return hi + '\n\nThanks for your email about "' + topic + '". Noted, I will get back to you soon.\n\nBest,';
    if (tone === 'detailed') return hi + '\n\nThank you for your email about "' + topic + '". I have read it carefully.\n\n' +
      (m.deadline ? 'I have noted the date (' + whenText(m.deadline) + ') and will make sure to be ready before then. ' : '') +
      'Could you please share any further details I should know, such as the next steps or anything I need to prepare?\n\nThank you again for letting me know.\n\nBest regards,';
    return hi + '\n\nThank you for your email about "' + topic + '". I appreciate you letting me know, and I will follow up shortly.\n\nKind regards,';
  }

