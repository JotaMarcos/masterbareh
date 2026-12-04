// Ponto de entrada: liga os seletores de idioma e tema às preferências salvas.
// Scripts clássicos com defer (e não módulos ES) para que a página funcione
// também aberta direto do disco (file://), sem servidor.
(function (namespace) {
  'use strict';

  const { applyLanguage, DEFAULT_LANGUAGE } = namespace.i18n;
  const { applyTheme, onSystemThemeChange } = namespace.theme;
  const { readPreference, savePreference } = namespace.storage;
  const { initHeader, syncCurrentYear } = namespace.header;

  const languageSelect = document.getElementById('language-select');
  const themeSelect = document.getElementById('theme-select');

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

  onSystemThemeChange(() => {
    if (themeSelect.value === 'system') setTheme('system');
  });

  setLanguage(readPreference('language') ?? DEFAULT_LANGUAGE);
  setTheme(readPreference('theme'));
  initHeader();
  syncCurrentYear();
})(window.MasterBareh = window.MasterBareh || {});
