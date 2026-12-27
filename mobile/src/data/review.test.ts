/// <reference types="node" />
// Bilan du lundi (lot L4) : textes de la carte native. Lancer depuis mobile/ : node --test src/data/review.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { reviewAsk, reviewLines, signed, type ReviewIn } from './review.ts';

const base: ReviewIn = { w1: 79.8, dW: -0.3, avg: 2410, n: 6, kcal: 2500, diff: null, why: 'dépense ≈ 2630 − 5 %', prop: null };

test('signes : vrai moins, plus, ±0 et virgule', () => {
  assert.equal(signed(-0.3), '−0,3'); assert.equal(signed(150), '+150'); assert.equal(signed(0), '±0');
});
test('sans proposition : 3 lignes, objectif actuel, pas de boutons', () => {
  const L = reviewLines(base);
  assert.deepEqual(L.map(l => l.label), ['Poids tendance', 'Apport moyen', 'Objectif']);
  assert.equal(L[0].value, '79,8 kg'); assert.equal(L[0].note, '−0,3 kg'); assert.equal(L[1].note, 'sur 6 j'); assert.equal(L[2].value, '2500 kcal');
  assert.equal(reviewAsk(base), null);
});
test('avec proposition : objectif proposé, écart, Accepter / Garder N kcal', () => {
  const d = { ...base, prop: { kcal: 2350, cur: 2500, diff: -150, why: 'Tu dépenses ≈ 2470 kcal par jour.', low: 0 } };
  const L = reviewLines(d); assert.equal(L[2].label, 'Objectif proposé'); assert.equal(L[2].value, '2350 kcal'); assert.equal(L[2].note, '(−150)');
  const A = reviewAsk(d)!; assert.equal(A.ok, 'Accepter'); assert.equal(A.keep, 'Garder 2500 kcal'); assert.equal(A.warn, '');
});
test('sous le plancher : avertissement, les boutons restent', () => {
  const A = reviewAsk({ ...base, prop: { kcal: 1400, cur: 1700, diff: -300, why: '', low: 1500 } })!;
  assert.match(A.warn, /moins de 1500 kcal/); assert.match(A.warn, /quand même/); assert.equal(A.ok, 'Accepter');
});
test('données manquantes : tirets', () => {
  const L = reviewLines({ ...base, w1: null, dW: null, avg: null, n: 0 });
  assert.equal(L[0].value, '—'); assert.equal(L[0].note, ''); assert.equal(L[1].value, '—');
});
