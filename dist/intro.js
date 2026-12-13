(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playOnEntry = !location.hash || location.hash === '#top';

  if (playOnEntry) root.classList.add('intro-active');

  document.addEventListener('DOMContentLoaded', async () => {
    const intro = document.querySelector('#site-intro');
    const strip = intro?.querySelector('.intro-strip');
    const track = intro?.querySelector('.intro-track');
    const loadingStatus = intro?.querySelector('.intro-status');
    const hero = document.querySelector('.hero');
    const header = document.querySelector('.header');
    if (!intro || !strip || !track || !hero || !header) {
      root.classList.remove('intro-active');
      return;
    }
    const page = document.querySelectorAll('.header, #main, .footer, .skip');
    let driftFrame = 0;

    function sizeArtwork() {
      const height = hero.getBoundingClientRect().bottom - document.body.getBoundingClientRect().top;
      intro.style.setProperty('--opening-height', Math.ceil(height) + 'px');
    }

    function updateDrift() {
      driftFrame = 0;
      const distance = reducedMotion.matches ? 0 : Math.min(window.scrollY, hero.offsetHeight) * .48;
      intro.style.setProperty('--opening-drift', -distance + 'px');
    }

    async function waitForMotion(element) {
      const animations = element.getAnimations?.() ?? [];
      await Promise.allSettled(animations.map((animation) => animation.finished));
    }

    root.classList.add('intro-enabled');
    sizeArtwork();
    if ('ResizeObserver' in window) {
      const openingObserver = new ResizeObserver(sizeArtwork);
      openingObserver.observe(hero);
      openingObserver.observe(header);
    } else {
      window.addEventListener('resize', sizeArtwork);
    }

    if (playOnEntry) {
      page.forEach((element) => { element.inert = true; });
      root.classList.add(reducedMotion.matches ? 'intro-static' : 'intro-playing');

      const imagesReady = Promise.allSettled(
        [...document.querySelectorAll('.intro-logo, .hero-photo')].map((image) => image.decode?.())
      );
      let timer;
      const deadline = new Promise((resolve) => { timer = window.setTimeout(resolve, 800); });
      await Promise.all([Promise.race([imagesReady, deadline]), waitForMotion(strip)]);
      window.clearTimeout(timer);
      if (reducedMotion.matches) {
        root.classList.add('intro-static');
        root.classList.remove('intro-playing');
      }
      root.classList.add('intro-landing');
      await waitForMotion(track);
      page.forEach((element) => { element.inert = false; });
      root.classList.remove('intro-active');
    } else {
      root.classList.add('intro-static', 'intro-landing');
    }

    loadingStatus.hidden = true;
    updateDrift();
    window.addEventListener('scroll', () => {
      if (!driftFrame) driftFrame = requestAnimationFrame(updateDrift);
    }, { passive: true });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches && root.classList.contains('intro-playing')) {
        root.classList.add('intro-static');
        root.classList.remove('intro-playing');
      }
      updateDrift();
    });
  }, { once: true });
})();
