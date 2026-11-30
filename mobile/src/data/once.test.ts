/// <reference types="node" />
// Double toucher sur « Modifier » ou « + Ajouter un exercice » : un seul écran ouvert (livraison 4, trouvé au simulateur le 30/11).
// Lancer depuis mobile/ : node --test src/data/once.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeOnce } from './once.ts';

test('un deuxième toucher dans les 800 ms est ignoré', () => {
  let t = 1000; const once = makeOnce(800, () => t);
  assert.equal(once(), true);
  t = 1300; assert.equal(once(), false);
  t = 1799; assert.equal(once(), false);
});
test('après 800 ms, on peut rouvrir', () => {
  let t = 1000; const once = makeOnce(800, () => t);
  assert.equal(once(), true);
  t = 1800; assert.equal(once(), true);
});
test('le tout premier toucher passe toujours', () => {
  assert.equal(makeOnce(800, () => 0)(), true);
});
