// Comportamentos do cabeçalho fixo: altura exposta ao CSS (para o scroll-padding),
// sombra ao rolar, barra de progresso de leitura e destaque da seção visível no menu.
(function (namespace) {
  'use strict';

  function initHeader(documentRef = document) {
    const header = documentRef.querySelector('[data-site-header]');
    if (!header) return;
    const root = documentRef.documentElement;

    const syncHeight = () => root.style.setProperty('--header-height', `${header.offsetHeight}px`);
    if ('ResizeObserver' in window) new ResizeObserver(syncHeight).observe(header);
    syncHeight();

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const max = root.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        header.style.setProperty('--scroll-progress', progress.toFixed(4));
        header.classList.toggle('is-scrolled', window.scrollY > 8);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    initScrollSpy(header, documentRef);
  }

  function initScrollSpy(header, documentRef) {
    if (!('IntersectionObserver' in window)) return;
    const links = [...header.querySelectorAll('.main-nav a[href^="#"]')];
    const sections = links
      .map((link) => documentRef.getElementById(link.hash.slice(1)))
      .filter(Boolean);
    if (!sections.length) return;

    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting));
        const current = sections.find((section) => visible.get(section.id));
        links.forEach((link) => {
          if (current && link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
  }

  function syncCurrentYear(documentRef = document) {
    const year = String(new Date().getFullYear());
    documentRef.querySelectorAll('[data-current-year]').forEach((element) => {
      element.textContent = year;
    });
  }

  namespace.header = { initHeader, syncCurrentYear };
})(window.MasterBareh = window.MasterBareh || {});
