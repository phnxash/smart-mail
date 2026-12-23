// Smart Mail - one-click unsubscribe (RFC 8058).
// A mailing list can say in its headers "POST this to leave the list". The browser may not
// reach arbitrary websites (the app's security policy), so after the person confirms, this
// server sends that one request. Only the unsubscribe address from the mail is contacted and
// nothing about the person or their mail is sent beyond that address.

// Is this address safe to contact? Returns { ok, host } or { ok: false, error }.
function unsubTarget_(url) {
  url = String(url || '').trim();
  var m = /^https:\/\/([^\/?#\s"'<>@]+)(\/[^\s"'<>]*)?$/i.exec(url);
  if (!m || url.length > 2000) return { ok: false, error: 'Not a safe https address' };
  var host = m[1].toLowerCase(), port = '';
  var pm = /^(.*):(\d{1,5})$/.exec(host);
  if (pm) { host = pm[1]; port = pm[2]; }
  if (port && port !== '443') return { ok: false, error: 'Unusual port' };
  if (/^\[/.test(host) || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || /^\d+$/.test(host) || /^0x/i.test(host)) return { ok: false, error: 'Addresses by number are not allowed' };
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return { ok: false, error: 'Not a normal website name' };
  if (/(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(host)) return { ok: false, error: 'Private addresses are not allowed' };
  return { ok: true, host: host };
}

// who: the person's verified email (or 'owner' in private-link mode). Limited to 40 a day each.
function oneClickUnsub_(url, who) {
  var t = unsubTarget_(url);
  if (!t.ok) return { ok: false, error: t.error };
  var cache = CacheService.getScriptCache();
  var slot = 'UNSUB_' + String(who || 'x').slice(0, 80) + '_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  var n = Number(cache.get(slot) || 0) + 1;
  cache.put(slot, String(n), 86400);
  if (n > 40) return { ok: false, error: 'Too many unsubscribe requests today. Try again tomorrow.' };
  var res = UrlFetchApp.fetch(String(url).trim(), {
    method: 'post', contentType: 'application/x-www-form-urlencoded', payload: 'List-Unsubscribe=One-Click',
    followRedirects: false, muteHttpExceptions: true, headers: { 'User-Agent': 'SmartMail-Unsubscribe' }
  });
  var code = res.getResponseCode();
  // Only the owner's own private-link activity is logged. A member's unsubscribes are never written down on the server.
  if (String(who).indexOf('@') < 0) { try { log_('Asked ' + t.host + ' to remove you from a mailing list (answer ' + code + ').'); } catch (e) { /* log is optional */ } }
  if (code >= 200 && code < 300) return { ok: true, status: code, host: t.host };
  if (code >= 300 && code < 400) return { ok: false, error: 'The sender asked to finish on their page.', redirected: true, host: t.host };
  return { ok: false, error: t.host + ' did not accept the request (answer ' + code + ').', host: t.host };
}

if (typeof module !== 'undefined') module.exports = { unsubTarget_: unsubTarget_, oneClickUnsub_: oneClickUnsub_ };
