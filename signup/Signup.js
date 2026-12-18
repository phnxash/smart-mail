// Smart Mail - sign-up. A new person opens this page, signs in with Google and presses Allow.
// It then makes their own private Smart Mail inside THEIR Google account (so their mail never
// goes anywhere else), and sends them back to the app, signed in.
// Runs as the person who opens it. It only asks Google for permission to create that project.

var APP_URL = 'https://smart-mail-app-n3nd.onrender.com/';

function doGet(e) {
  var p = (e && e.parameter) || {};
  var email = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || 'your account';
  var props = PropertiesService.getUserProperties();
  try {
    var info = JSON.parse(props.getProperty('SM_ACCOUNT') || 'null');
    if (!info || p.fresh === '1') {
      info = createAccount_();
      props.setProperty('SM_ACCOUNT', JSON.stringify(info));
    }
    return page_(readyHtml_(email, info));
  } catch (err) {
    var msg = String(err && err.message || err);
    if (/Apps Script API|has not been used|is disabled|not enabled/i.test(msg)) return page_(apiOffHtml_());
    return page_(card_('Something went wrong', '<p>' + esc_(msg.slice(0, 300)) + '</p>' +
      '<p><a class="btn" href="' + ScriptApp.getService().getUrl() + '" target="_top">Try again</a></p>'));
  }
}

function api_(method, path, body) {
  var res = UrlFetchApp.fetch('https://script.googleapis.com/v1/' + path, {
    method: method,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: body ? JSON.stringify(body) : undefined,
    muteHttpExceptions: true
  });
  var data = JSON.parse(res.getContentText() || '{}');
  if (res.getResponseCode() >= 300) throw new Error((data.error && data.error.message) || ('HTTP ' + res.getResponseCode()));
  return data;
}

function createAccount_() {
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  var project = api_('post', 'projects', { title: 'Smart Mail' });
  var id = project.scriptId;
  api_('put', 'projects/' + id + '/content', { files: [
    { name: 'appsscript', type: 'JSON', source: BUNDLE_MANIFEST },
    { name: 'Code', type: 'SERVER_JS', source: BUNDLE_CODE },
    { name: 'Key', type: 'SERVER_JS', source: '// Your private Smart Mail key. Never share this project.\nvar PRESET_TOKEN = \'' + token + '\';\n' }
  ] });
  var version = api_('post', 'projects/' + id + '/versions', { description: 'Smart Mail' });
  var dep = api_('post', 'projects/' + id + '/deployments', { versionNumber: version.versionNumber, manifestFileName: 'appsscript', description: 'Smart Mail' });
  var web = (dep.entryPoints || []).filter(function (x) { return x.entryPointType === 'WEB_APP'; })[0];
  var url = web ? web.webApp.url : 'https://script.google.com/macros/s/' + dep.deploymentId + '/exec';
  return { scriptId: id, url: url, token: token };
}

function readyHtml_(email, info) {
  var link = APP_URL + '#connect=' + encodeURIComponent(Utilities.base64Encode(info.url + '|' + info.token));
  return card_('Your Smart Mail is ready', '<p>Account: <b>' + esc_(email) + '</b></p>' +
    '<ol>' +
    '<li><b>Allow Smart Mail to sort your mail.</b> Press the button, pick your account and press <b>Allow</b>. ' +
    'If Google says "unverified", press <b>Advanced</b> then <b>Go to Smart Mail</b>. You must press Allow, or Smart Mail cannot sort your mail.<br>' +
    '<a class="btn" href="' + esc_(info.url) + '" target="_blank" rel="noopener">1. Allow access</a></li>' +
    '<li><b>Open your Smart Mail.</b> After you see "Smart Mail is allowed", come back here and press:<br>' +
    '<a class="btn primary" href="' + esc_(link) + '" target="_top">2. Open Smart Mail</a></li>' +
    '</ol><p class="small">Your mail stays in your own Google account. Only your name, email and "last active" time are shared with the app admin.</p>');
}

function apiOffHtml_() {
  return card_('One switch first', '<p>Google needs one setting turned on before Smart Mail can create your account.</p><ol>' +
    '<li><a class="btn" href="https://script.google.com/home/usersettings" target="_blank" rel="noopener">Open Google settings</a></li>' +
    '<li>Turn <b>Google Apps Script API</b> to <b>On</b>.</li>' +
    '<li><a class="btn primary" href="' + ScriptApp.getService().getUrl() + '" target="_top">Done, continue</a></li></ol>' +
    '<p class="small">It can take a minute to switch on. If it still shows this page, wait a minute and press Continue again.</p>');
}

function card_(title, body) {
  return '<div class="card"><div class="brand">&#9993;&#65039; Smart Mail</div><h1>' + esc_(title) + '</h1>' + body + '</div>';
}

function page_(html) {
  return HtmlService.createHtmlOutput('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    'body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f7fb;color:#14161c}' +
    '.card{max-width:520px;margin:32px auto;background:#fff;border:1px solid #e4e7ef;border-radius:20px;padding:24px}' +
    '.brand{color:#4f46e5;font-weight:700}h1{font-size:22px;margin:6px 0 12px}li{margin:0 0 16px}' +
    '.btn{display:inline-block;margin-top:8px;padding:10px 16px;border-radius:12px;border:1px solid #c7cbe0;color:#14161c;text-decoration:none;font-weight:600}' +
    '.btn.primary{background:#4f46e5;border-color:#4f46e5;color:#fff}.small{font-size:13px;color:#555b6b}' +
    '@media(prefers-color-scheme:dark){body{background:#0f1115;color:#eceef3}.card{background:#171a21;border-color:#2a2f3a}.btn{color:#eceef3;border-color:#3a4050}.small{color:#a3a9b8}}' +
    '</style></head><body>' + html + '</body></html>')
    .setTitle('Smart Mail sign-up')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
