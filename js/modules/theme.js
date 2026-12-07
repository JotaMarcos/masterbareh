// Tema visual: "system" segue prefers-color-scheme; "light" e "dark" são explícitos.
// As cores do meta theme-color espelham --bg de css/tokens.css e css/themes.css.
(function (namespace) {
  'use strict';

  const THEMES = ['system', 'light', 'dark'];
  const DEFAULT_THEME = 'system';
  const THEME_COLORS = { dark: '#07151f', light: '#f2f5f4' };
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function resolveTheme(theme) {
    return THEMES.includes(theme) ? theme : DEFAULT_THEME;
  }

  function effectiveTheme(theme) {
    if (theme !== 'system') return theme;
    return darkQuery.matches ? 'dark' : 'light';
  }

  function applyTheme(theme, documentRef = document) {
    const selected = resolveTheme(theme);
    documentRef.documentElement.dataset.theme = selected;

    const metaTheme = documentRef.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = THEME_COLORS[effectiveTheme(selected)];

    return selected;
  }

  function onSystemThemeChange(callback) {
    darkQuery.addEventListener?.('change', callback);
  }

  namespace.theme = { THEMES, DEFAULT_THEME, resolveTheme, applyTheme, onSystemThemeChange };
})(window.MasterBareh = window.MasterBareh || {});
