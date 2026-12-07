// Movimento decorativo: parallax do hero e dos retratos, fundo ambiente que acompanha
// a rolagem e entrada suave dos blocos de conteúdo. Só escreve variáveis CSS; o CSS
// decide as transformações, e tudo fica desligado com prefers-reduced-motion.
(function (namespace) {
  'use strict';

  const REVEAL_SELECTOR = [
    '.signal-inner > div',
    '.section-heading',
    '.project-card',
    '.projects-footer',
    '.method-step',
    '.method-quote',
    '.about-intro > :not(.about-portrait)',
    '.about-portrait',
    '.about-content > *',
    '.expertise-title',
    '.expertise-row',
    '.contributions-heading',
    '.contribution-row',
    '.contact-intro',
    '.contact-links a',
  ].join(',');

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  // Preferência de movimento: "system" segue o sistema operacional (prefers-reduced-motion),
  // "on" ativa mesmo quando o sistema pede menos animação, "off" deixa a página estática.
  const MOTION_MODES = ['system', 'on', 'off'];
  // Padrão do site: movimento ativado (o visitante pode escolher Sistema ou Reduzido).
  const DEFAULT_MOTION = 'on';
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;
  let currentMode = DEFAULT_MOTION;

  function resolveMotion(mode) {
    return MOTION_MODES.includes(mode) ? mode : DEFAULT_MOTION;
  }

  function isMotionEnabled(mode = currentMode) {
    return mode === 'on' || (mode === 'system' && !reduceQuery.matches);
  }

  function start(documentRef) {
    if (started) return;
    started = true;
    initScrollParallax(documentRef);
    initPointerParallax(documentRef);
    initTilt(documentRef);
    initSpotlight(documentRef);
    initReveal(documentRef);
  }

  // Aplica o modo e devolve o valor normalizado. As animações CSS obedecem a data-motion
  // (ver accessibility.css); parallax, inclinação e revelação dependem da classe .motion-ok.
  function applyMotion(mode, documentRef = document) {
    const root = documentRef.documentElement;
    currentMode = resolveMotion(mode);
    root.dataset.motion = currentMode;
    const enabled = isMotionEnabled();
    root.classList.toggle('motion-ok', enabled);
    if (enabled) start(documentRef);
    documentRef.dispatchEvent(new CustomEvent('masterbareh:motion', { detail: { enabled } }));
    return currentMode;
  }

  function initMotion(mode, documentRef = document) {
    reduceQuery.addEventListener?.('change', () => {
      if (currentMode === 'system') applyMotion('system', documentRef);
    });
    return applyMotion(mode, documentRef);
  }

  function initScrollParallax(documentRef) {
    const hero = documentRef.querySelector('[data-hero]');
    const ambient = documentRef.querySelector('[data-ambient]');
    const layers = [...documentRef.querySelectorAll('[data-parallax]')];
    const visible = new Set(layers);

    if ('IntersectionObserver' in window && layers.length) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
      }, { rootMargin: '120px 0px' });
      layers.forEach((layer) => observer.observe(layer));
    }

    let ticking = false;
    const update = () => {
      ticking = false;
      const scrollY = window.scrollY;
      const viewport = window.innerHeight;

      if (ambient) {
        ambient.style.setProperty('--ambient-y', scrollY.toFixed(1));
        ambient.style.setProperty('--ambient-shift', ((scrollY * 0.25) % 32).toFixed(2));
      }

      if (hero) {
        const rect = hero.getBoundingClientRect();
        if (rect.bottom > 0) hero.style.setProperty('--hero-scroll', clamp(-rect.top, 0, rect.height).toFixed(1));
      }

      // -1 quando o elemento entra por baixo, 0 no centro da tela, 1 quando sai por cima.
      visible.forEach((layer) => {
        const rect = layer.getBoundingClientRect();
        const progress = (viewport / 2 - (rect.top + rect.height / 2)) / (viewport / 2 + rect.height / 2);
        layer.style.setProperty('--parallax', clamp(progress, -1, 1).toFixed(3));
      });
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }

  // Inclinação sutil das camadas do hero conforme o ponteiro, só em dispositivos com mouse.
  function initPointerParallax(documentRef) {
    const hero = documentRef.querySelector('[data-hero]');
    if (!hero || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;

    const step = () => {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      hero.style.setProperty('--mx', current.x.toFixed(4));
      hero.style.setProperty('--my', current.y.toFixed(4));
      const settled = Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onMove = (event) => {
      const rect = hero.getBoundingClientRect();
      target.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      target.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      kick();
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };

    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerleave', onLeave);

    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
      hero.style.removeProperty('--mx');
      hero.style.removeProperty('--my');
    };
  }

  const hasFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Inclinação 3D de elementos [data-tilt] (retrato do "Sobre mim") conforme o ponteiro.
  function initTilt(documentRef) {
    if (!hasFinePointer()) return;
    documentRef.querySelectorAll('[data-tilt]').forEach((element) => {
      element.addEventListener('pointermove', (event) => {
        const rect = element.getBoundingClientRect();
        element.style.setProperty('--tilt-x', (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
        element.style.setProperty('--tilt-y', (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
      }, { passive: true });
      element.addEventListener('pointerleave', () => {
        element.style.setProperty('--tilt-x', '0');
        element.style.setProperty('--tilt-y', '0');
      });
    });
  }

  // Luz que acompanha o ponteiro dentro dos cartões de projeto.
  function initSpotlight(documentRef) {
    if (!hasFinePointer()) return;
    documentRef.querySelectorAll('.project-card').forEach((card) => {
      const light = documentRef.createElement('span');
      light.className = 'spotlight';
      light.setAttribute('aria-hidden', 'true');
      card.prepend(light);
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${(event.clientX - rect.left).toFixed(0)}px`);
        card.style.setProperty('--spot-y', `${(event.clientY - rect.top).toFixed(0)}px`);
      }, { passive: true });
    });
  }

  // Revela os blocos ao entrarem na tela. Depois da animação as classes saem,
  // para não interferir nos efeitos de hover que também usam transform.
  function initReveal(documentRef) {
    if (!('IntersectionObserver' in window)) return;
    const items = [...documentRef.querySelectorAll(REVEAL_SELECTOR)];

    const finish = (item) => {
      item.classList.remove('reveal', 'is-revealed');
      item.style.removeProperty('--reveal-delay');
    };

    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const item = entry.target;
        observer.unobserve(item);
        item.style.setProperty('--reveal-delay', `${Math.min(order++, 5) * 70}ms`);
        item.classList.add('is-revealed');
        const onEnd = (event) => {
          if (event.target !== item || event.propertyName !== 'opacity') return;
          item.removeEventListener('transitionend', onEnd);
          finish(item);
        };
        item.addEventListener('transitionend', onEnd);
        setTimeout(() => finish(item), 1800);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach((item) => {
      item.classList.add('reveal');
      observer.observe(item);
    });
  }

  namespace.motion = { initMotion, applyMotion, isMotionEnabled };
})(window.MasterBareh = window.MasterBareh || {});
