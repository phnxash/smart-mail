  // ---------- Helpers ----------
  // Formatting helpers live in app/format.js (a module of its own, with its own tests).
  var F = window.SMFormat;
  var esc = F.esc, timeAgo = F.timeAgo, ago = F.ago, timeLeft = F.timeLeft, fullDate = F.fullDate, dayStart = F.dayStart,
    cleanDay = F.cleanDay, clockTime = F.clockTime, whenText = F.whenText, inDays = F.inDays, fileSize = F.fileSize;
  function $(sel) { return document.querySelector(sel); }

  var toastTimer;
  function emails(n) { return n + (n === 1 ? ' email' : ' emails'); }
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

