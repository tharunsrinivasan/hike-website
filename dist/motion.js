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

  if ('IntersectionObserver' in window) {
    const reveals = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        reveals.unobserve(target);
        if (!reducedMotion.matches) {
          target.animate([
            { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(13px)' },
            { clipPath: 'inset(0 0 -10% 0)', transform: 'translateY(0)' }
          ], { duration: 670, easing: 'cubic-bezier(.22,.8,.22,1)' });
        }
      });
    }, { threshold: .1 });
    document.querySelectorAll('[data-reveal]').forEach((target) => reveals.observe(target));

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
