  // ---------- Sign in / blocked ----------
  // Public Privacy Policy and Terms pages, linked under every sign-in screen and in Settings > About.
  function legalLinks(cls) {
    return '<p class="' + cls + '"><a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a><span aria-hidden="true"> · </span><a href="terms.html" target="_blank" rel="noopener">Terms</a></p>';
  }
  function authScreen(mode, status) {
    var brand = '<div class="auth-brand"><span class="auth-mark" aria-hidden="true">' + icon('mail') + '</span><div><h1>Smart Mail</h1><p>The deadlines in your college mail.</p></div></div>';
    if (mode === 'blocked' && (status === 'domain' || status === 'signups_off')) {
      return brand + '<div class="auth-card"><h2>' + (status === 'domain' ? 'Use your college account' : 'New sign-ups are paused') + '</h2>' +
        '<p class="hint">' + (status === 'domain' ? 'Smart Mail works only with SRM University-AP accounts (…@srmap.edu.in). Sign out, then sign in with your college account.' :
          'Smart Mail is not taking new people right now. Please try again later. People who already use it are not affected.') +
        ' Nothing in your Gmail was read or changed.</p>' +
        '<div class="actions"><button class="btn" type="button" data-auth="retry">Try again</button><button class="btn primary" type="button" data-auth="signout">Sign out</button></div></div>';
    }
    if (mode === 'blocked') {
      return brand + '<div class="auth-card"><h2>' + (status === 'pending' ? 'Waiting for approval' : status === 'removed' ? 'Your access was removed' : 'Your access is paused') + '</h2>' +
        '<p class="hint">' + (status === 'pending' ? 'The Smart Mail admin needs to approve you first. It starts by itself once they do.' :
          'The Smart Mail admin turned off your access' + (status === 'removed' ? '.' : ' for now. It comes back by itself if they allow you again.')) +
        ' Your emails are safe in your Gmail; nothing was deleted.</p>' +
        '<div class="actions"><button class="btn" type="button" data-auth="retry">Try again</button><button class="btn danger" type="button" data-auth="signout">Sign out</button></div></div>';
    }
    if (mode === 'allow') {
      return brand + '<div class="auth-card"><h2>Press Allow to continue</h2>' +
        '<p class="hint">Smart Mail needs your permission to read and sort your college mail. Press the button, pick your account, then press <b>Allow</b>. ' +
        'If Google says "unverified", press <b>Advanced</b> → <b>Go to Smart Mail</b>. <b>You must press Allow</b>, or Smart Mail cannot sort your mail.</p>' +
        '<div class="actions"><a class="btn primary" href="' + esc(api ? api.url : '#') + '" target="_blank" rel="noopener">Allow access</a>' +
        '<button class="btn" type="button" data-auth="retry">I pressed Allow</button></div>' +
        '<p class="auth-foot">Your password is typed only on Google\'s own page. Smart Mail never sees it.</p></div>';
    }
    var note = '';
    if (status === 'expired') note = '<p class="auth-err">You were signed out on this device. Sign in again.</p>';
    if (status === 'denied') note = '<p class="auth-err">You need to press <b>Allow</b> on Google\'s page, or Smart Mail cannot sort your mail. Try again.</p>';
    if (status === 'need-signin') note = '<p class="auth-err">Please sign in again.</p>';
    // Left: what it does, shown on one made-up email. Right: signing in.
    return '<div class="auth-left">' + brand + '<p class="auth-say">Finds the deadline in the email.</p>' +
      '<div class="auth-ex" role="img" aria-label="Example: a long email about fees, with its last date found and put in a list">' +
        '<p><small>An email like this</small>All students are informed that the even semester tuition fee may be paid through the student portal. The last date for payment without fine is <mark>8 January, 5:00 pm</mark>. Queries may be sent to the accounts section.</p>' +
        '<div><b>8<i>Fri</i></b><span>Even semester fee payment<i>Reminder the day before</i></span></div></div></div>' +
      '<div class="auth-right"><div class="auth-card"><h2>Sign in with your SRM account</h2>' +
      '<ul class="auth-points">' +
        '<li><strong>One list of deadlines.</strong> Assignments, exams, fees and registrations. Check important dates in the mail itself.</li>' +
        '<li><strong>Mail in its place.</strong> Courses, opportunities, people and OTPs, with junk out of the way.</li>' +
        '<li><strong>Reminders.</strong> In the app, and in your Google Calendar if you want.</li>' +
      '</ul>' + note +
      '<p class="hint auth-disclose">Once you sign in, Smart Mail changes your Gmail by itself: it adds a <b>Smart Mail/… label</b> to new mail, and moves mail it sorts as Junk <b>out of your inbox</b> (archived, never deleted).</p>' +
      '<div class="actions"><button class="btn primary google-btn" type="button" data-auth="google">Sign in with Google</button></div>' +
      '<p class="hint">Use your <b>SRM account</b> (…@srmap.edu.in), then press <b>Allow</b>. Personal Gmail accounts can\'t sign in yet.</p>' +
      '<div class="auth-choices"><button class="auth-choice" type="button" data-auth="demo"><span><strong>Try the demo</strong><small>Made-up mail, no sign-in</small></span></button></div>' +
      '<p class="auth-foot">Your password is typed only on Google\'s page. Smart Mail never deletes mail. Free, no ads.</p>' +
      '<p class="auth-foot"><a href="install.html">Put Smart Mail on your phone</a></p></div>' + legalLinks('auth-legal') + '</div>';
  }
  var authMode = '';
  function showAuth(mode, status) {
    authMode = mode;
    var el = document.getElementById('auth');
    if (!el) {
      el = document.createElement('div');
      el.id = 'auth';
      el.className = 'auth';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Sign in to Smart Mail');
      document.body.appendChild(el);
      el.addEventListener('click', onAuthClick);
    }
    var html = authScreen(mode, status), split = html.indexOf('<div class="auth-left">') === 0;
    el.innerHTML = '<div class="auth-inner' + (split ? ' split' : '') + '">' + html + (split ? '' : legalLinks('auth-legal')) + '</div>';
    document.body.classList.add('auth-open');
    var input = el.querySelector('textarea');
    if (input) input.focus();
  }
  function hideAuth() {
    var el = document.getElementById('auth');
    if (el) el.remove();
    authMode = '';
    document.body.classList.remove('auth-open');
  }
  function onAuthClick(e) {
    var b = e.target.closest('[data-auth]');
    if (!b) return;
    var what = b.dataset.auth;
    if (what === 'welcome' || what === 'signin' || what === 'create') { showAuth('welcome'); return; }
    if (what === 'google') { b.disabled = true; GM.signIn(false); return; }
    if (what === 'demo') { store.set('sm-demo', true); hideAuth(); return; }
    if (what === 'retry') { location.reload(); return; }
    if (what === 'signout') {
      Promise.resolve(GM && GM.signOut()).catch(function () {}).then(forgetDevice)
        .then(function () { location.replace(location.pathname + '#/'); location.reload(); });
      return;
    }
  }

