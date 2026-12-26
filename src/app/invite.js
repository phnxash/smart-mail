  // ---------- Invite a classmate (sidebar, More, Settings > About) ----------
  // The phone's own share sheet if it has one; otherwise a small dialog with WhatsApp and Copy link.
  // Only the app's address and a short message are shared: nothing about you or your mail, and nothing is counted.
  var INVITE_TEXT = 'I use Smart Mail to sort my SRM mail. It helps you catch deadlines: it finds assignment and exam dates and reminds you. Check important dates in the mail itself. Free, sign in with your @srmap.edu.in account:';
  function inviteUrl() { return location.origin + '/'; }
  function inviteButton(cls) { return '<button class="' + cls + '" type="button" data-invite>' + icon('send') + 'Invite a classmate</button>'; }
  function copyInvite() {
    var msg = INVITE_TEXT + ' ' + inviteUrl();
    (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject(new Error('no clipboard')))
      .then(function () { toast('Link copied. Paste it in a chat.'); }, function () { toast('Could not copy. Press and hold the message to copy it.'); });
  }
  function invite(btn) {
    var url = inviteUrl();
    if (navigator.share) {
      try {
        navigator.share({ title: 'Smart Mail', text: INVITE_TEXT, url: url }).catch(function () { /* closed without sharing */ });
        return;
      } catch (e) { /* no share sheet after all: the dialog below */ }
    }
    var msg = INVITE_TEXT + ' ' + url;
    var box = openDialog('<h2>Invite a classmate ' + closeBtn() + '</h2>' +
      '<p class="dlg-sub">Send this message. Only the link and these words are shared, nothing about you or your mail.</p>' +
      '<p class="invite-msg">' + esc(msg) + '</p>' +
      '<div class="dlg-foot"><a class="btn primary" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" data-dlg-close>' + icon('send') + 'Share on WhatsApp</a>' +
        '<button class="btn" type="button" data-invite-copy>' + icon('link') + 'Copy link</button></div>', { label: 'Invite a classmate', anchor: btn });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-invite-copy]')) copyInvite(); });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-invite]');
    if (t) invite(t);
  });
