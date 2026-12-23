// Smart Mail - builds an email message (RFC 822 / MIME) for Gmail to send.
// Plain text + optional HTML, any number of attachments, Cc and Bcc, reply headers.
// One source for three places: the Apps Script server (private-link mode), the browser
// (tools/build-web.js copies it into app/mime.js) and the tests.
// Everything it returns is plain ASCII. It needs only Utilities (Apps Script) or
// TextEncoder / crypto (browser, Node).

var MIME_MAX_TOTAL = 25 * 1024 * 1024; // Gmail's attachment limit
var MIME_ADDR = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[a-z]{2,}$/i;
var MIME_MSGID = /^<[^<>\s]{3,300}>$/;

function mimeBytesToB64_(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  var bin = '', step = 0x8000;
  for (var i = 0; i < bytes.length; i += step) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  return btoa(bin);
}
// Text -> base64 of its UTF-8 bytes.
function mimeB64Text_(str) {
  str = String(str);
  if (typeof Utilities !== 'undefined' && Utilities.base64Encode) return Utilities.base64Encode(str, Utilities.Charset.UTF_8);
  var bytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(str) : Uint8Array.from(Buffer.from(str, 'utf8'));
  return mimeBytesToB64_(bytes);
}
function mimeUtf8Len_(str) {
  var n = 0;
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c < 0xdc00) { n += 4; i++; } else n += 3;
  }
  return n;
}
function mimeWrap76_(b64) { return String(b64).replace(/.{76}/g, '$&\r\n'); }
function mimeOneLine_(s) { return String(s == null ? '' : s).replace(/[\r\n\u0000]+/g, ' ').trim(); }

// RFC 2047: a header with non-ASCII text becomes =?UTF-8?B?...?= words, each short enough.
function mimeEncodeWords_(str) {
  var chars = Array.from(String(str)), out = [], cur = '';
  chars.forEach(function (ch) {
    if (mimeUtf8Len_(cur + ch) > 42) { out.push(cur); cur = ''; }
    cur += ch;
  });
  if (cur) out.push(cur);
  return out.map(function (w) { return '=?UTF-8?B?' + mimeB64Text_(w) + '?='; }).join('\r\n ');
}
function mimeHeaderText_(str) {
  var s = mimeOneLine_(str);
  return /^[\x20-\x7e]*$/.test(s) ? s : mimeEncodeWords_(s);
}

function mimeParseAddresses_(list) {
  var arr = Array.isArray(list) ? list : String(list || '').split(/[,;\s]+/);
  return arr.map(function (a) { return String(a).trim().replace(/^<|>$/g, ''); }).filter(Boolean);
}
// The first address that does not look right, or ''.
function mimeBadAddress_(list) {
  var all = mimeParseAddresses_(list);
  for (var i = 0; i < all.length; i++) if (!MIME_ADDR.test(all[i])) return all[i];
  return '';
}

// File name for Content-Disposition: a plain ASCII copy plus the real UTF-8 name (RFC 2231).
function mimeFileName_(name) {
  var clean = mimeOneLine_(name).replace(/[\\\/:*?"<>|]+/g, '_').slice(0, 180) || 'attachment';
  var ascii = clean.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '_');
  var out = 'filename="' + ascii + '"';
  if (ascii !== clean) out += ';\r\n filename*=UTF-8\'\'' + encodeURIComponent(clean).replace(/['()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); });
  return { ascii: ascii, params: out, name: clean };
}
function mimeSafeType_(t) {
  return /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i.test(String(t || '')) ? String(t).toLowerCase() : 'application/octet-stream';
}

function mimeBoundary_(tag) {
  var hex;
  if (typeof Utilities !== 'undefined' && Utilities.getUuid) hex = Utilities.getUuid().replace(/-/g, '');
  else {
    var a = new Uint8Array(12);
    (typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto : require('crypto').webcrypto).getRandomValues(a);
    hex = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  return '=_sm_' + tag + '_' + hex;
}

function mimeTextPart_(type, text) {
  return 'Content-Type: ' + type + '; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + mimeWrap76_(mimeB64Text_(text));
}

// o: { to, cc, bcc, subject, text, html, inReplyTo, references,
//      attachments: [{ name, type, data (base64, no line breaks) }], boundary (tests only) }
// Returns { raw, size, attachmentBytes }. Throws Error with a plain-language message for bad input.
function mimeBuild_(o) {
  var to = mimeParseAddresses_(o.to), cc = mimeParseAddresses_(o.cc), bcc = mimeParseAddresses_(o.bcc);
  if (!to.length && !cc.length && !bcc.length) throw new Error('Add at least one address.');
  if (to.length + cc.length + bcc.length > 50) throw new Error('Too many recipients (the limit is 50).');
  var bad = mimeBadAddress_(to) || mimeBadAddress_(cc) || mimeBadAddress_(bcc);
  if (bad) throw new Error('Check this address: ' + bad);
  var text = String(o.text == null ? '' : o.text);
  var atts = (o.attachments || []).filter(function (a) { return a && a.data; });
  var total = atts.reduce(function (n, a) { return n + Math.floor(String(a.data).length * 3 / 4); }, 0);
  if (total > MIME_MAX_TOTAL) throw new Error('Attachments are larger than Gmail allows (25 MB).');

  var head = [];
  if (to.length) head.push('To: ' + to.join(', '));
  if (cc.length) head.push('Cc: ' + cc.join(', '));
  if (bcc.length) head.push('Bcc: ' + bcc.join(', '));
  head.push('Subject: ' + mimeHeaderText_(o.subject || ''));
  var irt = MIME_MSGID.test(String(o.inReplyTo || '')) ? String(o.inReplyTo) : '';
  if (irt) {
    var refs = String(o.references || '').match(/<[^<>\s]{3,300}>/g) || [];
    head.push('In-Reply-To: ' + irt, 'References: ' + refs.slice(-10).concat(refs.indexOf(irt) < 0 ? [irt] : []).join(' '));
  }
  head.push('MIME-Version: 1.0');

  var body, ctype;
  if (o.html) {
    var b1 = o.boundary ? 'alt_' + o.boundary : mimeBoundary_('alt');
    ctype = 'multipart/alternative; boundary="' + b1 + '"';
    body = '--' + b1 + '\r\n' + mimeTextPart_('text/plain', text) + '\r\n--' + b1 + '\r\n' + mimeTextPart_('text/html', o.html) + '\r\n--' + b1 + '--';
  } else {
    ctype = 'text/plain; charset=UTF-8';
    body = 'Content-Transfer-Encoding: base64\r\n\r\n' + mimeWrap76_(mimeB64Text_(text));
  }

  var raw;
  if (!atts.length) {
    raw = head.join('\r\n') + '\r\nContent-Type: ' + ctype + '\r\n' + (o.html ? '\r\n' : '') + body;
  } else {
    var b0 = o.boundary || mimeBoundary_('mix');
    var first = o.html ? 'Content-Type: ' + ctype + '\r\n\r\n' + body : 'Content-Type: text/plain; charset=UTF-8\r\n' + body;
    var parts = ['--' + b0 + '\r\n' + first];
    atts.forEach(function (a) {
      var f = mimeFileName_(a.name), t = mimeSafeType_(a.type);
      parts.push('--' + b0 + '\r\nContent-Type: ' + t + '; name="' + f.ascii + '"\r\nContent-Disposition: attachment; ' + f.params +
        '\r\nContent-Transfer-Encoding: base64\r\n\r\n' + mimeWrap76_(String(a.data)));
    });
    raw = head.join('\r\n') + '\r\nContent-Type: multipart/mixed; boundary="' + b0 + '"\r\n\r\n' + parts.join('\r\n') + '\r\n--' + b0 + '--';
  }
  raw += '\r\n';
  return { raw: raw, size: raw.length, attachmentBytes: total };
}

// Gmail's "upload" send: the message goes up as it is (no extra base64), up to 35 MB.
// With a threadId the request carries a small JSON part first, so a reply stays in its conversation.
function mimeUploadRequest_(raw, threadId) {
  if (/^[a-f0-9]{10,24}$/i.test(String(threadId || ''))) {
    var b = mimeBoundary_('up');
    return { query: 'uploadType=multipart', contentType: 'multipart/related; boundary="' + b + '"',
      body: '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ threadId: String(threadId) }) +
        '\r\n--' + b + '\r\nContent-Type: message/rfc822\r\n\r\n' + raw + '\r\n--' + b + '--' };
  }
  return { query: 'uploadType=media', contentType: 'message/rfc822', body: raw };
}

// The older way: the whole message as web-safe base64 in a small JSON body.
function mimeJsonPayload_(raw, threadId) {
  var out = { raw: mimeB64Text_(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
  if (/^[a-f0-9]{10,24}$/i.test(String(threadId || ''))) out.threadId = String(threadId);
  return out;
}

// Plain-language text for an error from Gmail.
function mimeExplainError_(status, message) {
  var m = String(message || '');
  if (status === 401) return 'Your sign-in ran out. Sign in again and press Send.';
  if (status === 403 && /insufficient|scope|permission/i.test(m)) return 'Smart Mail does not have permission to send. Sign out and sign in again, then press Allow.';
  if (status === 403 || /rate|quota|limit/i.test(m)) return 'Gmail is limiting how many emails can be sent right now. Try again later.';
  if (status === 413 || /too large|size/i.test(m)) return 'The message is too big for Gmail (25 MB).';
  if (status === 400 && /recipient|address/i.test(m)) return 'Gmail did not accept one of the addresses.';
  if (status >= 500) return 'Gmail had a problem. Try again in a minute.';
  return m || 'Gmail could not send it.';
}

if (typeof module !== 'undefined') {
  module.exports = { build: mimeBuild_, uploadRequest: mimeUploadRequest_, jsonPayload: mimeJsonPayload_, explainError: mimeExplainError_,
    parseAddresses: mimeParseAddresses_, badAddress: mimeBadAddress_, headerText: mimeHeaderText_, MAX_TOTAL: MIME_MAX_TOTAL };
}
