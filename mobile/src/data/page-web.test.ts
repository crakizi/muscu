/// <reference types="node" />
// Page web arrêtée et demandes en attente (24/12). Lancer depuis mobile/ : node --test src/data/page-web.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apresArret, attente, ongletARendre } from './page-web.ts';

test('page arrêtée : rechargée, sauf 3 arrêts en 1 minute (pas de boucle)', () => {
  const a = apresArret([], 1000), b = apresArret(a.arrets, 5000), c = apresArret(b.arrets, 9000);
  assert.deepEqual([a.recharger, b.recharger, c.recharger], [true, true, false]);
  assert.equal(apresArret(c.arrets, 200000).recharger, true); // plus tard : on repart de zéro
});

test('onglet rendu après un arrêt : seulement ceux de la barre', () => {
  assert.equal(ongletARendre('workout'), 'workout'); assert.equal(ongletARendre('modif'), null); assert.equal(ongletARendre(''), null);
});

test('notification touchée avant que la page soit prête : faite dès qu’elle l’est, une seule fois', async () => {
  let pret = false; const faits: string[] = [];
  const f = attente<string>(async v => { if (!pret) throw new Error('pas prête'); faits.push(v); });
  await f.demander('workout', 0); assert.deepEqual(faits, []);
  pret = true; await f.essayer(5000); assert.deepEqual(faits, ['workout']);
  await f.essayer(6000); assert.deepEqual(faits, ['workout']);
});

test('page déjà prête : tout de suite ; demande trop vieille : oubliée', async () => {
  let pret = true; const faits: string[] = [];
  const f = attente<string>(async v => { if (!pret) throw new Error('pas prête'); faits.push(v); });
  await f.demander('a', 0); assert.deepEqual(faits, ['a']);
  pret = false; await f.demander('b', 0); pret = true; await f.essayer(200000); assert.deepEqual(faits, ['a']);
});
