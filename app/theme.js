// Set the theme before the page paints, so there is no flash.
// sm-theme: 'paper' (Warm Paper, default), 'slate' (Slate Light), 'quiet' (Quiet Dark) or 'auto'.
(function () {
  // Test mode keeps its settings in this tab only (tester.js, which loads after this file).
  var test = /^#tester\b/.test(location.hash) || sessionStorage.getItem('sm-tester') === '1';
  var saved = (test ? sessionStorage : localStorage).getItem('sm-theme') || 'paper';
  if (saved === 'light') saved = 'paper';
  if (saved === 'system') saved = 'auto';
  if (saved === 'dark') saved = 'quiet';
  var palette = saved === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'quiet' : 'paper') : saved;
  if (['paper', 'slate', 'quiet'].indexOf(palette) === -1) palette = 'paper';
  document.documentElement.dataset.palette = palette;
  document.documentElement.dataset.theme = palette === 'quiet' ? 'dark' : 'light';
})();
