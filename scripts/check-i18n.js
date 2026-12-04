// Garante que todos os idiomas têm as mesmas chaves e que toda chave usada
// no index.html (data-i18n, data-i18n-aria, data-i18n-alt) existe nos dicionários.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['pt-br', 'en', 'es', 'it', 'zh-cn', 'ja'];

// Os dicionários são scripts de navegador que se registram em window.MasterBareh.
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const file of files) {
  const source = await readFile(path.join(root, 'js', 'i18n', `${file}.js`), 'utf8');
  vm.runInContext(source, sandbox, { filename: `${file}.js` });
}
const dictionaries = sandbox.window.MasterBareh.translations;

const html = await readFile(path.join(root, 'index.html'), 'utf8');
const usedKeys = new Set(
  [...html.matchAll(/data-i18n(?:-aria|-alt)?="([^"]+)"/g)].map((match) => match[1]),
);
['metaTitle', 'metaDescription'].forEach((key) => usedKeys.add(key));

const scriptTags = [...html.matchAll(/<script src="js\/i18n\/([^"]+)\.js"/g)].map((m) => m[1]);
const errors = files.filter((file) => !scriptTags.includes(file)).map((file) => `index.html não carrega js/i18n/${file}.js`);

const reference = new Set(Object.keys(dictionaries['pt-BR']));
for (const [lang, dictionary] of Object.entries(dictionaries)) {
  const keys = new Set(Object.keys(dictionary));
  for (const key of reference) if (!keys.has(key)) errors.push(`${lang}: falta a chave "${key}"`);
  for (const key of keys) if (!reference.has(key)) errors.push(`${lang}: chave extra "${key}"`);
  for (const key of usedKeys) if (!keys.has(key)) errors.push(`${lang}: chave usada no HTML ausente "${key}"`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`i18n ok: ${Object.keys(dictionaries).length} idiomas, ${reference.size} chaves, ${usedKeys.size} usadas no HTML.`);
