(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(any-pointer: fine)');
  const hero = document.querySelector('.hero-image');
  const photo = hero?.querySelector('.hero-photo');
  const reveal = hero?.querySelector('canvas');
  const brush = reveal?.getContext('2d');

  if (hero && photo && reveal && brush) {
    const colorLayer = document.createElement('canvas');
    const color = colorLayer.getContext('2d');
    const droplets = Array.from({ length: 6 }, () => ({ x: 0, y: 0 }));
    const pointer = { x: 0, y: 0 };
    let inside = false;
    let opacity = 0;
    let frame = 0;
    let ratio = 1;

    function paintColorLayer() {
      if (!photo.naturalWidth) return;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      reveal.width = colorLayer.width = Math.max(1, Math.round(hero.clientWidth * ratio));
      reveal.height = colorLayer.height = Math.max(1, Math.round(hero.clientHeight * ratio));
      const scale = Math.max(colorLayer.width / photo.naturalWidth, colorLayer.height / photo.naturalHeight);
      const width = photo.naturalWidth * scale;
      const height = photo.naturalHeight * scale;
      color.drawImage(photo, (colorLayer.width - width) * .59, (colorLayer.height - height) * .5, width, height);
      color.globalCompositeOperation = 'multiply';
      const tint = color.createLinearGradient(0, colorLayer.height, colorLayer.width, 0);
      tint.addColorStop(0, '#243e8c');
      tint.addColorStop(.52, '#8295c1');
      tint.addColorStop(1, '#e7bb58');
      color.fillStyle = tint;
      color.fillRect(0, 0, colorLayer.width, colorLayer.height);
      color.globalCompositeOperation = 'source-over';
      color.fillStyle = 'rgb(231 187 88 / .13)';
      color.fillRect(0, 0, colorLayer.width, colorLayer.height);
      if (inside) scheduleReveal();
    }

    function scheduleReveal() {
      if (!frame) frame = requestAnimationFrame(drawReveal);
    }

    function drawReveal() {
      frame = 0;
      const targetOpacity = inside ? 1 : 0;
      opacity = motion.matches ? targetOpacity : opacity + (targetOpacity - opacity) * .2;
      brush.clearRect(0, 0, reveal.width, reveal.height);
      if (!inside && opacity < .015) {
        opacity = 0;
        reveal.hidden = true;
        return;
      }
      reveal.hidden = false;
      const radius = Math.min(135, hero.clientWidth * .265) * ratio;
      let target = pointer;
      droplets.forEach((drop, index) => {
        drop.x += (target.x - drop.x) * (.55 - index * .035);
        drop.y += (target.y - drop.y) * (.55 - index * .035);
        target = drop;
        const x = drop.x * ratio;
        const y = drop.y * ratio;
        const size = radius * (1 - .135 * index) * (.63 + opacity * .37);
        const edge = brush.createRadialGradient(x, y, size * .67, x, y, size);
        edge.addColorStop(0, 'black');
        edge.addColorStop(1, 'transparent');
        brush.fillStyle = edge;
        brush.globalAlpha = opacity * (1 - index * .105);
        brush.fillRect(x - size, y - size, size * 2, size * 2);
      });
      brush.globalAlpha = 1;
      brush.globalCompositeOperation = 'source-in';
      brush.drawImage(colorLayer, 0, 0);
      brush.globalCompositeOperation = 'source-over';
      if (!motion.matches && (!inside || opacity < .99 || droplets.some((drop) =>
        Math.hypot(drop.x - pointer.x, drop.y - pointer.y) > .75))) {
        scheduleReveal();
      }
    }

    photo.addEventListener('load', paintColorLayer);
    if (photo.complete && photo.naturalWidth) paintColorLayer();
    new ResizeObserver(paintColorLayer).observe(hero);
    hero.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !finePointer.matches || motion.matches || !photo.naturalWidth) return;
      const bounds = hero.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
      if (!inside && !opacity) droplets.forEach((drop) => Object.assign(drop, pointer));
      inside = true;
      scheduleReveal();
    });
    hero.addEventListener('pointerleave', () => {
      inside = false;
      if (opacity) scheduleReveal();
    });
    motion.addEventListener('change', () => {
      if (!motion.matches) return;
      inside = false;
      scheduleReveal();
    });
  }

  const flight = document.querySelector('.flythrough');
  const windowFrame = flight?.querySelector('.fly-sticky');
  const camera = flight?.querySelector('.fly-camera');
  const planes = flight ? [...flight.querySelectorAll('.fly-plane')] : [];
  if (hero && flight && windowFrame && camera && planes.length) {
  let flightFrame = 0;
  let lastProgress = -1;
  let lastHeroRise = 0;
  const clamp = (value) => Math.min(1, Math.max(0, value));

  function renderFlight() {
    flightFrame = 0;
    if (motion.matches) return;
    const heroBounds = hero.getBoundingClientRect();
    const heroRise = Math.round(clamp(-heroBounds.top / Math.max(1, heroBounds.height)) * 36);
    if (heroRise !== lastHeroRise) {
      hero.style.setProperty('--hero-rise', -heroRise + 'px');
      lastHeroRise = heroRise;
    }
    const bounds = flight.getBoundingClientRect();
    const progress = clamp(-bounds.top / Math.max(1, bounds.height - windowFrame.offsetHeight)) * 2;
    if (progress === lastProgress) return;
    lastProgress = progress;
    const bank = Math.sin(progress * Math.PI) * 5;
    camera.style.transform = 'rotateY(' + bank + 'deg)';
    planes.forEach((plane, index) => {
      const distance = progress - index;
      const x = -distance * (index % 2 ? -45 : 55);
      const depth = Math.max(-580, Math.min(350, distance * 300));
      const y = -distance * 46;
      plane.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, ' + depth + 'px) scale(1.22)';
      const arrival = index === 0 ? 1 : clamp((distance + .68) / .68);
      const departure = index === planes.length - 1 ? 1 : clamp((.9 - distance) / .67);
      plane.style.opacity = arrival * departure;
    });
  }

  function scheduleFlight() {
    if (!flightFrame && !motion.matches) flightFrame = requestAnimationFrame(renderFlight);
  }

  function useMotionPreference() {
    flight.classList.toggle('fly-static', motion.matches);
    if (!motion.matches) {
      scheduleFlight();
      return;
    }
    camera.style.transform = '';
    hero.style.removeProperty('--hero-rise');
    lastHeroRise = 0;
    lastProgress = -1;
    planes.forEach((plane, index) => {
      plane.style.transform = '';
      plane.style.opacity = index === 0 ? 1 : 0;
    });
  }

  flight.classList.add('fly-ready');
  useMotionPreference();
  window.addEventListener('scroll', scheduleFlight, { passive: true });
  window.addEventListener('resize', scheduleFlight);
  motion.addEventListener('change', useMotionPreference);
  }

  const carousel = document.querySelector('.cylinder');
  const ring = carousel?.querySelector('.cylinder-ring');
  const cards = ring ? [...ring.querySelectorAll('.cylinder-card')] : [];
  const viewport = carousel?.querySelector('.cylinder-viewport');
  const position = carousel?.querySelector('.cylinder-position');
  if (carousel && ring && viewport && cards.length) {
  const step = 360 / cards.length;
  let turn = 0;
  let swipe;

  cards.forEach((card, index) => {
    card.style.setProperty('--card-angle', index * step + 'deg');
    const panel = document.createElement('div');
    panel.className = 'cylinder-panel';
    panel.setAttribute('aria-hidden', 'true');
    panel.style.setProperty('--card-angle', (index + .5) * step + 'deg');
    const cloned = cards[(index + 1) % cards.length].querySelector('img').cloneNode();
    cloned.loading = 'eager';
    panel.append(cloned);
    ring.append(panel);
  });

  function rotate(amount) {
    if (ring.contains(document.activeElement) && amount) {
      carousel.querySelector('[data-rotate="' + amount + '"]')?.focus({ preventScroll: true });
    }
    turn += amount;
    const index = ((turn % cards.length) + cards.length) % cards.length;
    ring.style.setProperty('--ring-angle', -turn * step + 'deg');
    cards.forEach((card, cardIndex) => {
      card.inert = cardIndex !== index;
    });
    if (position) position.textContent = (index + 1) + ' / ' + cards.length;
  }

  carousel.querySelectorAll('[data-rotate]').forEach((button) => {
    button.addEventListener('click', () => rotate(Number(button.dataset.rotate)));
  });
  if (cards.length > 1) {
    carousel.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      rotate(event.key === 'ArrowLeft' ? -1 : 1);
    });
  }
  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') swipe = { x: event.clientX, y: event.clientY };
  });
  viewport.addEventListener('pointercancel', () => { swipe = undefined; });
  viewport.addEventListener('pointerup', (event) => {
    if (!swipe) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.35) rotate(x > 0 ? -1 : 1);
  });

  rotate(0);
  carousel.hidden = false;
  carousel.previousElementSibling.hidden = true;
  }
})();
