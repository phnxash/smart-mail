// The one-time move to the new free server (Cloudflare, see docs/backend-design.md).
// The new server asks for this with the main admin's own Google key (action "export"); adminPost_ in Admin.js
// lets only the main admin through. The export has the members list, sign-ins, announcements, the audit log,
// crash reports, daily counts, the survey and three settings. No mail is in it: mail is never stored here.

function sheetRows_(name, width, limit) {
  var sh = dataSheet_().getSheetByName(name);
  if (!sh) return [];
  var n = Math.min(limit || 5000, sh.getLastRow() - 1);
  return n > 0 ? sh.getRange(2, 1, n, width).getValues() : [];
}

function isoOf_(v) {
  var d = asDate_(v);
  return d ? d.toISOString() : '';
}

function exportAll_(email) {
  var props = PropertiesService.getScriptProperties();
  var x = {
    ok: true,
    owner: ownerEmail_(),
    admins: String(props.getProperty('ADMIN_EMAILS') || ''),
    salt: String(props.getProperty('STATS_SALT') || ''),
    members: readMembers_().map(function (m) {
      return { member: String(m.member), secretHash: String(m.secretHash), name: String(m.name), email: String(m.email).toLowerCase(),
        joined: isoOf_(m.joined), lastSeen: isoOf_(m.lastSeen), status: String(m.status || 'active'), role: String(m.role || '') };
    }),
    signIns: sheetRows_('SignIns', 5, 1000).map(function (r) {
      return { at: isoOf_(r[0]), name: String(r[1]), email: String(r[2]), device: String(r[3]), first: r[4] === 'yes' };
    }),
    announcements: readAnn_().map(function (a) {
      return { id: a.id, text: a.text, pinned: a.pinned, created: isoOf_(a.created), updated: isoOf_(a.updated), expires: isoOf_(a.expires), by: a.by };
    }),
    audit: readAudit_(AUDIT_KEEP),
    reports: readReports_(REPORT_KEEP),
    usage: sheetRows_('Usage', 6, 50000).map(function (r) {
      return { day: dayOf_(r[0]), user: String(r[1]), found: Number(r[2]) || 0, fixed: Number(r[3]) || 0, reminded: Number(r[4]) || 0, first: dayOf_(r[5]) };
    }),
    survey: sheetRows_('Survey', 3, 1000).map(function (r) {
      return { at: isoOf_(r[0]), saved: String(r[1]), wrong: String(r[2]) };
    })
  };
  audit_(email, 'exported the data for the new server', '', x.members.length + ' member rows');
  return x;
}
