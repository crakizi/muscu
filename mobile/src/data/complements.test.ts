/// <reference types="node" />
// Compléments (19/12) : petits textes d'affichage de l'iPhone. Mêmes textes, écrits à la main, que dev/testcomplements.py.
// Lancer depuis mobile/ : node --test src/data/complements.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { suDoseIn, suFmt, suHeadSub, suMultOn, suSmall, type SuDay, type SuItem } from './complements.ts';

const it = (o: Partial<SuItem>): SuItem => ({ id: 'creat', kind: 'creat', name: 'Créatine', done: false, sub: '5 g', ...o });
const day = (done: boolean[]): SuDay => {
  const items = [it({ done: done[0] }), it({ id: 'whey', kind: 'whey', name: 'Whey', done: done[1], mult: 1 }), it({ id: 'vitd', kind: 'vitd', name: 'Vitamine D', done: done[2], sub: '' })];
  const n = items.filter(x => x.done).length;
  return { k: '2026-12-19', items, n: 3, nDone: n, all: n === 3, names: 'Créatine, whey, vitamine D', title: 'Mes compléments', allBtn: 'Tout pris ✓', doneTitle: 'Compléments ✓' };
};

test('sous-titre : les noms seuls, puis « 1 sur 3 · … », rien de plus quand tout est pris', () => {
  assert.equal(suHeadSub(day([false, false, false])), 'Créatine, whey, vitamine D');
  assert.equal(suHeadSub(day([true, false, false])), '1 sur 3 · Créatine, whey, vitamine D');
  assert.equal(suHeadSub(day([true, true, true])), 'Créatine, whey, vitamine D');
});

test('ligne petite seulement quand tout est pris et le détail fermé', () => {
  assert.equal(suSmall(day([true, true, true]), false), true);
  assert.equal(suSmall(day([true, true, true]), true), false);
  assert.equal(suSmall(day([true, false, true]), false), false);
});

test('dose de whey allumée seulement si la whey est cochée', () => {
  assert.equal(suMultOn(it({ kind: 'whey', done: true, mult: 2 }), 2), true);
  assert.equal(suMultOn(it({ kind: 'whey', done: false, mult: 1 }), 1), false);
  assert.equal(suMultOn(it({ kind: 'whey', done: true, mult: 0.5 }), 1), false);
});

test('dose tapée : virgule acceptée, vide / 0 / plus de 500 g refusés', () => {
  assert.equal(suDoseIn('30'), 30);
  assert.equal(suDoseIn('27,5'), 27.5);
  assert.equal(suDoseIn(''), null);
  assert.equal(suDoseIn('0'), null);
  assert.equal(suDoseIn('600'), null);
  assert.equal(suFmt(27.5), '27,5');
});
