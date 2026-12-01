(() => {
  const root = document.documentElement;
  root.dataset.theme = 'dark';
  root.dataset.appearance = 'dark';
  document.querySelector('meta[name="theme-color"]').content = '#111827';
})();
