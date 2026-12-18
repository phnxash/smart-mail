// Set the theme before the page paints, so there is no flash.
(function () {
  var saved = localStorage.getItem('sm-theme') || 'system';
  var dark = saved === 'dark' || (saved === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
