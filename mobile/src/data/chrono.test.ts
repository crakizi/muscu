/// <reference types="node" />
// Chrono de la carte en durée (livraison 3b, 30/11) : hors de l'écran, il survit quand la carte est redessinée ou qu'on ouvre la fiche.
// Lancer depuis mobile/ : node --test src/data/chrono.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Chrono } from './chrono.ts';

test('lancer puis arrêter : le temps écoulé en secondes (au moins 1)', () => {
  Chrono.start('w1:0', 50, 1000);
  assert.equal(Chrono.elapsed('w1:0', 24_400), 23);
  assert.equal(Chrono.stop('w1:0', 52_600), 52);
  assert.equal(Chrono.get('w1:0'), null);
  Chrono.start('w1:0', 0, 1000); assert.equal(Chrono.stop('w1:0', 1200), 1);
});
test('un seul chrono à la fois ; annuler ne renvoie rien', () => {
  Chrono.start('w1:0', 30, 0); Chrono.start('w1:2', 30, 0);
  assert.equal(Chrono.get('w1:0'), null); assert.ok(Chrono.get('w1:2'));
  Chrono.cancel('w1:2'); assert.equal(Chrono.get('w1:2'), null); assert.equal(Chrono.stop('w1:2', 5000), null);
});
test('objectif atteint : une seule vibration', () => {
  Chrono.start('w1:1', 10, 0);
  assert.equal(Chrono.goalHit('w1:1', 9_000), false);
  assert.equal(Chrono.goalHit('w1:1', 10_200), true);
  assert.equal(Chrono.goalHit('w1:1', 11_000), false);
  Chrono.clear(); assert.equal(Chrono.get('w1:1'), null);
});
test('les écrans sont prévenus', () => {
  let n = 0; const off = Chrono.subscribe(() => n++);
  Chrono.start('w2:0', 5, 0); Chrono.stop('w2:0', 3000); off(); Chrono.start('w2:0', 5, 0);
  assert.equal(n, 2); Chrono.clear();
});
