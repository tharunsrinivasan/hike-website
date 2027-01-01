(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-media]').forEach((media) => {
    const image = media.querySelector('img');
    if (!image || image.complete) return;
    media.classList.add('media-pending');
    const finish = () => media.classList.remove('media-pending');
    image.addEventListener('load', finish, { once: true });
    image.addEventListener('error', finish, { once: true });
  });

  const header = document.querySelector('.header');
  if (header) {
    let headerFrame = 0;
    const syncHeader = () => {
      headerFrame = 0;
      header.classList.toggle('is-scrolled', window.scrollY > 14);
    };
    window.addEventListener('scroll', () => {
      if (!headerFrame) headerFrame = requestAnimationFrame(syncHeader);
    }, { passive: true });
    syncHeader();
  }

  if ('IntersectionObserver' in window) {
    const revealTargets = [
      ...document.querySelectorAll('[data-reveal]'),
      ...document.querySelectorAll('.prose, .service-list details, .trail li, .business-types li, .principles article, .editorial-index a, .project, .portfolio-entry, .detail-block')
    ];

    if (!reducedMotion.matches && revealTargets.length) {
      const siblingIndex = new Map();
      const reveals = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          reveals.unobserve(target);
          target.classList.add('is-revealed');
        });
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0.04 });

      revealTargets.forEach((target) => {
        const parent = target.parentElement;
        const idx = siblingIndex.get(parent) ?? 0;
        siblingIndex.set(parent, idx + 1);
        const delay = Math.min(idx, 4) * 48;
        if (delay) target.style.setProperty('--reveal-delay', delay + 'ms');
        target.classList.add('reveal-ready');
        if (target.getBoundingClientRect().top < window.innerHeight * 0.92) {
          requestAnimationFrame(() => target.classList.add('is-revealed'));
        } else {
          reveals.observe(target);
        }
      });
    }

    const summit = document.querySelector('.summit');
    if (summit) {
      new IntersectionObserver(([entry]) => {
        summit.classList.toggle('in-view', entry.isIntersecting);
      }).observe(summit);
    }
  }

  const navigationSections = [...document.querySelectorAll('#main > section[id]')].flatMap((section) => {
    const link = document.querySelector('#main-nav a[href="#' + section.id + '"]');
    return link ? [{ section, link }] : [];
  });
  if (navigationSections.length) {
    let current;
    let frame = 0;
    function updateNavigation() {
      frame = 0;
      const threshold = window.innerHeight * .36;
      const next = [...navigationSections].reverse().find(({ section }) => section.getBoundingClientRect().top <= threshold)?.link;
      if (next === current) return;
      current?.removeAttribute('aria-current');
      next?.setAttribute('aria-current', 'location');
      current = next;
    }
    window.addEventListener('scroll', () => {
      if (!frame) frame = requestAnimationFrame(updateNavigation);
    }, { passive: true });
    window.addEventListener('resize', updateNavigation);
    updateNavigation();
  }

  document.querySelectorAll('.cylinder-card, .portfolio-media').forEach((media) => {
    media.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || reducedMotion.matches) return;
      const bounds = media.getBoundingClientRect();
      media.style.setProperty('--light-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%');
      media.style.setProperty('--light-y', ((event.clientY - bounds.top) / bounds.height * 100) + '%');
    });
  });
})();
