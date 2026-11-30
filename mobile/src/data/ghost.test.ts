/// <reference types="node" />
// Séance fantôme : mêmes résultats que l'app web (dev/src/program.js ghostCmp / ghostSummary).
// Lancer depuis mobile/ : node --test src/data/ghost.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ghostCmp, ghostSummary } from './ghost.ts';

const S = (w: number, r: number) => ({ w, r, rir: null, wu: false, t: 0 });

test('même poids : on compare les reps', () => {
  assert.equal(ghostCmp(S(60, 9), S(60, 8)), 1);
  assert.equal(ghostCmp(S(60, 8), S(60, 8)), 0);
  assert.equal(ghostCmp(S(60, 7), S(60, 8)), -1);
});

test('poids différent : force estimée (Epley), ± 1 % = pareil', () => {
  assert.equal(ghostCmp(S(62.5, 6), S(60, 8)), -1); // plus lourd mais 75 contre 76 : ▼ (choix du 29/11, comme le web)
  assert.equal(ghostCmp(S(62.5, 7), S(60, 8)), 1); // 77,1 contre 76 : ▲
  assert.equal(ghostCmp(S(60.5, 8), S(60, 8)), 0); // +0,8 % : ＝
});

test('pas de série la dernière fois : pas de flèche', () => {
  assert.equal(ghostCmp(S(60, 8), undefined), null);
});

test('poids du corps la dernière fois (0 kg) puis lesté : ▲, sans division par zéro', () => {
  assert.equal(ghostCmp(S(5, 8), S(0, 8)), 1);
  assert.equal(ghostCmp(S(0, 10), S(0, 8)), 1);
});

test('résumé : compte ▲ ＝ ▼ et volume sur les séries comparables', () => {
  const g = ghostSummary([S(60, 9), S(60, 8), S(57.5, 7)], [S(60, 8), S(60, 8), S(57.5, 8)]);
  assert.deepEqual(g && { up: g.up, eq: g.eq, dn: g.dn, verdict: g.verdict }, { up: 1, eq: 1, dn: 1, verdict: 'stable' });
  const up = ghostSummary([S(60, 10), S(60, 9)], [S(60, 8), S(60, 8)]);
  assert.equal(up?.verdict, 'up'); assert.equal(up?.dv, 19); // (600 + 540) / 960 − 1 = +18,75 % → +19
  const dn = ghostSummary([S(60, 6)], [S(60, 8), S(60, 8)]);
  assert.equal(dn?.verdict, 'down'); assert.equal(dn?.dv, -25);
});

test('une série de plus que la dernière fois ne compte pas dans le résumé', () => {
  const g = ghostSummary([S(60, 8), S(60, 8), S(60, 8)], [S(60, 8), S(60, 8)]);
  assert.deepEqual(g && [g.up, g.eq, g.dn, g.dv], [0, 2, 0, 0]);
});

test('rien à comparer : pas de résumé', () => {
  assert.equal(ghostSummary([], [S(60, 8)]), null);
  assert.equal(ghostSummary([S(60, 8)], []), null);
});

test('les échauffements sont ignorés', () => {
  const g = ghostSummary([{ ...S(20, 15), wu: true }, S(60, 9)], [S(60, 8)]);
  assert.deepEqual(g && [g.up, g.eq, g.dn], [1, 0, 0]);
});

// types de mesure (livraison 3b, 30/11)
test('▲ ＝ ▼ selon le type : durée, assisté', () => {
  assert.equal(ghostCmp({ w: 0, r: 0, sec: 50 }, { w: 0, r: 0, sec: 45 }, 'time', 80), 1);
  assert.equal(ghostCmp({ w: 15, r: 8 }, { w: 20, r: 8 }, 'assist', 80), 1);
});
test('résumé en durée : « durée » à la place du volume', () => {
  const g = ghostSummary([{ w: 0, r: 0, sec: 50 }, { w: 0, r: 0, sec: 40 }], [{ w: 0, r: 0, sec: 45 }, { w: 0, r: 0, sec: 45 }], 'time', 80);
  assert.deepEqual(g && [g.up, g.dn, g.dv], [1, 1, 0]);
});
