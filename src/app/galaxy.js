  // ---------- 3D Galaxy ----------
  var space = null, spaceLoading = false;
  var bridge = {
    getMail: function () { return visibleMail(); }, // the same mail as All mail (D3)
    sections: Object.assign({ pinned: { name: 'Pinned', short: 'Pinned' } }, SECTIONS),
    // Pin or unpin an email from the galaxy, like the email's own menu. Returns whether it is pinned now.
    togglePin: function (id) {
      var m = mail.filter(function (x) { return x.id === id; })[0];
      if (!m) return false;
      togglePin(m);
      renderNav(parseRoute());
      if (space) space.update();
      return m.pinned;
    },
    timeAgo: timeAgo,
    timeLeft: timeLeft
  };
  function open3d() {
    document.title = 'Mail Galaxy · Smart Mail';
    document.documentElement.classList.add('in-space');
    if (space) { space.update(); return; }
    if (spaceLoading) return;
    spaceLoading = true;
    var host = document.createElement('div');
    host.className = 'space';
    host.id = 'space';
    host.innerHTML = '<div class="space-loading"><span></span>Building your galaxy…</div>';
    document.body.appendChild(host);
    import('./space.js').then(function (mod) {
      spaceLoading = false;
      if (parseRoute().name !== '3d') { host.remove(); return; }
      space = mod;
      mod.start(host, bridge);
    }).catch(function (err) {
      spaceLoading = false;
      console.error('3D view failed', err);
      host.remove();
      toast('The 3D view could not load.');
      location.hash = '#/';
    });
  }
  function close3d() {
    document.documentElement.classList.remove('in-space');
    if (space) { space.stop(); space = null; }
    var host = $('#space');
    if (host) host.remove();
  }

  var forceMail = false, prevRouteKey = '';
  function render() {
    gcalSoon(); // Google Calendar sync, if on: a few seconds after anything changes
    var route = parseRoute();
    if (route.name === '3d') { renderNav(route); open3d(); return; }
    close3d();
    renderNav(route);
    var main = $('#main');
    var title, html = null, key = route.name + '|' + (route.id || '') + '|' + (route.q || '') + '|' + (route.course || '');
    var sameRoute = key === prevRouteKey;
    main.classList.toggle('wide', route.name === 'mail' || route.name === 'calendar');
    if (!loaded) {
      title = PAGE_TITLES[route.name] || (route.name === 'cat' ? CATS[route.id].name : 'Smart Mail');
      html = skeleton(route.name === 'today' ? 'today' : 'list');
    } else if (route.name === 'today') { title = 'Today'; html = viewToday(); }
    else if (route.name === 'all' || route.name === 'cat') { var v = viewList(route); title = v.title; html = v.html; }
    else if (route.name === 'ask') { title = 'Ask'; html = viewAsk(route); }
    else if (route.name === 'calendar') { title = 'Calendar'; html = viewCalendar(); }
    else if (route.name === 'mail') {
      title = 'Mail';
      // Already reading this email (a background refresh): keep the page, so nothing jumps.
      var cur = main.querySelector('.reader-page'), mm = mail.find(function (y) { return y.id === route.id; });
      if (mm) title = shortTitle(mm.subject);
      if (!cur || cur.getAttribute('data-id') !== route.id || forceMail) {
        main.innerHTML = viewMail(route.id);
        if (mm) loadReader(mm);
      }
      forceMail = false;
    }
    else if (route.name === 'activity') { title = PAGE_TITLES.activity; html = viewActivity(); }
    else if (route.name === 'more') { title = PAGE_TITLES.more; html = viewMore(); }
    else if (route.name === 'settings') { title = PAGE_TITLES.settings; html = viewSettings(); }
    else if (route.name === 'digest') { title = PAGE_TITLES.digest; html = viewDigest(); }
    else if (route.name === 'help') { title = PAGE_TITLES.help; html = viewHelp(); }
    else if (route.name === 'members') { title = 'Admin'; html = viewMembers(); }
    if (html != null && route.name === 'members' && sameRoute && typingInAdmin()) html = null; // never wipe what an admin is typing
    if (html != null) {
      var typed = sameRoute && $('#ask-in') ? { v: $('#ask-in').value, on: document.activeElement === $('#ask-in') } : null;
      // A background refresh redraws without replaying the entrance animation.
      main.innerHTML = sameRoute ? html.replace(/\b(page-in|stagger)\b/g, '') : html;
      if (typed && $('#ask-in')) { $('#ask-in').value = typed.v; if (typed.on) $('#ask-in').focus({ preventScroll: true }); } // a background refresh keeps what you typed
      if (route.name === 'settings') refreshPushStatus();
      if (route.name === 'members') loadMembers();
      fitAsk();
    }
    prevRouteKey = key;
    $('#page-title').textContent = title;
    document.title = title + ' · Smart Mail';
  }

