  // ---------- Dialogs, popovers and bottom sheets ----------
  var dlg = null;
  function openDialog(html, opts) {
    opts = opts || {};
    closeDialog(true);
    var back = document.activeElement;
    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    var box = document.createElement('div');
    box.className = 'dialog' + (opts.anchor && innerWidth > 760 ? ' pop' : '');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', opts.label || 'Dialog');
    box.innerHTML = html;
    document.body.appendChild(scrim); document.body.appendChild(box);
    if (opts.anchor && innerWidth > 760) {
      var r = opts.anchor.getBoundingClientRect(), w = box.offsetWidth, hgt = box.offsetHeight;
      box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px';
      box.style.top = (r.bottom + hgt + 12 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - hgt - 8)) + 'px';
      scrim.style.background = 'transparent';
    }
    dlg = { scrim: scrim, box: box, back: back, onClose: opts.onClose };
    scrim.addEventListener('click', function () { closeDialog(); });
    var f = box.querySelector('[autofocus]') || box.querySelector('input,select,textarea,button:not([data-dlg-close]),a[href]') || box.querySelector('button');
    if (f) setTimeout(function () { f.focus(); }, 30);
    return box;
  }
  function closeDialog(instant) {
    if (!dlg) return;
    var d = dlg; dlg = null;
    if (d.onClose) d.onClose();
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { d.scrim.remove(); d.box.remove(); }
    else { d.scrim.classList.add('out'); d.box.classList.add('out'); setTimeout(function () { d.scrim.remove(); d.box.remove(); }, 180); }
    if (d.back && d.back.focus && document.contains(d.back)) d.back.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (!dlg) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      var f = dlg.box.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (!dlg.box.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); } // Tab before the dialog took the focus
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('click', function (e) { if (dlg && dlg.box.contains(e.target) && e.target.closest('[data-dlg-close]')) closeDialog(); });
  function closeBtn() { return '<button class="icon-btn bare" type="button" data-dlg-close aria-label="Close">' + icon('x') + '</button>'; }

  // Toast with an Undo button.
  var undoFn = null;
  function toastUndo(msg, undo) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span><button type="button" data-undo>Undo</button>';
    el.classList.add('show');
    undoFn = undo;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); undoFn = null; }, 5000);
  }
  $('#toast').addEventListener('click', function (e) {
    if (!e.target.closest('[data-undo]') || !undoFn) return;
    var f = undoFn; undoFn = null; f();
    $('#toast').classList.remove('show');
  });

