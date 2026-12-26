  // ---------- Theme ----------
  var THEMES = ['paper', 'slate', 'quiet'];
  var THEME_NAME = { paper: 'Warm Paper', slate: 'Slate Light', quiet: 'Quiet Dark', auto: 'Auto' };
  var themeMode = (function (t) { return t === 'light' ? 'paper' : t === 'dark' ? 'quiet' : t === 'system' ? 'auto' : t; })(localStorage.getItem('sm-theme') || 'paper');
  if (!THEME_NAME[themeMode]) themeMode = 'paper';
  var darkQuery = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    var palette = themeMode === 'auto' ? (darkQuery.matches ? 'quiet' : 'paper') : themeMode;
    document.documentElement.dataset.palette = palette;
    document.documentElement.dataset.theme = palette === 'quiet' ? 'dark' : 'light';
    var bg = { paper: '#F8F5F0', slate: '#F2F4F7', quiet: '#141312' }[palette];
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) { meta.setAttribute('content', bg); });
  }
  function setTheme(mode) {
    if (!THEME_NAME[mode]) return;
    themeMode = mode;
    localStorage.setItem('sm-theme', mode);
    var root = document.documentElement;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('theme-fade'); setTimeout(function () { root.classList.remove('theme-fade'); }, 300); }
    applyTheme();
    renderFoot();
  }
  // Mail list density (review 7): Comfortable (default) or Compact. Kept on this device, like the theme.
  var density = localStorage.getItem('sm-density') === 'compact' ? 'compact' : 'comfortable';
  function applyDensity() { document.documentElement.dataset.density = density; }
  applyDensity();
  darkQuery.addEventListener('change', applyTheme);

