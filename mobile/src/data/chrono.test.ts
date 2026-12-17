/// <reference types="node" />
// Chrono de la carte en durée (livraison 3b, 30/11) : hors de l'écran, il survit quand la carte est redessinée ou qu'on ouvre la fiche.
// Lancer depuis mobile/ : node --test src/data/chrono.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Chrono, chronoAt, clockTxt, shiftIdx } from './chrono.ts';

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

// ---- tableau de la séance (parité web, lot 1, 17/12/2026) : arrêter puis reprendre, la ligne suivie, la sonnerie en retard ----
const at = { i: 0, exId: 'f_Plank', idx: 0 };
test('arrêter garde le temps, reprendre repart de là (même objectif)', () => {
  Chrono.clear(); Chrono.start('w:p', 45, 0, { at });
  assert.equal(Chrono.pause(20_400), 20);
  assert.equal(Chrono.get('w:p'), null); assert.deepEqual(Chrono.held(), { key: 'w:p', sec: 20, goal: 45, at });
  assert.equal(Chrono.resume(100_000), true);
  assert.equal(Chrono.elapsed('w:p', 105_000), 25); assert.equal(Chrono.get('w:p')?.goal, 45); assert.equal(Chrono.held(), null);
  assert.equal(Chrono.goalHit('w:p', 124_000), false); assert.equal(Chrono.goalHit('w:p', 125_100), true);
  Chrono.clear(); assert.equal(Chrono.resume(), false); assert.equal(Chrono.pause(), null);
});
test('repris après l’objectif : ne resonne pas ; au moins 1 s à l’arrêt', () => {
  Chrono.start('w:p', 10, 0, { at }); assert.equal(Chrono.goalHit('w:p', 10_000), true); Chrono.pause(12_000); Chrono.resume(50_000);
  assert.equal(Chrono.goalHit('w:p', 51_000), false); Chrono.clear();
  Chrono.start('w:p', 10, 0, { at }); assert.equal(Chrono.pause(200), 1); Chrono.clear(); assert.equal(Chrono.held(), null);
});
test('lancer un autre chrono oublie celui qui était arrêté', () => {
  Chrono.start('w:p', 10, 0, { at }); Chrono.pause(3000); Chrono.start('w:q', 10, 0, { at }); assert.equal(Chrono.held(), null); Chrono.clear();
});
test('l’instantané change à chaque action (React)', () => {
  Chrono.clear(); const a = Chrono.snap(); assert.equal(a, Chrono.snap());
  Chrono.start('w:p', 10, 0, { at }); const b = Chrono.snap(); assert.notEqual(a, b); assert.equal(b.run?.key, 'w:p'); Chrono.clear();
});
test('l’exercice suivi : sa place, sinon où il est passé ; retiré = perdu (même règle que le web)', () => {
  const E = (id: string, hidden = false) => ({ id, hidden });
  assert.equal(chronoAt({ i: 1, exId: 'a', idx: 0 }, [E('b'), E('a')]), 1);
  assert.equal(chronoAt({ i: 1, exId: 'a', idx: 0 }, [E('a'), E('b')]), 0);
  assert.equal(chronoAt({ i: 1, exId: 'a', idx: 0 }, [E('b'), E('a', true)]), -1);
  assert.equal(chronoAt({ i: 4, exId: 'a', idx: 0 }, []), -1);
});
test('la ligne suivie quand d’autres lignes partent ou arrivent', () => {
  assert.equal(shiftIdx(2, [0]), 1); assert.equal(shiftIdx(2, [0, 1]), 0); assert.equal(shiftIdx(0, [1]), 0);
  assert.equal(shiftIdx(1, [1]), null); assert.equal(shiftIdx(1, [], 1), 2);
});
test('move : la ligne du chrono suit, en marche comme arrêté ; sa ligne partie = chrono oublié', () => {
  Chrono.start('w:p', 10, 0, { at: { ...at, idx: 2 } }); Chrono.move('w:p', [0]); assert.equal(Chrono.get('w:p')?.at?.idx, 1);
  Chrono.move('w:autre', [1]); assert.equal(Chrono.get('w:p')?.at?.idx, 1);
  Chrono.pause(3000); Chrono.move('w:p', [], 1); assert.equal(Chrono.held()?.at?.idx, 2);
  Chrono.move('w:p', [2]); assert.equal(Chrono.held(), null);
  Chrono.start('w:p', 10, 0, { at }); Chrono.move('w:p', [0]); assert.equal(Chrono.get('w:p'), null);
});
test('objectif passé pendant que l’app était fermée : pas de sonnerie en retard', () => {
  Chrono.start('w:p', 10, 0, { at }); assert.deepEqual(Chrono.tick(9_000), null);
  assert.deepEqual(Chrono.tick(10_200), { late: false }); assert.equal(Chrono.tick(10_500), null); Chrono.clear();
  Chrono.start('w:p', 10, 0, { at }); assert.deepEqual(Chrono.tick(40_000), { late: true }); Chrono.clear();
  Chrono.start('w:p', 0, 0, { at }); assert.equal(Chrono.tick(40_000), null); Chrono.clear();
});
test('affichage m:ss', () => { assert.equal(clockTxt(5), '0:05'); assert.equal(clockTxt(75), '1:15'); assert.equal(clockTxt(600), '10:00'); });
