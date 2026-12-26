  // ---------- Sidebar ----------
  var NAV = {
    galaxy:        { label: 'Galaxy',           icon: 'cube',     href: '#/3d' },
    today:         { label: 'Today',            icon: 'today',    href: '#/' },
    calendar:      { label: 'Calendar',         icon: 'calendar', href: '#/calendar' },
    all:           { label: 'All mail',         icon: 'mail',     href: '#/all' },
    pinned:        { label: 'Pinned',           icon: 'pin',      href: '#/pinned' },
    courses:       { label: 'Courses',          icon: 'book',     href: '#/c/courses' },
    opportunities: { label: 'Opportunities',    icon: 'star',     href: '#/c/opportunities' },
    people:        { label: 'People',           icon: 'person',   href: '#/c/people' },
    otp:           { label: 'OTPs & passwords', icon: 'lock',     href: '#/c/otp', locked: true },
    scam:          { label: 'Possible scams',   icon: 'alert',    href: '#/c/scam' },
    'else':        { label: 'Everything else',  icon: 'inbox',    href: '#/c/else' }
  };
  var NAV_DEFAULT = ['galaxy', 'today', 'calendar', 'all', 'pinned', 'courses', 'opportunities', 'people', 'otp', 'scam', 'else'];
  var sideCfg = store.get('sm-sidebar', null);
  function navOrder() {
    var order = (sideCfg && sideCfg.order || []).filter(function (k) { return NAV[k]; });
    // An order saved before an item existed: the item goes after the one that is before it here (Galaxy goes first).
    NAV_DEFAULT.forEach(function (k, i) { if (order.indexOf(k) < 0) order.splice(i ? order.indexOf(NAV_DEFAULT[i - 1]) + 1 : 0, 0, k); });
    return order;
  }
  function navHidden(k) { return !NAV[k].locked && !!(sideCfg && sideCfg.hidden && sideCfg.hidden[k]); }
  function counts() {
    var c = { unread: {}, total: {}, all: 0, allUnread: 0, pinned: 0 };
    CAT_ORDER.forEach(function (k) { c.unread[k] = 0; c.total[k] = 0; });
    visibleMail().forEach(function (m) {
      var k = catOf(m);
      c.total[k]++; c.all++;
      if (m.pinned) c.pinned++;
      if (!m.read) { c.unread[k]++; c.allUnread++; }
    });
    c.needs = needItems().length;
    var now = Date.now();
    c.calendar = occurrences(now, dayStart(now) + 14 * 864e5).filter(function (o) { return !o.done; }).length;
    return c;
  }
  function navCount(k, c) {
    if (k === 'today') return c.needs;
    if (k === 'calendar') return c.calendar;
    if (k === 'all') return c.all;
    if (k === 'pinned') return c.pinned;
    if (k === 'galaxy') return 0;
    return c.total[k];
  }
  function currentKey(route) {
    if (route.name === 'today') return 'today';
    if (route.name === 'calendar') return 'calendar';
    if (route.name === 'all') return route.filter === 'pinned' ? 'pinned' : 'all';
    if (route.name === '3d') return 'galaxy';
    if (route.name === 'cat') return route.id;
    if (route.name === 'mail') return mailFrom ? currentKey(parseRoute(mailFrom.hash)) : 'all';
    if (route.name === 'ask') return 'today';
    return route.name;
  }
  function renderNav(route) {
    var c = counts(), cur = currentKey(route);
    var html = '<button class="nav-item nav-compose" type="button" data-compose>' + icon('pencil') + '<span>Compose</span></button>';
    navOrder().forEach(function (k) {
      if (navHidden(k)) return;
      var n = navCount(k, c);
      html += '<a class="nav-item" href="' + NAV[k].href + '"' + (cur === k ? ' aria-current="page"' : '') + '>' + icon(NAV[k].icon) +
        '<span>' + NAV[k].label + '</span>' + (n ? '<span class="count" aria-label="' + n + (k === 'today' ? ' need you' : k === 'calendar' ? ' coming up' : n === 1 ? ' email' : ' emails') + '">' + n + '</span>' : '') + '</a>';
    });
    $('#side-nav').innerHTML = html;
    renderFoot(route);
    function tab(href, keys, label, ic, count) {
      var on = keys.indexOf(cur) !== -1;
      return '<a class="tab" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(ic) +
        '<span>' + label + '</span>' + (count ? '<span class="dot" aria-label="' + count + '">' + count + '</span>' : '') + '</a>';
    }
    $('#tab-nav').innerHTML = tab('#/', ['today'], 'Today', 'today', c.needs) + tab('#/calendar', ['calendar'], 'Calendar', 'calendar') +
      tab('#/3d', ['galaxy'], 'Galaxy', 'cube') +
      tab('#/all', ['all'], 'All mail', 'mail') +
      tab('#/more', ['more', 'pinned', 'courses', 'opportunities', 'people', 'otp', 'scam', 'else', 'settings', 'activity', 'members', 'help', 'digest'], 'More', 'more');
  }
  var lastRoute = null;
  function renderFoot(route) {
    route = route || lastRoute || parseRoute();
    lastRoute = route;
    var p = profile();
    var sw = THEMES.map(function (t) {
      return '<button class="swatch" type="button" data-theme-pick="' + t + '" aria-pressed="' + (themeMode === t) + '" aria-label="' + THEME_NAME[t] + ' theme" title="' + THEME_NAME[t] + '"></button>';
    }).join('') + '<button class="swatch auto" type="button" data-theme-pick="auto" aria-pressed="' + (themeMode === 'auto') + '" title="Follow the system">Auto</button>';
    var me = SMme();
    $('#side-foot').innerHTML =
      '<div class="swatches" role="group" aria-label="Theme"><span>Theme</span>' + sw + '</div>' +
      '<button class="foot-link" type="button" data-customize>Customize sidebar…</button>' +
      (serverState.admin ? '<a class="foot-link" href="#/members"' + (route.name === 'members' ? ' aria-current="page"' : '') + '>Admin</a>' : '') +
      '<a class="foot-link" href="#/settings"' + (route.name === 'settings' ? ' aria-current="page"' : '') + '>Settings</a>' +
      '<button class="foot-link" type="button" data-invite>Invite a classmate</button>' +
      '<div class="me">' + (p.name || me ? '<div class="me-name">' + esc(p.name || me.split('@')[0]) + '</div>' : '<div class="me-name">Sample mail</div>') +
        '<div class="me-sub">' + esc(me || 'Not signed in') + (yearShown() ? ' · ' + esc(yearShown().label) : '') + '</div></div>';
  }
  function SMme() { return String((GM && GM.email && GM.email()) || store.get('sm-me', '') || ''); }
  // Year of study: what is shown under the name, and what Smart Mail guessed (see year.js).
  var yearCache = { key: '', value: null };
  function yearGuess() {
    if (!api || !window.SMYear) return null; // sample mail is not about anyone
    var me = SMme(), key = me + '|' + mail.length + '|' + (mail[0] ? mail[0].id : '') + '|' + new Date().toDateString();
    if (yearCache.key !== key) yearCache = { key: key, value: SMYear.detect({ email: me, mail: mail }) };
    return yearCache.value;
  }
  function yearShown() { return window.SMYear ? SMYear.shown(store.get('sm-profile', {}), yearGuess()) : null; }
  function yearSettings() {
    var p = store.get('sm-profile', {}), g = yearGuess(), sug = window.SMYear ? SMYear.suggestion(p, g) : null, sh = yearShown();
    var html = '';
    if (sug) {
      var auto = sug.confidence === 'high';
      html += '<div class="year-guess span2" role="group" aria-label="Detected year">' +
        '<p style="margin:0"><strong>Smart Mail thinks you are in your ' + esc(sug.label.toLowerCase()) + '.</strong> ' + esc(sug.why) + '</p>' +
        '<p class="hint" style="margin:4px 0 0">' + (auto ? 'It is shown under your name now. ' : 'It is only a guess, so it is not shown under your name unless you use it. ') +
        'This comes from your email address and mail on this device. Nothing is sent anywhere.</p>' +
        '<div class="row" style="margin-top:10px"><button class="btn" type="button" data-setting="year-use">Use this year</button>' +
        '<button class="btn" type="button" data-setting="year-no">Not right</button></div></div>';
    } else if (sh && sh.source === 'accepted') {
      html += '<p class="hint span2" style="margin:0">Set from what Smart Mail found. It moves up by itself on 1 July.</p>';
    }
    return html;
  }
  function profile() {
    var p = store.get('sm-profile', {});
    if (!p.name) { var n = localStorage.getItem('sm-ai-name'); if (n) p.name = n; }
    return p;
  }

  // ---------- Addresses ----------
  // #/ Today · #/calendar · #/all · #/c/<category>[/<course>] · #/mail/<id> · #/ask/<question>[/<filters>]
  // Old links (#/s/<section>) still work.
  // Where the open email was opened from: { hash, q, filter, limit, ids }. ids: the emails that were listed, when it was a
  // search, a filter, a course or Ask, so next and previous stay inside it. Kept with the page's place in the browser's
  // history, so it survives a reload and the browser's own Back button.
  var mailFrom = null;
  function openedFrom(hash) {
    var r = parseRoute(hash), list = null;
    if (r.name === 'ask') { var res = askResults(r.q, r.f); list = res && res.list.slice(0, ASK_SHOW).map(function (x) { return x.m; }); }
    else if ((r.name === 'all' || r.name === 'cat') && (r.course || r.filter || listState.filter || listState.q.trim())) list = listFor(r);
    return { hash: hash || '#/', q: listState.q, filter: listState.filter, limit: listState.limit, ids: list && list.map(function (m) { return m.id; }) };
  }
  function backTo() {
    var r = mailFrom ? parseRoute(mailFrom.hash) : { name: 'all' };
    var label = r.course || (r.name === 'cat' ? CATS[r.id].name : r.filter === 'pinned' ? 'Pinned' : r.filter === 'starred' ? 'Starred' : r.name === 'ask' ? 'Ask results' : r.name === '3d' ? 'Galaxy' : PAGE_TITLES[r.name] || 'All mail');
    return { href: mailFrom ? mailFrom.hash : '#/all', label: label };
  }
  // The screen an address stands for (the current address when none is given).
  function parseRoute(hash) {
    var parts = (hash === undefined ? location.hash : hash).replace(/^#\/?/, '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var p = parts[0];
    if (p === 's' && parts[1]) {
      if (parts[1] === 'starred') return { name: 'all', filter: 'starred' };
      return SEC2CAT[parts[1]] ? { name: 'cat', id: SEC2CAT[parts[1]] } : { name: 'all' };
    }
    if (p === 'c' && CATS[parts[1]]) return { name: 'cat', id: parts[1], course: parts[2] || '' };
    if (p === 'pinned') return { name: 'all', filter: 'pinned' };
    if (p === 'mail' && parts[1]) return { name: 'mail', id: parts[1] };
    if (p === 'ask') return { name: 'ask', q: parts[1] || '', f: (parts[2] || '').split(',').filter(Boolean) };
    if (['calendar', 'all', 'activity', '3d', 'more', 'settings', 'digest', 'help', 'members'].indexOf(p) >= 0) return { name: p };
    return { name: 'today' };
  }

