/// <reference types="node" />
// Fiches complètes du catalogue injectées par le pont (09/12). Lancer depuis mobile/ : node --test src/data/exfiches-inject.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { exfichesInject } from './exfiches-inject.ts';

const data = JSON.parse(readFileSync(new URL('./exfiches.json', import.meta.url), 'utf8'));
const run = (EX: Record<string, any>, d: Record<string, unknown[]> = data) => { const win: Record<string, any> = {}; new Function('window', 'EX', exfichesInject(d))(win, EX); return win; };

test('ajoute la fiche, la popularité, la catégorie et les synonymes, sans rien remplacer', () => {
  const EX: Record<string, any> = { bench_press: { id: 'bench_press', syn: ['bench'] }, deja: { id: 'deja', fiche: { desc: 'à moi' } } };
  run(EX, { bench_press: ['Desc', ['a', 'b'], ['e'], ['DC', 'bench'], ['pompes'], [], 'poly', 0, 1, 0, 'muscu'], deja: ['X', [], [], ['y'], [], [], 'iso', 0, 5, 1, 'muscu'] });
  assert.equal(EX.bench_press.fiche.desc, 'Desc');
  assert.deepEqual(EX.bench_press.fiche.tips, ['a', 'b']);
  assert.equal(EX.bench_press.pop, 1);
  assert.equal(EX.bench_press.popNiv, 0);
  assert.equal(EX.bench_press.rub, 'muscu');
  assert.deepEqual(EX.bench_press.syn, ['bench', 'DC']);
  assert.equal(EX.deja.fiche.desc, 'à moi');
});

test('le fichier généré : ~1 000 fiches complètes, le développé couché barre en n° 1', () => {
  const rows = Object.values(data) as unknown[][];
  assert.ok(rows.length > 990, `${rows.length} fiches`);
  for (const r of rows) {
    assert.equal(typeof r[0], 'string');
    assert.ok((r[1] as string[]).length >= 2 && (r[2] as string[]).length >= 2);
    assert.ok(['muscu', 'halterophilie', 'calisthenie', 'cardio', 'hiit', 'mobilite', 'sports'].includes(r[10] as string));
  }
  assert.equal(data.bench_press[8], 1);
});

test('une fiche absente de EX est ignorée (exercice pas encore chargé)', () => {
  const EX: Record<string, any> = {};
  run(EX);
  assert.equal(Object.keys(EX).length, 0);
});
