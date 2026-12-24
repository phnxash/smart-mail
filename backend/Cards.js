// Smart Mail - smart cards for Opportunities.
// Cards are made for free with pattern rules (see Extract.js). No paid service is used.
// OTP emails never get a card.

var NOT_MENTIONED = 'Not mentioned';

// All links in the email's HTML (registration forms usually hide behind a button).
function links_(part, out) {
  out = out || [];
  if (!part) return out;
  if (part.mimeType === 'text/html' && part.body && part.body.data) {
    var html = decode_(part.body.data);
    var re = /href\s*=\s*["']([^"']+)["']/gi, m;
    while ((m = re.exec(html)) && out.length < 40) {
      var url = m[1].replace(/&amp;/g, '&');
      if (/^https?:\/\//i.test(url) && out.indexOf(url) === -1 && !/unsubscribe/i.test(url)) out.push(url);
    }
  }
  (part.parts || []).forEach(function (p) { links_(p, out); });
  return out;
}

// Makes cards for Opportunities that don't have one yet, and reads deadlines for Courses and People
// mail sorted before that was done (a few per run, to stay fast). Free: uses the pattern rules in
// Extract.js. Junk, OTP and Everything else are never fetched. '{"failed":true}' in the card column
// means "checked, no smart card".
function makeMissingCards_(limit) {
  var made = 0;
  var rows = readMail_();
  for (var i = 0; i < rows.length && made < limit; i++) {
    var m = rows[i];
    if (m.card) continue;
    if (m.section === 'academics' || m.section === 'personal') {
      var due = null;
      try {
        var mail = toEmail_(Gmail.Users.Messages.get('me', m.id, { format: 'full' }));
        due = findDeadline({ subject: mail.subject, body: mail.body, date: mail.date }, m.section);
      } catch (e) { due = null; } // deleted or unreadable: marked as checked so it is not fetched every run
      m.card = '{"failed":true}';
      if (due && !m.deadline) { m.deadline = new Date(due.iso); m.deadlineLabel = due.label; }
      updateMail_(m);
      made++;
      continue;
    }
    if (m.section !== 'opportunities') continue;
    var card = null;
    try {
      var msg = Gmail.Users.Messages.get('me', m.id, { format: 'full' });
      var email = toEmail_(msg);
      card = extractCardFree({ subject: email.subject, fromName: m.fromName, from: m.from,
          body: email.body, links: links_(msg.payload), date: email.date });
    } catch (e) { card = null; }
    if (!card) { m.card = '{"failed":true}'; updateMail_(m); continue; }
    m.card = JSON.stringify(card);
    var deadline = card.deadline_iso ? new Date(card.deadline_iso) : '';
    var start = card.event_start_iso ? new Date(card.event_start_iso) : '';
    if (deadline && !isNaN(deadline)) { m.deadline = deadline; m.deadlineLabel = 'Registration closes'; }
    else if (start && !isNaN(start)) { m.deadline = start; m.deadlineLabel = 'Event'; }
    updateMail_(m);
    log_('Smart card made for "' + m.subject + '"' + (card.registration_deadline !== 'Not mentioned' ? ', deadline ' + card.registration_deadline : '') + '.');
    made++;
  }
  return made;
}

