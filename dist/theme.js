(() => {
  const root = document.documentElement;
  root.dataset.theme = 'dark';
  root.dataset.appearance = 'dark';
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = '#111827';
})();
