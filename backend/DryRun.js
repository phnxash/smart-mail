// Smart Mail - Phase 1 dry run.
// Reads your last 100 emails (READ ONLY: nothing is moved, labelled or deleted),
// sorts them with the rules in Rules.js, and writes the result to a Google Sheet
// called "Smart Mail - Dry run" in your Drive.
// OTP codes are never written to the sheet: only "code found" is shown.

function dryRun() {
  var rows = [];
  var pageToken;
  var ids = [];
  do {
    var page = Gmail.Users.Messages.list('me', {
      maxResults: 100,
      pageToken: pageToken,
      q: '-in:sent -in:drafts -in:chats'
    });
    (page.messages || []).forEach(function (m) { ids.push(m.id); });
    pageToken = page.nextPageToken;
  } while (pageToken && ids.length < 100);
  ids = ids.slice(0, 100);

  ids.forEach(function (id, index) {
    var msg = Gmail.Users.Messages.get('me', id, { format: 'full' });
    var email = toEmail_(msg);
    var result = classifyEmail(email, {});
    rows.push([
      index + 1,
      email.date,
      email.from,
      email.subject,
      result.section,
      result.reason,
      email.inInbox ? 'Inbox' : 'Not in inbox',
      ''
    ]);
  });

  var sheetUrl = writeSheet_(rows);
  var counts = {};
  rows.forEach(function (r) { counts[r[4]] = (counts[r[4]] || 0) + 1; });
  Logger.log('Sorted ' + rows.length + ' emails: ' + JSON.stringify(counts));
  Logger.log('Open the table here: ' + sheetUrl);
}

function header_(msg, name) {
  var headers = (msg.payload && msg.payload.headers) || [];
  for (var i = 0; i < headers.length; i++) {
    if (headers[i].name.toLowerCase() === name.toLowerCase()) return headers[i].value;
  }
  return '';
}

// Finds the plain text (or HTML turned into text) of a message.
function bodyText_(part) {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body && part.body.data) {
    return decode_(part.body.data);
  }
  var html = '';
  if (part.parts) {
    for (var i = 0; i < part.parts.length; i++) {
      var inner = bodyText_(part.parts[i]);
      if (inner && part.parts[i].mimeType === 'text/plain') return inner;
      if (inner && !html) html = inner;
    }
  }
  if (!html && part.mimeType === 'text/html' && part.body && part.body.data) {
    html = decode_(part.body.data).replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  }
  return html;
}

// Gmail gives the body either as bytes or as base64 text (sometimes without padding).
function decode_(data) {
  try {
    if (Array.isArray(data)) return Utilities.newBlob(data).getDataAsString('UTF-8');
    var text = String(data).replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '');
    while (text.length % 4) text += '=';
    return Utilities.newBlob(Utilities.base64Decode(text)).getDataAsString('UTF-8');
  } catch (e) {
    return '';
  }
}

function toEmail_(msg) {
  return {
    from: header_(msg, 'From'),
    subject: header_(msg, 'Subject'),
    date: new Date(Number(msg.internalDate)),
    body: bodyText_(msg.payload) || msg.snippet || '',
    hasUnsubscribe: !!header_(msg, 'List-Unsubscribe'),
    isList: !!header_(msg, 'List-Id') || /bulk|list|junk/i.test(header_(msg, 'Precedence') || ''),
    inInbox: (msg.labelIds || []).indexOf('INBOX') !== -1
  };
}

function writeSheet_(rows) {
  var props = PropertiesService.getUserProperties();
  var savedId = props.getProperty('DRY_RUN_SHEET_ID');
  var ss = null;
  if (savedId) {
    try { ss = SpreadsheetApp.openById(savedId); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Smart Mail - Dry run');
    props.setProperty('DRY_RUN_SHEET_ID', ss.getId());
  }
  var sheet = ss.getSheets()[0];
  sheet.clear();
  sheet.setName('Dry run');
  var head = ['#', 'Date', 'From', 'Subject', 'Would go to', 'Why', 'Now in', 'Your correction (optional)'];
  sheet.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  if (rows.length) sheet.getRange(2, 1, rows.length, head.length).setValues(rows);
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(3, 260);
  sheet.setColumnWidth(4, 380);
  sheet.setColumnWidth(5, 150);
  sheet.setColumnWidth(6, 320);
  sheet.setColumnWidth(8, 190);
  var options = ['Exams & Academics', 'Opportunities', 'OTPs & Codes', 'Junk', 'Other'];
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(options, true).build();
  if (rows.length) sheet.getRange(2, 8, rows.length, 1).setDataValidation(rule);
  return ss.getUrl();
}
