// Recomendações do LinkedIn: decodifica os dados ofuscados de js/data/recommendations.js,
// monta os cartões no carregamento e os apresenta em carrossel (troca automática com barra
// de progresso, botões anterior/próximo, pausa ao passar o mouse ou focar).
// Sem JavaScript a seção fica oculta, e nenhum nome de terceiro aparece no HTML.
(function (namespace) {
  'use strict';

  // Mesma chave de scripts/encode-recommendations.js.
  const KEY = 'MasterBareh::JMAD';

  function decode(encoded) {
    const binary = atob(encoded);
    const key = new TextEncoder().encode(KEY);
    const bytes = Uint8Array.from(binary, (char, index) => char.charCodeAt(0) ^ key[index % key.length]);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function element(documentRef, tag, className, text) {
    const node = documentRef.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function buildCard(documentRef, item, dictionary) {
    const card = element(documentRef, 'li', 'rec-card');
    const quote = element(documentRef, 'blockquote', 'rec-quote');
    quote.append(element(documentRef, 'p', '', item.quote));

    const author = element(documentRef, 'div', 'rec-author');
    const avatar = element(documentRef, 'span', 'rec-avatar', item.initials);
    avatar.setAttribute('aria-hidden', 'true');
    const person = element(documentRef, 'span', 'rec-person');
    const relation = element(documentRef, 'span', '', dictionary[item.relation] || '');
    relation.dataset.i18n = item.relation;
    const meta = element(documentRef, 'span', 'rec-meta');
    meta.append(relation, ` · ${item.year}`);
    person.append(element(documentRef, 'strong', '', item.name), element(documentRef, 'span', 'rec-role', item.role), meta);
    author.append(avatar, person);

    card.append(quote, author);
    return card;
  }

  function initRecommendations(documentRef = document) {
    const section = documentRef.querySelector('[data-recommendations]');
    const list = section && section.querySelector('[data-rec-list]');
    if (!list || !namespace.encodedRecommendations) return;

    let items;
    try {
      items = decode(namespace.encodedRecommendations);
    } catch {
      return; // Dados corrompidos: a seção continua oculta.
    }
    if (!Array.isArray(items) || !items.length) return;

    const translations = namespace.translations || {};
    const dictionary = translations[documentRef.documentElement.lang] || translations['pt-BR'] || {};
    const cards = items.map((item) => buildCard(documentRef, item, dictionary));
    list.append(...cards);
    section.hidden = false;

    initCarousel(section, cards);
  }

  function initCarousel(section, cards) {
    const controls = section.querySelector('[data-rec-controls]');
    const count = section.querySelector('[data-rec-count]');
    const progress = section.querySelector('[data-rec-progress]');
    const list = section.querySelector('[data-rec-list]');
    if (cards.length < 2 || !controls) return;

    // A troca automática só roda com o movimento ativo (controle "Movimento" do cabeçalho).
    const root = section.ownerDocument.documentElement;
    const motionEnabled = () => root.classList.contains('motion-ok');
    let current = 0;

    section.classList.add('is-carousel');
    controls.hidden = false;

    const restartProgress = () => {
      if (!progress) return;
      progress.classList.remove('is-running');
      void progress.offsetWidth; // reinicia a animação CSS
      if (motionEnabled()) progress.classList.add('is-running');
    };

    const show = (index, { announce = false } = {}) => {
      current = (index + cards.length) % cards.length;
      cards.forEach((card, cardIndex) => card.classList.toggle('is-active', cardIndex === current));
      if (count) count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      list.setAttribute('aria-live', announce ? 'polite' : 'off');
      restartProgress();
    };

    section.querySelector('[data-rec-prev]').addEventListener('click', () => show(current - 1, { announce: true }));
    section.querySelector('[data-rec-next]').addEventListener('click', () => show(current + 1, { announce: true }));

    // A barra de progresso é o relógio da troca automática: ao terminar, avança.
    if (progress) progress.addEventListener('animationend', () => show(current + 1));

    // Pausa ao passar o mouse, focar um controle ou quando a seção sai da tela.
    const setPaused = (paused) => section.classList.toggle('is-paused', paused);
    section.addEventListener('pointerenter', () => setPaused(true));
    section.addEventListener('pointerleave', () => setPaused(false));
    section.addEventListener('focusin', () => setPaused(true));
    section.addEventListener('focusout', (event) => {
      if (!section.contains(event.relatedTarget)) setPaused(false);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => section.classList.toggle('is-offscreen', !entry.isIntersecting)).observe(section);
    }

    section.ownerDocument.addEventListener('masterbareh:motion', restartProgress);
    show(0);
  }

  namespace.recommendations = { initRecommendations };
})(window.MasterBareh = window.MasterBareh || {});
