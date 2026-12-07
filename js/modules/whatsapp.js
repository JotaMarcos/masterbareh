// Contato por WhatsApp: ao clicar em qualquer link [data-whatsapp], mostra uma janela de
// boas-vindas e só então abre a conversa em nova janela/guia, já com uma mensagem inicial
// no idioma ativo. Sem JavaScript (ou sem suporte a <dialog>), os links levam direto ao wa.me.
(function (namespace) {
  'use strict';

  const WHATSAPP_NUMBER = '5592991766216';

  // Celular/tablet: wa.me abre o aplicativo do WhatsApp instalado no aparelho.
  // Computador: abre o WhatsApp Web em uma nova guia, onde o visitante conecta a conta.
  function isMobileDevice() {
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
      return navigator.userAgentData.mobile;
    }
    return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function whatsappUrl(documentRef) {
    const translations = namespace.translations || {};
    const dictionary = translations[documentRef.documentElement.lang] || translations['pt-BR'] || {};
    const text = dictionary.waPrefill ? encodeURIComponent(dictionary.waPrefill) : '';
    if (isMobileDevice()) return `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${text}` : ''}`;
    return `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}${text ? `&text=${text}` : ''}`;
  }

  function initWhatsApp(documentRef = document) {
    const dialog = documentRef.querySelector('[data-whatsapp-dialog]');
    const links = documentRef.querySelectorAll('[data-whatsapp]');
    if (!links.length) return;

    // Mesmo sem a janela, o link passa a levar a mensagem inicial preenchida.
    const syncLinks = () => {
      const url = whatsappUrl(documentRef);
      links.forEach((link) => link.setAttribute('href', url));
      return url;
    };

    if (!dialog || typeof dialog.showModal !== 'function') {
      links.forEach((link) => link.addEventListener('click', syncLinks));
      return;
    }

    const continueLink = dialog.querySelector('[data-whatsapp-continue]');
    let opener = null;

    const close = () => {
      if (dialog.open) dialog.close();
    };

    links.forEach((link) => {
      link.addEventListener('click', (event) => {
        // Ctrl/Cmd+clique ou clique do meio: respeita a intenção de abrir direto em nova aba.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          syncLinks();
          return;
        }
        event.preventDefault();
        opener = link;
        continueLink.setAttribute('href', syncLinks());
        dialog.showModal();
        continueLink.focus();
      });
    });

    dialog.querySelectorAll('[data-whatsapp-close]').forEach((button) => button.addEventListener('click', close));
    continueLink.addEventListener('click', () => setTimeout(close, 150));

    // Clique no fundo escurecido (fora do cartão) fecha a janela.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });

    dialog.addEventListener('close', () => {
      if (opener && typeof opener.focus === 'function') opener.focus();
      opener = null;
    });
  }

  namespace.whatsapp = { initWhatsApp };
})(window.MasterBareh = window.MasterBareh || {});
