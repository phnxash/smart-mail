  // ---------- Helpers ----------
  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }

  function timeAgo(iso) {
    var diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h';
    if (diff < 7 * 86400) return Math.floor(diff / 86400) + 'd';
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function timeLeft(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (ms <= 0) return { text: 'Passed', cls: '' };
    var h = ms / 3600e3;
    if (h < 24) return { text: Math.max(1, Math.round(h)) + 'h left', cls: 'urgent' };
    var d = Math.round(h / 24);
    return { text: d + (d === 1 ? ' day left' : ' days left'), cls: d <= 3 ? 'soon' : '' };
  }
  function fullDate(iso) {
    return new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  }

  var toastTimer;
  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 2200);
  }

  // ---------- Data (saved in this browser) ----------
  var store = {
    get: function (key, fallback) {
      try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set: function (key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  };

  var mail = [];
  var otpData = null; // latest OTP (never stored on disk)
  var corrections = store.get('sm-corrections', {});
  var activity = store.get('sm-activity', []);

