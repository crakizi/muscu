import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lieuOf, StartLieu } from './start-lieu.ts';

test('lieu avant de commencer : pour une seule séance, le jour même', () => {
  assert.equal(StartLieu.take('2026-12-17'), null); // rien choisi : le lieu habituel du moteur
  StartLieu.set('maison', '2026-12-17');
  assert.equal(lieuOf(StartLieu.snap(), '2026-12-17', 'salle'), 'maison');
  assert.equal(lieuOf(StartLieu.snap(), '2026-12-18', 'salle'), 'salle'); // choisi hier : oublié
  assert.equal(StartLieu.take('2026-12-17'), 'maison'); assert.equal(StartLieu.take('2026-12-17'), null);
  StartLieu.set('dehors', '2026-12-16'); assert.equal(StartLieu.take('2026-12-17'), null); assert.equal(StartLieu.snap(), null);
});
