// Smart Mail - open a whole email inside the app (private-link mode).
// Read only: returns the email's text, HTML and attachment list. Nothing is changed.

// Walks the parts of a Gmail message and collects text, HTML and attachments.
function readParts_(part, out) {
  out = out || { text: '', html: '', attachments: [], inline: {} };
  if (!part) return out;
  var type = String(part.mimeType || '').toLowerCase();
  var name = part.filename || '';
  var body = part.body || {};
  var cid = '';
  (part.headers || []).forEach(function (h) { if (/^content-id$/i.test(h.name)) cid = String(h.value).replace(/[<>]/g, ''); });
  if (name || (body.attachmentId && !/^text\/(plain|html)$/.test(type))) {
    var a = { name: name || 'attachment', type: type, size: body.size || 0, id: body.attachmentId || '', cid: cid };
    out.attachments.push(a);
  } else if (type === 'text/plain' && body.data && !out.text) {
    out.text = decode_(body.data);
  } else if (type === 'text/html' && body.data && !out.html) {
    out.html = decode_(body.data);
  }
  (part.parts || []).forEach(function (p) { readParts_(p, out); });
  return out;
}

function readMessage_(id) {
  if (!/^[a-f0-9]{10,24}$/i.test(String(id || ''))) return { ok: false, error: 'Bad id' };
  var msg = Gmail.Users.Messages.get('me', String(id), { format: 'full' });
  var p = readParts_(msg.payload);
  // Small inline pictures (cid:) come along so the email looks right.
  var budget = 1500000;
  p.attachments.forEach(function (a) {
    if (a.cid && a.id && /^image\//.test(a.type) && a.size < 400000 && budget > a.size) {
      try {
        var att = Gmail.Users.Messages.Attachments.get('me', String(id), a.id);
        a.data = b64Std_(att.data);
        budget -= a.size;
      } catch (e) { /* skip this picture */ }
    }
  });
  return {
    ok: true,
    id: msg.id,
    threadId: msg.threadId,
    labels: msg.labelIds || [],
    headers: {
      from: header_(msg, 'From'), to: header_(msg, 'To'), cc: header_(msg, 'Cc'), replyTo: header_(msg, 'Reply-To'),
      subject: header_(msg, 'Subject'), date: header_(msg, 'Date'), messageId: header_(msg, 'Message-ID') || header_(msg, 'Message-Id'),
      references: header_(msg, 'References'), listUnsubscribe: header_(msg, 'List-Unsubscribe'),
      listUnsubscribePost: header_(msg, 'List-Unsubscribe-Post'), listId: header_(msg, 'List-Id')
    },
    text: String(p.text).slice(0, 200000),
    html: String(p.html).slice(0, 600000),
    attachments: p.attachments
  };
}

// One attachment, as base64. Up to 15 MB.
function readAttachment_(id, attId) {
  if (!/^[a-f0-9]{10,24}$/i.test(String(id || '')) || !attId || String(attId).length > 2000) return { ok: false, error: 'Bad id' };
  var att = Gmail.Users.Messages.Attachments.get('me', String(id), String(attId));
  if ((att.size || 0) > 15 * 1024 * 1024) return { ok: false, error: 'Too big to open here. Open it in Gmail.' };
  return { ok: true, data: b64Std_(att.data), size: att.size || 0 };
}

// Gmail gives data as bytes or as web-safe base64: always return normal base64.
function b64Std_(data) {
  if (Array.isArray(data)) return Utilities.base64Encode(data);
  return String(data || '').replace(/-/g, '+').replace(/_/g, '/');
}
