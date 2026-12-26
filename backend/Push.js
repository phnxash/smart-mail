// Smart Mail - push notifications (free, no extra services).
//
// How it works:
// 1. Your phone/iPad/laptop gives the app a "push address" (from Apple, Google or Mozilla).
// 2. When new mail is sorted, this script sends an EMPTY wake-up signal to that address.
//    Nothing about your mail is inside the signal, so Apple/Google never see it.
// 3. The app on your device wakes up, asks this script (with your secret key) what is new,
//    and shows the notification. OTP codes are never put in a notification.
//
// The signal is signed with a private key (VAPID) that is made here, kept in this
// project's Script Properties, and never leaves Google.

// ---------- P-256 elliptic curve maths (needed to sign the wake-up signal) ----------
var EC_ = (function () {
  var B = function (h) { return BigInt('0x' + h); };
  var p = B('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
  var n = B('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  var G = {
    x: B('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
    y: B('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')
  };
  var ZERO = BigInt(0), ONE = BigInt(1), TWO = BigInt(2), THREE = BigInt(3), FOUR = BigInt(4), EIGHT = BigInt(8);

  function mod(a, m) { var r = a % m; return r < ZERO ? r + m : r; }
  function inv(a, m) {
    var lm = ONE, hm = ZERO, low = mod(a, m), high = m;
    while (low > ONE) {
      var r = high / low;
      var nm = hm - lm * r, nw = high - low * r;
      hm = lm; high = low; lm = nm; low = nw;
    }
    return mod(lm, m);
  }
  // Jacobian coordinates {X, Y, Z}; Z = 0 means "point at infinity".
  function dbl(P) {
    if (P.Z === ZERO || P.Y === ZERO) return { X: ZERO, Y: ONE, Z: ZERO };
    var delta = mod(P.Z * P.Z, p), gamma = mod(P.Y * P.Y, p), beta = mod(P.X * gamma, p);
    var alpha = mod(THREE * (P.X - delta) * (P.X + delta), p);
    var X3 = mod(alpha * alpha - EIGHT * beta, p);
    var Z3 = mod((P.Y + P.Z) * (P.Y + P.Z) - gamma - delta, p);
    var Y3 = mod(alpha * (FOUR * beta - X3) - EIGHT * gamma * gamma, p);
    return { X: X3, Y: Y3, Z: Z3 };
  }
  function addAffine(P, Q) { // P Jacobian, Q affine
    if (P.Z === ZERO) return { X: Q.x, Y: Q.y, Z: ONE };
    var Z1Z1 = mod(P.Z * P.Z, p);
    var U2 = mod(Q.x * Z1Z1, p), S2 = mod(Q.y * P.Z * Z1Z1, p);
    var H = mod(U2 - P.X, p), r = mod(S2 - P.Y, p);
    if (H === ZERO) return r === ZERO ? dbl(P) : { X: ZERO, Y: ONE, Z: ZERO };
    var HH = mod(H * H, p), HHH = mod(H * HH, p), V = mod(P.X * HH, p);
    var X3 = mod(r * r - HHH - TWO * V, p);
    var Y3 = mod(r * (V - X3) - P.Y * HHH, p);
    return { X: X3, Y: Y3, Z: mod(P.Z * H, p) };
  }
  function mulG(k) {
    var R = { X: ZERO, Y: ONE, Z: ZERO };
    var bits = k.toString(2);
    for (var i = 0; i < bits.length; i++) {
      R = dbl(R);
      if (bits[i] === '1') R = addAffine(R, G);
    }
    var zi = inv(R.Z, p), zi2 = mod(zi * zi, p);
    return { x: mod(R.X * zi2, p), y: mod(R.Y * zi2 * zi, p) };
  }
  return { p: p, n: n, G: G, mod: mod, inv: inv, mulG: mulG };
})();

// ---------- Byte helpers (work in Apps Script and in Node tests) ----------
function u8_(bytes) { return bytes.map(function (b) { return b & 255; }); }
function bigFromBytes_(bytes) {
  var h = u8_(bytes).map(function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
  return BigInt('0x' + (h || '0'));
}
function bytesFromBig_(x, len) {
  var h = x.toString(16);
  while (h.length < len * 2) h = '0' + h;
  var out = [];
  for (var i = 0; i < len * 2; i += 2) out.push(parseInt(h.substr(i, 2), 16));
  return out;
}
function sha256_(bytes) {
  if (typeof Utilities !== 'undefined') return u8_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, toSigned_(bytes)));
  return Array.from(require('crypto').createHash('sha256').update(Buffer.from(bytes)).digest());
}
function hmac_(key, data) {
  if (typeof Utilities !== 'undefined') return u8_(Utilities.computeHmacSha256Signature(toSigned_(data), toSigned_(key)));
  return Array.from(require('crypto').createHmac('sha256', Buffer.from(key)).update(Buffer.from(data)).digest());
}
function toSigned_(bytes) { return bytes.map(function (b) { return b > 127 ? b - 256 : b; }); }
function utf8_(s) {
  if (typeof Utilities !== 'undefined') return u8_(Utilities.newBlob(s).getBytes());
  return Array.from(Buffer.from(s, 'utf8'));
}
function b64url_(bytes) {
  var s = typeof Utilities !== 'undefined' ? Utilities.base64EncodeWebSafe(toSigned_(bytes)) : Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  return s.replace(/=+$/, '');
}

// ECDSA P-256 + SHA-256 signature (r||s), with RFC 6979 deterministic nonce.
function ecdsaSign_(message, privHex) {
  var n = EC_.n;
  var d = BigInt('0x' + privHex);
  var h = sha256_(message);
  var e = bigFromBytes_(h);
  var x = bytesFromBig_(d, 32), h1 = bytesFromBig_(EC_.mod(e, n), 32);
  var V = [], K = [];
  for (var i = 0; i < 32; i++) { V.push(1); K.push(0); }
  K = hmac_(K, V.concat([0], x, h1)); V = hmac_(K, V);
  K = hmac_(K, V.concat([1], x, h1)); V = hmac_(K, V);
  for (;;) {
    V = hmac_(K, V);
    var k = bigFromBytes_(V);
    if (k >= BigInt(1) && k < n) {
      var R = EC_.mulG(k);
      var r = EC_.mod(R.x, n);
      var s = EC_.mod(EC_.inv(k, n) * (e + r * d), n);
      if (r !== BigInt(0) && s !== BigInt(0)) return bytesFromBig_(r, 32).concat(bytesFromBig_(s, 32));
    }
    K = hmac_(K, V.concat([0])); V = hmac_(K, V);
  }
}

// ---------- Keys ----------
function vapidKeys_() {
  var props = PropertiesService.getScriptProperties();
  var priv = props.getProperty('VAPID_PRIVATE');
  var pub = props.getProperty('VAPID_PUBLIC');
  if (priv && pub) return { priv: priv, pub: pub };
  // Random private key from several random IDs, hashed.
  var seed = utf8_([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid(), Date.now()].join('|'));
  var d = EC_.mod(bigFromBytes_(sha256_(seed)), EC_.n - BigInt(1)) + BigInt(1);
  var Q = EC_.mulG(d);
  priv = d.toString(16);
  while (priv.length < 64) priv = '0' + priv;
  pub = b64url_([4].concat(bytesFromBig_(Q.x, 32), bytesFromBig_(Q.y, 32)));
  props.setProperties({ VAPID_PRIVATE: priv, VAPID_PUBLIC: pub });
  return { priv: priv, pub: pub };
}

function vapidHeader_(endpoint, keys) {
  var aud = endpoint.match(/^https:\/\/[^/]+/)[0];
  var head = b64url_(utf8_(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  var body = b64url_(utf8_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH_CONTACT })));
  var sig = b64url_(ecdsaSign_(utf8_(head + '.' + body), keys.priv));
  return 'vapid t=' + head + '.' + body + '.' + sig + ', k=' + keys.pub;
}

// Who to contact about these signals (required by push services). Not your email.
var PUSH_CONTACT = 'https://github.com/phnxash/smart-mail';

// Only real push services are allowed, so this script can't be used to call other sites.
var PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

// ---------- Devices ----------
function readSubs_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PUSH_SUBS') || '[]'); } catch (e) { return []; }
}
function saveSubs_(subs) { PropertiesService.getScriptProperties().setProperty('PUSH_SUBS', JSON.stringify(subs.slice(-10))); }

function subscribe_(endpoint, device) {
  endpoint = String(endpoint || '');
  if (!PUSH_HOSTS.test(endpoint) || endpoint.length > 1000) throw new Error('Not a push address');
  var subs = readSubs_().filter(function (s) { return s.endpoint !== endpoint; });
  subs.push({ endpoint: endpoint, device: String(device || 'Device').slice(0, 40), added: new Date().toISOString() });
  saveSubs_(subs);
  log_('Notifications turned on for ' + String(device || 'a device').slice(0, 40) + '.');
  return { ok: true, devices: subs.length };
}
function unsubscribe_(endpoint) {
  var subs = readSubs_();
  var left = subs.filter(function (s) { return s.endpoint !== endpoint; });
  saveSubs_(left);
  if (left.length !== subs.length) log_('Notifications turned off for one device.');
  return { ok: true, devices: left.length };
}

// ---------- What to say ----------
function notifySettings_() {
  var raw = PropertiesService.getScriptProperties().getProperty('NOTIFY');
  var s = { academics: true, opportunities: true, personal: true, otp: true, other: false, digest: true };
  try { if (raw) Object.assign(s, JSON.parse(raw)); } catch (e) { /* keep defaults */ }
  return s;
}
function setNotifySettings_(p) {
  var s = notifySettings_();
  ['academics', 'opportunities', 'personal', 'otp', 'other', 'digest'].forEach(function (k) {
    if (p[k] === 'true' || p[k] === 'false') s[k] = p[k] === 'true';
  });
  PropertiesService.getScriptProperties().setProperty('NOTIFY', JSON.stringify(s));
  return { ok: true, notify: s };
}

function readQueue_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PUSH_QUEUE') || '[]'); } catch (e) { return []; }
}
function queue_(items) {
  var q = readQueue_().concat(items).slice(-20);
  PropertiesService.getScriptProperties().setProperty('PUSH_QUEUE', JSON.stringify(q));
}

var SECTION_TITLES_ = { academics: '📚 Exams & Academics', opportunities: '✨ Opportunity', personal: '💬 Personal', otp: '🔑 New code', other: '📥 New mail' };

// Called by the sorter with the emails it just added.
function notifyNewMail_(added) {
  if (!added.length || !readSubs_().length) return;
  var s = notifySettings_();
  var wanted = added.filter(function (m) { return s[m.section]; });
  if (!wanted.length) return;
  var now = Date.now();
  var items;
  if (wanted.length > 3) {
    items = [{ id: 'batch-' + now, at: now, title: wanted.length + ' new emails', body: wanted.slice(0, 3).map(function (m) { return m.subject; }).join(' · '), url: '#/' }];
  } else {
    items = wanted.map(function (m) {
      return {
        id: m.id, at: now, title: SECTION_TITLES_[m.section],
        // Never the code itself, only who sent it.
        body: m.section === 'otp' ? 'New OTP from ' + (m.fromName || m.from) : (m.fromName || m.from) + ': ' + m.subject,
        url: m.section === 'otp' ? '#/' : '#/mail/' + m.id
      };
    });
  }
  items.forEach(function (it) { it.body = String(it.body).slice(0, 180); });
  queue_(items);
  sendPushAll_();
}

// Sends the empty wake-up signal to every device. Returns how many got it.
function sendPushAll_() {
  var subs = readSubs_();
  if (!subs.length) return 0;
  var keys = vapidKeys_();
  var keep = [], sent = 0;
  var requests = subs.map(function (s) {
    return { url: s.endpoint, method: 'post', muteHttpExceptions: true, payload: '',
      headers: { TTL: '86400', Urgency: 'high', Authorization: vapidHeader_(s.endpoint, keys) } };
  });
  var res = UrlFetchApp.fetchAll(requests);
  res.forEach(function (r, i) {
    var code = r.getResponseCode();
    if (code === 404 || code === 410) return; // device gone: forget it
    keep.push(subs[i]);
    if (code >= 200 && code < 300) sent++;
    else log_('Push to ' + subs[i].device + ' failed (' + code + ').');
  });
  if (keep.length !== subs.length) saveSubs_(keep);
  return sent;
}

function testPush_() {
  queue_([{ id: 'test-' + Date.now(), at: Date.now(), title: '🔔 Smart Mail', body: 'Notifications work on this device. You are all set!', url: '#/settings' }]);
  var sent = sendPushAll_();
  return { ok: true, sent: sent, devices: readSubs_().length };
}

function pushInfo_(since) {
  var t = Number(since) || 0;
  return { ok: true, items: readQueue_().filter(function (it) { return it.at > t; }) };
}

// ---------- 8 PM daily digest ----------
// Checked by the sorter every minute; sends once a day just after 8 PM India time.
function maybeDigest_() {
  if (!notifySettings_().digest) return;
  var now = new Date();
  var hour = Number(Utilities.formatDate(now, 'Asia/Kolkata', 'H'));
  var today = Utilities.formatDate(now, 'Asia/Kolkata', 'yyyy-MM-dd');
  var props = PropertiesService.getScriptProperties();
  if (hour < 20 || props.getProperty('LAST_DIGEST_DAY') === today) return;
  props.setProperty('LAST_DIGEST_DAY', today);
  var d = buildDigest_();
  props.setProperty('LAST_DIGEST', JSON.stringify(d));
  log_('Daily digest: ' + d.body);
  if (readSubs_().length) {
    queue_([{ id: 'digest-' + today, at: Date.now(), title: '🌙 Your 8 PM digest', body: d.body.slice(0, 180), url: '#/digest' }]);
    sendPushAll_();
  }
}

function buildDigest_() {
  var mail = readMail_();
  var dayAgo = Date.now() - 24 * 3600e3;
  var today = mail.filter(function (m) { return new Date(m.date).getTime() > dayAgo && m.section !== 'junk' && m.section !== 'scam'; });
  var by = { academics: 0, opportunities: 0, personal: 0, otp: 0, other: 0 };
  today.forEach(function (m) { if (by[m.section] !== undefined) by[m.section]++; });
  var soon = mail.filter(function (m) {
    var t = m.deadline ? new Date(m.deadline).getTime() : 0;
    return t > Date.now() && t < Date.now() + 3 * 864e5;
  }).sort(function (a, b) { return new Date(a.deadline) - new Date(b.deadline); });
  var unread = mail.filter(function (m) { return !m.read && (m.section === 'academics' || m.section === 'opportunities'); }).length;
  var parts = [];
  parts.push(today.length ? today.length + ' new today (' + by.academics + ' exams, ' + by.opportunities + ' opportunities, ' + by.other + ' other)' : 'No new mail today');
  if (soon.length) parts.push(soon.length + ' deadline' + (soon.length > 1 ? 's' : '') + ' in 3 days: ' + soon.slice(0, 2).map(function (m) { return m.subject.slice(0, 40); }).join('; '));
  parts.push(unread + ' important unread');
  return {
    at: new Date().toISOString(), body: parts.join('. ') + '.',
    counts: by, total: today.length, unread: unread,
    deadlines: soon.slice(0, 5).map(function (m) { return { id: m.id, subject: m.subject, deadline: m.deadline, label: m.deadlineLabel }; }),
    latest: today.filter(function (m) { return m.section === 'academics' || m.section === 'opportunities'; }).slice(0, 5)
      .map(function (m) { return { id: m.id, subject: m.subject, fromName: m.fromName, section: m.section }; })
  };
}

function lastDigest_() {
  var raw = PropertiesService.getScriptProperties().getProperty('LAST_DIGEST');
  try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}

// Run this once from the editor to allow the new "send notifications" permission.
function allowNotifications() {
  vapidKeys_();
  UrlFetchApp.fetch('https://fcm.googleapis.com/', { muteHttpExceptions: true });
  log_('Notification permission allowed.');
}

if (typeof module !== 'undefined') module.exports = { EC_: EC_, ecdsaSign_: ecdsaSign_, bytesFromBig_: bytesFromBig_, bigFromBytes_: bigFromBytes_, b64url_: b64url_, utf8_: utf8_ };
