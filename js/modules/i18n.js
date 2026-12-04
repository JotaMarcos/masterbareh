// Internacionalização: aplica o dicionário do idioma aos elementos marcados com
// data-i18n (texto), data-i18n-aria (aria-label) e data-i18n-alt (alt).
// Os dicionários são registrados pelos arquivos de js/i18n/, carregados antes deste.
(function (namespace) {
  'use strict';

  const DEFAULT_LANGUAGE = 'pt-BR';
  const translations = namespace.translations || {};
  const SUPPORTED_LANGUAGES = Object.keys(translations);

  const ATTRIBUTE_BINDINGS = [
    { selector: '[data-i18n-aria]', datasetKey: 'i18nAria', attribute: 'aria-label' },
    { selector: '[data-i18n-alt]', datasetKey: 'i18nAlt', attribute: 'alt' },
  ];

  function resolveLanguage(language) {
    return SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;
  }

  function applyLanguage(language, documentRef = document) {
    const selected = resolveLanguage(language);
    const dictionary = translations[selected];

    documentRef.documentElement.lang = selected;
    documentRef.title = dictionary.metaTitle;

    const description = documentRef.querySelector('meta[name="description"]');
    if (description) description.content = dictionary.metaDescription;

    documentRef.querySelectorAll('[data-i18n]').forEach((element) => {
      const value = dictionary[element.dataset.i18n];
      if (typeof value === 'string') element.textContent = value;
    });

    ATTRIBUTE_BINDINGS.forEach(({ selector, datasetKey, attribute }) => {
      documentRef.querySelectorAll(selector).forEach((element) => {
        const value = dictionary[element.dataset[datasetKey]];
        if (typeof value === 'string') element.setAttribute(attribute, value);
      });
    });

    return selected;
  }

  namespace.i18n = { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, resolveLanguage, applyLanguage };
})(window.MasterBareh = window.MasterBareh || {});
