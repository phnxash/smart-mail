// Runs Smart Mail's real sorting and deadline code on one email, the same way app/google.js sortOne() does.
// Used by eval/run.js. Nothing here is a copy of the rules: it calls backend/Rules.js and backend/Extract.js.
const Rules = require('../backend/Rules.js');
const Extract = require('../backend/Extract.js');

// Rules.SECTIONS maps ACADEMICS -> 'Exams & Academics' and so on; the app's section keys are the lower-case names.
const KEY_OF = {};
Object.keys(Rules.SECTIONS).forEach((k) => { KEY_OF[Rules.SECTIONS[k]] = k.toLowerCase(); });
const CATEGORIES = ['academics', 'opportunities', 'personal', 'otp', 'other', 'junk'];
const STUDENT = { srm: 'student@srmap.edu.in', other: 'student@kaverytech.ac.in' };

function sortEmail(e) {
  Rules.setCollegeDomain(STUDENT[e.student] || STUDENT.srm);
  const r = Rules.classifyEmail({ from: e.from, subject: e.subject, body: e.body, date: new Date(e.date), hasUnsubscribe: !!e.hasUnsubscribe, isList: !!e.isList }, {});
  // The labels were made before Possible scams existed and call a scam "junk", so for the score the two are one.
  const key = KEY_OF[r.section] || 'other';
  return { section: key === 'scam' ? 'junk' : key, reason: r.reason };
}

// The deadline the app would show for this email if it sat in `section` (sortOne: Opportunities use the smart card,
// Courses and People use findDeadline, the other sections get none). Returns { iso, label, card } or null.
function deadlineFor(e, section) {
  const fromName = (e.from.split('<')[0] || e.from).replace(/"/g, '').trim();
  const address = ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(e.from) || [e.from])[0]).toLowerCase();
  if (section === 'opportunities') {
    let card = null;
    try { card = Extract.extractCardFree({ subject: e.subject, fromName, from: address, body: e.body, links: links(e.body), date: new Date(e.date) }); } catch (err) { card = null; }
    if (!card) return null;
    if (card.deadline_iso) return { iso: card.deadline_iso, label: 'Registration closes', card, sure: card.deadline_sure, quote: card.deadline_quote };
    if (card.event_start_iso) return { iso: card.event_start_iso, label: 'Event', card, sure: card.start_sure, quote: card.start_quote };
    return { iso: '', label: '', card };
  }
  if (section === 'academics' || section === 'personal') {
    let due = null;
    try { due = Extract.findDeadline({ subject: e.subject, body: e.body, date: new Date(e.date) }, section); } catch (err) { due = null; }
    return due ? { iso: due.iso, label: due.label, sure: due.sure, quote: due.quote } : null;
  }
  return null;
}
function links(body) { return String(body || '').match(/https?:\/\/[^\s"'<>)]+/g) || []; }

// India time, as the student sees it: { date: '2027-01-05', time: '17:00' }.
function ist(iso) {
  const t = new Date(iso).getTime();
  if (isNaN(t)) return null;
  const s = new Date(t + 330 * 60000).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}

// The mail object the app keeps (google.js sortOne), which is what the Mail Assistant searches.
function appMail(e, section, due) {
  const fromName = (e.from.split('<')[0] || e.from).replace(/"/g, '').trim();
  const address = ((/[a-z0-9._%+-]+@[a-z0-9.-]+/i.exec(e.from) || [e.from])[0]).toLowerCase();
  const snippet = section === 'otp' ? 'Code hidden. Open the OTP section to see it.' : String(e.body).replace(/\s+/g, ' ').trim().slice(0, 200); // Gmail snippets are about 200 characters
  return { id: e.id, threadId: e.id, date: new Date(e.date).toISOString(), fromName: fromName || address, from: address, subject: e.subject || '(no subject)',
    snippet, section, read: true, starred: false, pinned: false, deadline: due && due.iso ? due.iso : '', deadlineLabel: due && due.iso ? due.label : '',
    card: due && due.card ? JSON.stringify(due.card) : '', body: e.body,
    change: Extract.findChange({ subject: e.subject, body: e.body, date: new Date(e.date) }) }; // as sortOne stores it
}

module.exports = { CATEGORIES, sortEmail, deadlineFor, ist, appMail };
