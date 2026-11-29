(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'hike-theme';
  const supported = ['system', 'light', 'dark'];
  const labels = { system: 'System', light: 'Light', dark: 'Dark' };
  let preference = 'system';
  let control;
  let transition;

  function appearance() {
    return preference === 'dark' || (preference === 'system' && system.matches) ? 'dark' : 'light';
  }

  function applyTheme() {
    const active = appearance();
    root.dataset.theme = preference;
    root.dataset.appearance = active;
    document.querySelector('meta[name="theme-color"]').content = active === 'dark' ? '#171813' : '#f5f3ed';
    if (!control) return;
    control.querySelector('summary').setAttribute('aria-label', 'Theme: ' + labels[preference]);
    control.querySelectorAll('[data-theme-choice]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === preference));
    });
  }

  function switchTheme() {
    transition?.skipTransition();
    if (!document.startViewTransition || reducedMotion.matches || root.dataset.appearance === appearance() ||
      root.classList.contains('intro-active')) {
      applyTheme();
      return;
    }
    transition = document.startViewTransition(applyTheme);
    transition.ready.catch(() => {});
  }

  try {
    const saved = localStorage.getItem(key);
    if (supported.includes(saved)) preference = saved;
  } catch {
    // Use the system appearance when storage is disabled.
  }
  applyTheme();
  system.addEventListener('change', switchTheme);
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    preference = supported.includes(event.newValue) ? event.newValue : 'system';
    switchTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    control = document.querySelector('.theme-control');
    if (!control) return;
    const summary = control.querySelector('summary');
    applyTheme();
    control.hidden = false;
    control.addEventListener('toggle', () => {
      summary.setAttribute('aria-expanded', String(control.open));
    });
    control.addEventListener('click', (event) => {
      const choice = event.target.closest('[data-theme-choice]');
      if (!choice) return;
      preference = choice.dataset.themeChoice;
      try {
        localStorage.setItem(key, preference);
      } catch {
        // The preference still applies to this page.
      }
      control.open = false;
      summary.focus({ preventScroll: true });
      switchTheme();
    });
    control.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && control.open) {
        event.preventDefault();
        event.stopPropagation();
        control.open = false;
        summary.focus({ preventScroll: true });
      }
    });
    document.addEventListener('pointerdown', (event) => {
      if (control.open && !control.contains(event.target)) control.open = false;
    });
  }, { once: true });
})();
