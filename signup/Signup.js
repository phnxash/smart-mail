// Smart Mail - sign-up. A new person opens this page, signs in with Google and presses Allow.
// It then makes their own private Smart Mail inside THEIR Google account (so their mail never
// goes anywhere else), and sends them back to the app, signed in.
// Runs as the person who opens it. It only asks Google for permission to create that project.

var APP_URL = 'https://smart-mail-app-n3nd.onrender.com/';

function doGet() {
  // The page itself does the work through setupAccount() below, so it can show progress,
  // wait for Google's switch, and retry on its own without reloading.
  return page_(SHELL_HTML);
}

// Called from the page. Returns what to show next.
function setupAccount() {
  var email = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || 'your account';
  var props = PropertiesService.getUserProperties();
  try {
    var info = JSON.parse(props.getProperty('SM_ACCOUNT') || 'null');
    if (!info) {
      info = createAccount_();
      props.setProperty('SM_ACCOUNT', JSON.stringify(info));
    }
    return { state: 'ready', email: email, url: info.url,
      link: APP_URL + '#connect=' + encodeURIComponent(Utilities.base64Encode(info.url + '|' + info.token)) };
  } catch (err) {
    var msg = String(err && err.message || err);
    if (/Apps Script API|has not been used|is disabled|not enabled/i.test(msg)) return { state: 'apioff', email: email };
    return { state: 'error', msg: msg.slice(0, 300) };
  }
}

var SHELL_HTML = '<div class="card"><div class="brand">&#9993;&#65039; Smart Mail</div><div id="box"><h1>Setting up your account…</h1><p>This takes a few seconds.</p></div></div>' +
  '<script>' +
  'var box=document.getElementById("box"),timer=null,tries=0;' +
  'function esc(s){return String(s).replace(/[&<>"\']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;","\'":"&#39;"}[c];});}' +
  'function run(){google.script.run.withSuccessHandler(show).withFailureHandler(function(e){show({state:"error",msg:e&&e.message||String(e)});}).setupAccount();}' +
  'function show(r){clearTimeout(timer);' +
  ' if(r.state==="ready"){box.innerHTML="<h1>Your Smart Mail is ready &#127881;</h1><p>Account: <b>"+esc(r.email)+"</b></p><ol>"+' +
  '  "<li><b>Allow Smart Mail to sort your mail.</b> Press the button, pick your SRM account and press <b>Allow</b>. If Google says \\"unverified\\", press <b>Advanced</b> then <b>Go to Smart Mail</b>. You must press Allow, or it cannot sort your mail.<br><a class=\\"btn\\" target=\\"_blank\\" rel=\\"noopener\\" href=\\""+esc(r.url)+"\\">1. Allow access</a></li>"+' +
  '  "<li><b>When you see \\"Smart Mail is allowed\\"</b>, come back to this tab and press:<br><a class=\\"btn primary\\" id=\\"open\\" target=\\"_top\\" href=\\""+esc(r.link)+"\\">2. Open Smart Mail</a></li></ol>"+' +
  '  "<p class=\\"small\\">Your mail stays in your own Google account. Only your name, email and last active time are shared with the app admin.</p>";' +
  '  document.getElementById("open").onclick=function(ev){try{window.top.location.href=r.link;ev.preventDefault();}catch(e){}};return;}' +
  ' if(r.state==="apioff"){tries++;box.innerHTML="<h1>One switch first</h1><p>Google needs one setting turned on before Smart Mail can make your account.</p><ol>"+' +
  '  "<li>Press this (it opens on <b>"+esc(r.email)+"</b>):<br><a class=\\"btn primary\\" target=\\"_blank\\" rel=\\"noopener\\" href=\\"https://script.google.com/home/usersettings?authuser="+encodeURIComponent(r.email)+"\\">Open Google settings</a></li>"+' +
  '  "<li>Find <b>Google Apps Script API</b> and tap the switch so it turns blue:<div class=\\"mock\\"><span>Google Apps Script API</span><span class=\\"sw\\"><i></i></span><span class=\\"arrow\\">&#8592; tap until it is <b>On</b></span></div>Check the top-right picture on that page is your SRM account.</li>"+' +
  '  "<li>Come back to this tab. That is all: it continues by itself.</li></ol>"+' +
  '  "<p class=\\"wait\\">&#8987; Waiting for Google to switch it on… (checked "+tries+" time"+(tries>1?"s":"")+"). It can take 1–2 minutes. This page moves on by itself.</p>"+' +
  '  "<button class=\\"btn\\" id=\\"again\\">Check now</button>";' +
  '  document.getElementById("again").onclick=function(){this.textContent="Checking…";this.disabled=true;run();};timer=setTimeout(run,15000);return;}' +
  ' box.innerHTML="<h1>Something went wrong</h1><p>"+esc(r.msg)+"</p><button class=\\"btn\\" id=\\"again\\">Try again</button>";document.getElementById("again").onclick=function(){box.innerHTML="<h1>Trying again…</h1>";run();};}' +
  'run();' +
  '</script>';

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

function card_(title, body) {
  return '<div class="card"><div class="brand">&#9993;&#65039; Smart Mail</div><h1>' + esc_(title) + '</h1>' + body + '</div>';
}

function page_(html) {
  return HtmlService.createHtmlOutput('<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    'body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f7fb;color:#14161c}' +
    '.card{max-width:520px;margin:32px auto;background:#fff;border:1px solid #e4e7ef;border-radius:20px;padding:24px}' +
    '.brand{color:#4f46e5;font-weight:700}h1{font-size:22px;margin:6px 0 12px}li{margin:0 0 16px}' +
    '.btn{display:inline-block;margin-top:8px;padding:10px 16px;border-radius:12px;border:1px solid #c7cbe0;color:#14161c;text-decoration:none;font-weight:600}' +
    '.btn.primary{background:#4f46e5;border-color:#4f46e5;color:#fff}.small{font-size:13px;color:#555b6b}.wait{background:#eef0ff;border-radius:12px;padding:10px 12px}.mock{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0;padding:10px 12px;border:1px solid #e4e7ef;border-radius:12px;font-size:14px}.sw{width:36px;height:20px;border-radius:10px;background:#1a73e8;position:relative;flex:none}.sw i{position:absolute;right:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff}.arrow{color:#1a73e8;font-weight:600}button.btn{background:none;font:inherit;cursor:pointer}' +
    '@media(prefers-color-scheme:dark){body{background:#0f1115;color:#eceef3}.card{background:#171a21;border-color:#2a2f3a}.btn{color:#eceef3;border-color:#3a4050}.small{color:#a3a9b8}.wait{background:#24234a}}' +
    '</style></head><body>' + html + '</body></html>')
    .setTitle('Smart Mail sign-up')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
