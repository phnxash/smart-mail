// Smart Mail: turns raw email text into something readable.
// Forwarded blocks, bullet lists, long links, duplicated addresses, signatures and
// "unsubscribe" footers. Pure functions (no page access), so tests can run them in Node.
(function (root) {
  'use strict';

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Only these link types are ever made clickable.
  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^mailto:[^\s"'<>]+$/i.test(u)) return u;
    if (/^https?:\/\/[^\s"'<>]+$/i.test(u)) return u;
    return '';
  }

  // "https://www.xcdsystem.com/itherm/abstract/index.cfm?ID=p0ckNOj" -> "xcdsystem.com/itherm/…"
  function linkLabel(u) {
    if (/^mailto:/i.test(u)) return u.slice(7);
    var m = /^https?:\/\/(?:www\.)?([^\/?#]+)([^?#]*)/i.exec(u);
    if (!m) return u;
    var path = m[2].replace(/\/+$/, '');
    var first = path.split('/').filter(Boolean)[0] || '';
    var label = m[1] + (first ? '/' + first : '');
    if (path.split('/').filter(Boolean).length > 1 || /[?#]/.test(u)) label += '/…';
    return label.length > 48 ? label.slice(0, 46) + '…' : label;
  }

  // ---------- Forwarded messages ----------
  var FWD_MARK = /^\s*-{3,}\s*(Forwarded message|Original Message)\s*-{3,}\s*$/i;
  var HDR = /^\s*(From|Date|Sent|Subject|To|Cc|Reply-To)\s*:\s*(.*)$/i;

  // Returns null, or { before, headers: {from, date, subject, to, cc}, inner }.
  function parseForwarded(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var at = -1;
    for (var i = 0; i < lines.length; i++) if (FWD_MARK.test(lines[i])) { at = i; break; }
    if (at < 0) return null;
    var headers = {}, j = at + 1, last = '';
    for (; j < lines.length; j++) {
      var l = lines[j];
      var h = HDR.exec(l);
      if (h) { last = h[1].toLowerCase() === 'sent' ? 'date' : h[1].toLowerCase().replace('-', ''); headers[last] = h[2].trim(); continue; }
      if (!l.trim()) { if (Object.keys(headers).length) { j++; break; } continue; }
      if (last && /^\s+\S/.test(l)) { headers[last] += ' ' + l.trim(); continue; }
      break;
    }
    if (!headers.from && !headers.subject) return null;
    return {
      before: lines.slice(0, at).join('\n').trim(),
      headers: headers,
      inner: lines.slice(j).join('\n').replace(/^\s+/, '')
    };
  }

  // "IEEE ITherm - Communications <communications@ieee-itherm.net>" -> { name, email }
  function splitAddress(s) {
    s = String(s || '').trim();
    var m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(s);
    if (m) return { name: m[1].trim(), email: m[2].trim() };
    if (/^[^\s@]+@[^\s@]+$/.test(s)) return { name: '', email: s };
    return { name: s, email: '' };
  }

  // ---------- Unsubscribe ----------
  var UNSUB_WORDS = /\b(unsubscribe|opt[\s-]?out|stop receiving|remove (me|yourself) from|manage (your )?(email )?(preferences|subscriptions))\b/i;
  var UNSUB_URL = /(unsubscribe|optout|opt-out|listserv|SUBED1=|list-manage|\/manage\/?preferences|email-preferences)/i;

  // Finds an unsubscribe link in plain text, or in [{href, text}] links from an HTML mail.
  function findUnsubscribe(text, links) {
    var best = null;
    (links || []).forEach(function (a) {
      if (best) return;
      var href = safeUrl(a.href);
      if (href && (UNSUB_WORDS.test(a.text || '') || UNSUB_URL.test(href))) best = href;
    });
    if (!best) {
      var lines = String(text || '').split('\n');
      for (var i = 0; i < lines.length && !best; i++) {
        if (!UNSUB_WORDS.test(lines[i]) && !UNSUB_URL.test(lines[i])) continue;
        var near = lines[i] + ' ' + (lines[i + 1] || '');
        var urls = near.match(/(https?:\/\/[^\s<>"')\]]+|mailto:[^\s<>"')\]]+)/gi) || [];
        for (var k = 0; k < urls.length; k++) { var u = safeUrl(urls[k].replace(/[.,;:]+$/, '')); if (u) { best = u; break; } }
      }
    }
    if (!best) return null;
    return { url: best, list: listName(text, best) };
  }
  function listName(text, url) {
    var m = /from the ([A-Za-z0-9][\w .&'-]{1,40}?) (?:mailing )?list\b/i.exec(String(text || ''));
    if (m) return m[1].trim();
    m = /SUBED1=([\w.-]+)/i.exec(url || '');
    if (m) return m[1];
    return '';
  }

  // The List-Unsubscribe header (RFC 2369) and List-Unsubscribe-Post (RFC 8058, "one-click").
  // Value looks like: <https://example.com/u?id=1>, <mailto:unsub@example.com?subject=unsubscribe>
  // Only https, http and mailto are kept. One-click needs an https address and the Post header.
  function parseListUnsubscribe(value, post) {
    var urls = (String(value || '').match(/<[^<>\s]{3,2000}>/g) || []).map(function (x) { return safeUrl(x.slice(1, -1)); }).filter(Boolean);
    var first = function (re) { return urls.filter(function (u) { return re.test(u); })[0] || ''; };
    var https = first(/^https:\/\//i), http = first(/^http:\/\//i), mailto = first(/^mailto:/i);
    if (!https && !http && !mailto) return null;
    return { https: https, http: http, mailto: mailto, oneClick: !!https && /List-Unsubscribe\s*=\s*One-Click/i.test(String(post || '')) };
  }
  // 'List-Id: "IEEE ITherm" <list.ieee.org>' -> 'IEEE ITherm'
  function listIdName(v) {
    var m = /^\s*"?([^"<]{2,60}?)"?\s*</.exec(String(v || ''));
    return m ? m[1].trim() : '';
  }

  // ---------- Subject prefixes ----------
  // "[IEEE-ITherm] Call for Submission" -> { pre: "[IEEE-ITherm]", rest: "Call for Submission" }
  function splitSubject(s) {
    s = String(s || '').trim();
    var m = /^((?:\s*(?:\[[^\]]{1,40}\]|(?:re|fwd?|fw)\s*:))+)\s*(.+)$/i.exec(s);
    if (!m) return { pre: '', rest: s };
    // Keep only one bracket tag; drop repeated Re:/Fwd: noise.
    var tags = m[1].match(/\[[^\]]+\]/g) || [];
    var uniq = [];
    tags.forEach(function (t) { if (uniq.indexOf(t) < 0) uniq.push(t); });
    var lead = /^\s*(fwd?|fw)\s*:/i.test(m[1]) ? 'Fwd:' : /^\s*re\s*:/i.test(m[1]) ? 'Re:' : '';
    return { pre: (lead ? lead + ' ' : '') + uniq.join(' '), rest: m[2] };
  }

  // ---------- Plain text to readable HTML ----------
  var CLOSING = /^\s*(best regards|kind regards|warm regards|regards|best wishes|best|thanks( and regards)?|thank you|sincerely|cheers|yours (sincerely|truly|faithfully)|with regards|thanks & regards)[,.!]?\s*$/i;

  function inline(line) {
    // Collapse "a@x.net <a@x.net>" and "<a@x.net>" right after the same address.
    line = line.replace(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)\s*<\s*(?:mailto:)?\1\s*>/gi, '$1');
    line = line.replace(/<\s*(?:mailto:)?([\w.+-]+@[\w-]+(?:\.[\w-]+)+)\s*>/g, '$1');
    var out = '', last = 0;
    var re = /(https?:\/\/[^\s<>"')\]]+|mailto:[^\s<>"')\]]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,})/gi, m;
    while ((m = re.exec(line))) {
      var raw = m[0].replace(/[.,;:!?]+$/, '');
      out += esc(line.slice(last, m.index));
      var href = /^[\w.+-]+@/.test(raw) ? 'mailto:' + raw : safeUrl(raw);
      if (href) out += '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' + (/^https?:/i.test(href) ? ' title="' + esc(href) + '"' : '') + '>' + esc(/^https?:/i.test(href) ? linkLabel(href) : raw) + '</a>';
      else out += esc(raw);
      last = m.index + raw.length;
      re.lastIndex = last;
    }
    return out + esc(line.slice(last));
  }

  // Lines that are only a leftover "<address>" from a line break are joined to the line above.
  function joinWrapped(lines) {
    var out = [];
    lines.forEach(function (l) {
      if (out.length && /^\s*<\s*(mailto:)?[\w.+-]+@[\w.-]+\s*>\s*$/.test(l)) out[out.length - 1] += ' ' + l.trim();
      else out.push(l);
    });
    return out;
  }

  function blocks(text) {
    var lines = joinWrapped(String(text || '').replace(/\r/g, '').replace(/ /g, ' ').split('\n'));
    var html = '', para = [], list = null;
    // Text wrapped at a fixed width by the sender's mail program is joined back into one paragraph.
    // Short lines (addresses, signatures) keep their line breaks.
    function flushPara() {
      if (!para.length) return;
      var wrapped = para.length > 1 && para.slice(0, -1).every(function (l) { return l.length >= 45 && !/[:]$/.test(l); });
      html += '<p>' + (wrapped ? inline(para.join(' ')) : para.map(inline).join('<br>')) + '</p>';
      para = [];
    }
    function flushList() { if (list) { html += '<ul>' + list.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</ul>'; list = null; } }
    lines.forEach(function (l) {
      var b = /^\s*(?:[-*•‣▪–]|\d{1,2}[.)])\s+(.+)$/.exec(l);
      if (b) { flushPara(); (list = list || []).push(b[1]); return; }
      if (!l.trim()) { flushPara(); flushList(); return; }
      if (list && /^\s{2,}\S/.test(l)) { list[list.length - 1] += ' ' + l.trim(); return; }
      flushList();
      para.push(l.trim());
    });
    flushPara(); flushList();
    return html;
  }

  // Splits text into { body, signature, footer, unsub }.
  function sections(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    var unsub = findUnsubscribe(text);
    var footerAt = -1;
    for (var i = Math.max(0, lines.length - 8); i < lines.length; i++) {
      if (UNSUB_WORDS.test(lines[i])) { footerAt = i; break; }
    }
    // A line of underscores or dashes right above the footer belongs to it.
    while (footerAt > 0 && (!lines[footerAt - 1].trim() || /^\s*[_\-=]{5,}\s*$/.test(lines[footerAt - 1]))) footerAt--;
    var main = footerAt >= 0 ? lines.slice(0, footerAt) : lines;
    var footer = footerAt >= 0 ? lines.slice(footerAt).join('\n').replace(/^\s*[_\-=]{5,}\s*$/m, '').trim() : '';
    var sigAt = -1;
    for (var k = main.length - 1; k >= Math.max(0, main.length - 16); k--) {
      if (/^-- ?$/.test(main[k]) || CLOSING.test(main[k])) { sigAt = k; break; }
    }
    return {
      body: (sigAt >= 0 ? main.slice(0, sigAt) : main).join('\n').trim(),
      signature: sigAt >= 0 ? main.slice(sigAt).join('\n').replace(/^-- ?\n/, '').trim() : '',
      footer: footer,
      unsub: unsub
    };
  }

  // Full readable HTML for a plain-text email. All text is escaped; only safe links are added.
  function render(text) {
    var s = sections(text);
    var html = blocks(s.body);
    if (s.signature) html += '<div class="sig">' + blocks(s.signature) + '</div>';
    return { html: html, unsub: s.unsub, footer: s.footer };
  }

  var api = { esc: esc, safeUrl: safeUrl, linkLabel: linkLabel, parseForwarded: parseForwarded, splitAddress: splitAddress,
    findUnsubscribe: findUnsubscribe, parseListUnsubscribe: parseListUnsubscribe, listIdName: listIdName, splitSubject: splitSubject, sections: sections, render: render, blocks: blocks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SMText = api;
})(this);
