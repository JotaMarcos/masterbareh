import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    // Scripts clássicos de navegador (carregados com defer, sem módulos ES).
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: globals.browser,
    },
  },
  {
    files: ['scripts/**/*.js', '*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
  },
];
