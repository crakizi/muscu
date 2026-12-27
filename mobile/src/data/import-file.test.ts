/// <reference types="node" />
// « Récupérer mon historique » (23/12) : le fichier choisi dans le sélecteur de l'iPhone est décodé ici (accents justes).
// Lancer depuis mobile/ : node --experimental-strip-types --test src/data/import-file.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { decodeBytes } from './import-file.ts';

const ex = (f: string) => new Uint8Array(readFileSync(new URL(`../../../dev/exemples-import/${f}`, import.meta.url)));
const utf16le = (s: string, bom = true) => { const b = Buffer.from(s, 'utf16le'); return new Uint8Array(bom ? Buffer.concat([Buffer.from([0xff, 0xfe]), b]) : b); };

test('UTF-8 sans BOM : le fichier d\'exemple est lu tel quel', () => {
  const b = ex('tableau-libre.csv'), t = decodeBytes(b);
  assert.equal(t, readFileSync(new URL('../../../dev/exemples-import/tableau-libre.csv', import.meta.url), 'utf8'));
  assert.ok(t.includes('Développé couché'));
});
test('UTF-8 avec BOM : le BOM est retiré', () => {
  const b = new Uint8Array([0xef, 0xbb, 0xbf, ...Buffer.from('Date;Séance\n', 'utf8')]);
  assert.equal(decodeBytes(b), 'Date;Séance\n');
});
test('ancien codage Windows (cp1252, Excel) : accents, œ, € justes', () => {
  const b = new Uint8Array([...Buffer.from('Date;Exercice\n02/09/2022;D', 'latin1'), 0xe9, ...Buffer.from('velopp', 'latin1'), 0xe9, 0x20, 0x9c, 0x80]);
  assert.equal(decodeBytes(b), 'Date;Exercice\n02/09/2022;Développé œ€');
});
test('UTF-16 (BOM, petit et grand boutisme)', () => {
  assert.equal(decodeBytes(utf16le('Séance;Fentes')), 'Séance;Fentes');
  const be = Buffer.from('Séance', 'utf16le').swap16();
  assert.equal(decodeBytes(new Uint8Array([0xfe, 0xff, ...be])), 'Séance');
});
test('UTF-8 coupé ou faux : jamais d\'exception, repli sur cp1252', () => {
  assert.equal(decodeBytes(new Uint8Array([0x61, 0xc3])), 'aÃ');
  assert.equal(decodeBytes(new Uint8Array([])), '');
});
test('les 6 fichiers d\'exemple se décodent comme en UTF-8', () => {
  for (const f of ['series-nom-exercice-virgule.csv', 'series-nom-exercice-pointvirgule.csv', 'series-titre-debut.csv', 'series-titre-debut-lbs.csv', 'series-fait-prevu.csv', 'tableau-libre.csv'])
    assert.equal(decodeBytes(ex(f)), Buffer.from(ex(f)).toString('utf8'), f);
});
