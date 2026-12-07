// Ponto de entrada: liga os seletores de tema, idioma e movimento às preferências salvas.
// Scripts clássicos com defer (e não módulos ES) para que a página funcione
// também aberta direto do disco (file://), sem servidor.
(function (namespace) {
  'use strict';

  const { applyLanguage, DEFAULT_LANGUAGE } = namespace.i18n;
  const { applyTheme, onSystemThemeChange } = namespace.theme;
  const { readPreference, savePreference } = namespace.storage;
  const { initHeader, syncCurrentYear } = namespace.header;
  const { initMotion, applyMotion } = namespace.motion;
  const { initNetwork } = namespace.network;
  const { initWhatsApp } = namespace.whatsapp;
  const { initRecommendations } = namespace.recommendations;

  const languageSelect = document.getElementById('language-select');
  const themeSelect = document.getElementById('theme-select');
  const motionSelect = document.getElementById('motion-select');

  function setLanguage(language) {
    languageSelect.value = applyLanguage(language);
  }

  function setTheme(theme) {
    themeSelect.value = applyTheme(theme);
  }

  languageSelect.addEventListener('change', () => {
    setLanguage(languageSelect.value);
    savePreference('language', languageSelect.value);
  });

  themeSelect.addEventListener('change', () => {
    setTheme(themeSelect.value);
    savePreference('theme', themeSelect.value);
  });

  motionSelect.addEventListener('change', () => {
    motionSelect.value = applyMotion(motionSelect.value);
    savePreference('motion', motionSelect.value);
  });

  onSystemThemeChange(() => {
    if (themeSelect.value === 'system') setTheme('system');
  });

  // O movimento vem primeiro: o carrossel de recomendações e o fundo consultam o modo ativo.
  motionSelect.value = initMotion(readPreference('motion'));
  // As recomendações são montadas antes de aplicar o idioma, para receberem a tradução.
  initRecommendations();
  setLanguage(readPreference('language') ?? DEFAULT_LANGUAGE);
  setTheme(readPreference('theme'));
  initHeader();
  initNetwork();
  initWhatsApp();
  syncCurrentYear();
})(window.MasterBareh = window.MasterBareh || {});
