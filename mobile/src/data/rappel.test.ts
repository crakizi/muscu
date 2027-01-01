import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RappelParti, rappelVide } from './rappel.ts';

const c = { i: 0, id: 'bench_press', T: [1] };
test('rappel parti : rendu une fois, pendant 20 secondes', () => {
  assert.equal(RappelParti.reprend(0), null);
  RappelParti.garde(c, 0); assert.equal(RappelParti.reprend(19999), c); assert.equal(RappelParti.reprend(19999), null);
  RappelParti.garde(c, 0); assert.equal(RappelParti.reprend(20000), null);
  RappelParti.garde(c, 0); RappelParti.garde(null, 1); assert.equal(RappelParti.reprend(2), c);
});
test('rappel vide : tout coché à la main, même si l’exercice a changé de place', () => {
  const exs = [{ id: 'squat', sets: [{ t: 5 }] }, { id: 'bench_press', sets: [{ t: 1 }, { t: 2 }] }];
  assert.equal(rappelVide(exs, c, k => k === 1), false); // il reste des séries à cocher
  assert.equal(rappelVide(exs, c, k => k === 0), true); // ce sont celles d'un autre exercice
  assert.equal(rappelVide([exs[0]], c, () => false), false); // introuvable : rien de décidé
  assert.equal(rappelVide([{ id: 'bench_press', sets: [] }], { ...c, T: [] }, () => false), true); // aucune série : par sa place
});
