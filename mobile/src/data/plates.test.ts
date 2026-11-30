/// <reference types="node" />
// Calculateur de disques : mêmes résultats que l'app web (dev/src/extras.js platesFor / plateHTML).
// Lancer depuis mobile/ : node --test src/data/plates.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { platesFor, plateView } from './plates.ts';

test('disques par côté, du plus lourd au plus léger', () => {
  assert.deepEqual(platesFor(82.5, 20)?.out, [25, 5, 1.25]);
  assert.equal(platesFor(82.5, 20)?.rest, 0); // pas de faux reste avec 1,25 kg
  assert.deepEqual(platesFor(102.5, 20)?.out, [25, 15, 1.25]);
  assert.deepEqual(platesFor(180, 20)?.out, [25, 25, 25, 5]);
});

test('reste impossible et charge sous la barre', () => {
  assert.equal(platesFor(21, 20)?.rest, 0.5);
  assert.equal(platesFor(10, 20), null);
});

test('ce que la carte affiche', () => {
  assert.deepEqual(plateView(0, 20), { type: 'none' });
  assert.deepEqual(plateView(NaN, 20), { type: 'none' });
  assert.deepEqual(plateView(40, null), { type: 'unset' }); // Smith pas encore réglée
  assert.deepEqual(plateView(20, 20), { type: 'bare', bar: 20 });
  assert.deepEqual(plateView(15, 20), { type: 'below', bar: 20 });
  assert.deepEqual(plateView(40, 0), { type: 'plates', out: [20], rest: 0, bar: 0 }); // Smith à 0 : juste les disques
  assert.deepEqual(plateView(40, 15), { type: 'plates', out: [10, 2.5], rest: 0, bar: 15 });
  assert.deepEqual(plateView(21, 20), { type: 'plates', out: [], rest: 0.5, bar: 20 });
});
