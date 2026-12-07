// Gera js/data/recommendations.js a partir de private/recommendations.json (fora do Git).
// Os nomes e depoimentos de terceiros não ficam legíveis no repositório: o conteúdo é
// embaralhado com XOR e codificado em Base64, e só é decodificado pelo navegador ao
// carregar a página. Atenção: isto é ofuscação, não criptografia forte — um site estático
// público precisa entregar ao navegador tudo o que exibe.
//
// Uso: npm run encode:recommendations

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'private', 'recommendations.json');
const target = path.join(root, 'js', 'data', 'recommendations.js');

// A mesma chave está em js/modules/recommendations.js.
const KEY = 'MasterBareh::JMAD';

const FIELDS = ['initials', 'name', 'role', 'relation', 'year', 'quote'];
const RELATIONS = ['recRelTeam', 'recRelManager', 'recRelMentor', 'recRelSenior'];

const data = JSON.parse(await readFile(source, 'utf8'));
if (!Array.isArray(data) || !data.length) throw new Error('private/recommendations.json precisa ser uma lista não vazia.');
data.forEach((item, index) => {
  FIELDS.forEach((field) => {
    if (typeof item[field] !== 'string' || !item[field].trim()) {
      throw new Error(`Recomendação ${index + 1}: campo "${field}" ausente ou vazio.`);
    }
  });
  if (!RELATIONS.includes(item.relation)) {
    throw new Error(`Recomendação ${index + 1}: "relation" deve ser um de ${RELATIONS.join(', ')}.`);
  }
});

const bytes = Buffer.from(JSON.stringify(data), 'utf8');
const key = Buffer.from(KEY, 'utf8');
const mixed = bytes.map((byte, index) => byte ^ key[index % key.length]);
const encoded = Buffer.from(mixed).toString('base64');

const output = `// Arquivo gerado por scripts/encode-recommendations.js — não editar à mão.
// Recomendações do LinkedIn ofuscadas; decodificadas no navegador por js/modules/recommendations.js.
(function (namespace) {
  'use strict';
  namespace.encodedRecommendations = '${encoded}';
})(window.MasterBareh = window.MasterBareh || {});
`;

await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, output, 'utf8');
console.log(`recomendações codificadas: ${data.length} itens em js/data/recommendations.js`);
