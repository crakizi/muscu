/// <reference types="node" />
// Tailles de l'écran du minuteur. Lancer depuis mobile/ : node --test src/data/minuteur-fit.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitName, fitNum, linesOf } from './minuteur-fit.ts';

test('chiffre : le plus gros possible, jamais plus large que l’écran', () => {
  assert.equal(fitNum('8', 300, 390, 600), 300); // un seul chiffre : la taille demandée
  const f = fitNum('24', 300, 390, 600); assert.ok(f > 250 && f * 1.35 <= 358, String(f));
  assert.ok(fitNum('9:58', 300, 375, 600) * 2.285 <= 343); assert.ok(fitNum('24', 300, 390, 150) <= 187); // peu de hauteur
});
test('nom court : taille demandée ; long : 2 lignes, puis plus petit', () => {
  assert.equal(fitName('Grimpeur', 50, 342), 50); assert.equal(linesOf('Squats sautés', 54, 342), 2);
  for (const n of ['Anticonstitutionnellement', 'Développé couché haltères prise serrée', 'Relevé de jambes suspendu à la barre fixe', 'W'.repeat(20)])
    for (const w of [272, 327, 342, 382]) { const f = fitName(n, 54, w); assert.ok(f >= 9 && linesOf(n, f, w) <= 2, `${n} ${w} ${f}`); }
});
test('un mot n’est jamais coupé en deux', () => { assert.equal(linesOf('Anticonstitutionnellement', 54, 342), Infinity); assert.equal(linesOf('Anticonstitutionnellement', fitName('Anticonstitutionnellement', 54, 342), 342), 1); });
