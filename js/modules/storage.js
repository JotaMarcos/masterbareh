// Acesso tolerante a falhas ao localStorage: preferências são opcionais
// (modo privado, cookies bloqueados ou cota excedida não podem quebrar a página).
(function (namespace) {
  'use strict';

  const PREFIX = 'master-bareh-';

  function readPreference(key) {
    try {
      return localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  }

  function savePreference(key, value) {
    try {
      localStorage.setItem(PREFIX + key, value);
    } catch {
      /* Preferências são opcionais. */
    }
  }

  namespace.storage = { readPreference, savePreference };
})(window.MasterBareh = window.MasterBareh || {});
