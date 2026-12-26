  // ---------- Ask Smart Mail: one search for the typed words and the chips (the rules are in search.js) ----------
  // It searches the mail on this device. With Smart search on (Settings → Privacy) only the typed words go to the
  // AI, which says what they mean. If the AI is off, slow, busy or unsure, the same words are read here instead.
  var askPlans = {}; // typed words (normalised) → { wait: true } while the AI is asked, then { ai: plan or null }
  var askAiOff = 0; // until when not to ask: the AI is not set up, switched off or used up, so asking only makes you wait
  var ASK_WAIT = 8000, ASK_SHOW = 30;
  // For developers only: localStorage 'sm-debug' = '1' logs what each search was read as. Off unless set by hand.
  function askDebug(info) { try { if (localStorage.getItem('sm-debug') === '1') console.debug('[Ask search]', info); } catch (e) { /* no storage */ } }
  function askAiReady() { return !!api && Date.now() > askAiOff && !serverState.aiOff && SMAI.searchOn(); }
  function askPlanFor(q) {
    var key = SMSearch.norm(q);
    if (!key || !askAiReady()) return { ai: null };
    if (!askPlans[key]) askStart(q, key);
    return askPlans[key];
  }
  // Asks the server once per search words: repeated renders, the same search twice or a fast double tap send nothing
  // more, and an answer that comes after you moved on, or after the wait, changes nothing on screen.
  function askStart(q, key) {
    var slot = askPlans[key] = { wait: true, ai: null }, settled = false;
    var timer = setTimeout(function () { finish(null, 'slow'); }, ASK_WAIT);
    function finish(ai, why) {
      if (settled) return;
      settled = true; clearTimeout(timer);
      slot.wait = false; slot.ai = ai;
      askDebug({ text: q, read: ai ? 'by the AI' : 'here (' + why + ')', plan: ai });
      var r = parseRoute();
      if (r.name === 'ask' && SMSearch.norm(r.q) === key) render();
    }
    var sent;
    try { sent = window.SM.post({ action: 'searchPlan', text: q.slice(0, 200) }); } catch (e) { sent = Promise.reject(e); }
    sent.then(function (res) {
      if (res && /^(?:not_configured|ai_off|limit|used_up)$/.test(res.error)) askAiOff = Date.now() + 30 * 60e3;
      var ai = res && res.ok ? SMSearch.fromAi(res.plan, q) : null;
      finish(ai, res && res.ok ? 'no usable plan' : (res && res.error) || 'no answer');
    }, function (err) { finish(null, err && err.expired ? 'signed out' : 'not reachable'); });
  }
  function askLabels(f) { return ASK_CHIPS.filter(function (c) { return f.indexOf(c[0]) >= 0; }).map(function (c) { return c[1]; }); }
  // The results for a route, or null while the AI is still being asked.
  function askResults(q, f) {
    var slot = q ? askPlanFor(q) : { ai: null };
    if (slot.wait) return null;
    var res = SMSearch.choose(slot.ai, q, f, visibleMail(), { card: parseCard, needsReply: function (m) { return m.section === 'personal' && needsAction(m); }, replaced: replaced });
    res.list = newerFirst(res.list);
    return res;
  }
  // An email whose date a newer email changed goes just after that newer email, when both were found.
  function newerFirst(list) {
    var newer = mergeInfo().hidden, here = {}, after = {}, out = [];
    list.forEach(function (x) { here[x.m.id] = 1; });
    function moves(x) { return newer[x.m.id] && here[newer[x.m.id]]; }
    list.forEach(function (x) { if (moves(x)) (after[newer[x.m.id]] = after[newer[x.m.id]] || []).push(x); });
    list.forEach(function (x) { if (!moves(x)) out.push.apply(out, [x].concat(after[x.m.id] || [])); });
    return out;
  }
  function askWhen(x) {
    if (mergeInfo().cancelled[x.m.id]) return 'Cancelled in a newer email';
    if (x.m.deadline && replaced(x.m)) return 'Old date, changed in a newer email';
    var t = x.at != null ? x.at : x.m.deadline && new Date(x.m.deadline).getTime() > Date.now() ? new Date(x.m.deadline).getTime() : null;
    if (t == null) return ago(x.m.date);
    return (kindOf(x.m) === 'deadline' ? 'Due ' : 'On ') + cleanDay(t);
  }
  function viewAsk(route) {
    var q = route.q, f = route.f, labels = askLabels(f);
    askFilters = f.slice(); // the chips below show the filters of this page
    var head = '<div class="page page-in"><a class="back-link" href="#/">' + icon('left') + 'Back to Today</a>' +
      '<p class="pg-kicker">Ask Smart Mail</p><h1 class="ask-q">' + esc(q || labels.join(' · ') || 'Your mail') + '</h1>' +
      (q && labels.length ? '<p class="hint ask-filters">Filters: ' + esc(labels.join(' · ')) + '</p>' : '') + askForm(q);
    var res;
    try { res = askResults(q, f); } catch (e) {
      askDebug({ text: q, failed: String(e && e.message || e) });
      return head + '<section class="card found" aria-labelledby="h-found"><h2 id="h-found">What I found</h2>' +
        '<p class="lead" role="alert">Something went wrong with this search.</p><button class="btn" type="button" data-ask-retry>Try again</button></section></div>';
    }
    if (!res) {
      return head + '<section class="card found" aria-labelledby="h-found" aria-busy="true"><h2 id="h-found">What I found</h2>' +
        '<p class="lead" role="status">Looking through your mail…</p><p class="src-label">Source mail</p>' +
        '<ul class="mlist ask-wait" aria-hidden="true"><li class="sk"></li><li class="sk"></li><li class="sk"></li><li class="sk"></li></ul></section></div>';
    }
    var list = res.list, shown = list.slice(0, ASK_SHOW);
    if (!q) askDebug({ chips: f, plan: res.plan, found: list.length });
    else if (!askPlans[SMSearch.norm(q)]) askDebug({ text: q, read: 'here (Smart search off or not available)', plan: res.plan, found: list.length });
    var sendable = shown.filter(function (x) { return x.m.section !== 'otp' && x.m.section !== 'junk' && x.m.section !== 'scam'; }).length;
    return head + '<section class="card found" aria-labelledby="h-found"><h2 id="h-found">What I found</h2>' +
      '<p class="lead">' + esc(SMSearch.summary({ text: q, chips: labels, count: list.length, shown: shown.length, sort: res.sort, empty: !SMSearch.usable(res.plan) })) + '</p>' +
      (!list.length ? '<p class="hint ask-empty">' + (q ? 'Try fewer or other words, or check the spelling' : 'Try fewer filters') + (q && labels.length ? ', or remove a filter' : '') +
        '. Ask looks through the newest emails kept on this device.</p><a class="btn" href="#/all">Open All mail</a>' : '') +
      (q && list.length && api && serverState.aiOff && SMAI.summaryOn() ? '<p class="hint">AI summaries are switched off for now. The list below does not need the AI.</p>' : q && list.length && api && SMAI.summaryOn() ? '<div class="ai-sum" id="ai-sum"><button class="btn" type="button" data-ask-ai>' + icon('sparkle') + 'Write an AI summary</button>' +
        '<span class="hint">Sends the first part of up to ' + Math.min(6, sendable) + ' of these emails to the AI. Codes are hidden.</span></div>' : '') +
      (shown.length ? '<p class="src-label">Source mail</p><ul class="mlist">' + shown.map(function (x) {
        var m = x.m;
        return '<li><a class="simple-row src-row" href="#/mail/' + esc(m.id) + '"><span class="src-main"><b>' + esc(shortTitle(m.subject)) + '</b>' +
          '<small>' + esc(m.fromName || m.from || '') + ' · ' + esc(askWhen(x)) + '</small></span>' + catPill(m) + icon('arrowUR') + '</a></li>';
      }).join('') + '</ul>' : '') +
      '</section></div>';
  }

