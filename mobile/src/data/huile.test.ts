/// <reference types="node" />
// Huile de cuisson (19/12) : calculs d'affichage de l'iPhone. Mêmes chiffres, écrits à la main, que dev/testhuile.py.
// Lancer depuis mobile/ : node --test src/data/huile.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nestOil, oilCook, oilFat, oilKcal, oilLevel, oilLine, oilQText, oilStep, oilType, oilUnit, oilWord, type OilInfo, type OilSet } from './huile.ts';

// tables envoyées par le moteur web (oilTables, dev/src/huile.js) : valeurs Ciqual huile d'olive 899 kcal, beurre doux 753
const I: OilInfo = {
  set: { t: 'huile', l: 2, c: 'poele', q: null }, fritF: null, four: 0.5, kcal: 120,
  words: ['Rien', 'Un peu', 'Moyen', 'Beaucoup', 'Très gras'],
  cuissons: [['poele', 'Poêle'], ['friture', 'Friture'], ['four', 'Four / air fryer']], units: [['cc', 'c. à café'], ['cs', 'c. à soupe'], ['g', 'g']],
  types: { huile: { l: 'Huile', nom: "Huile d'olive", ico: '🫒', kc: [0, 40, 120, 240, 360], kcal100: 899, f100: 99.9 },
    beurre: { l: 'Beurre', nom: 'Beurre', ico: '🧈', kc: [0, 33, 100, 200, 300], kcal100: 753, f100: 83 },
    spray: { l: 'Spray', nom: 'Huile en spray', ico: '🫒', kc: [0, 5, 10, 20, 30], kcal100: 899, f100: 99.9 } },
};
const S = (o: Partial<OilSet>): OilSet => ({ t: 'huile', l: 2, c: 'poele', q: null, ...o });

test('les 5 crans : 0, 40, 120, 240, 360 kcal ; beurre Moyen 100 ; spray Un peu 5', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(l => oilKcal(I, S({ l }), 150)), [0, 40, 120, 240, 360]);
  assert.equal(oilKcal(I, S({ t: 'beurre' }), 150), 100);
  assert.equal(oilKcal(I, S({ t: 'spray', l: 1 }), 150), 5);
});
test('four : moitié ; friture : écart de la table (sole 1 g/100 g × 150 g = 13 kcal), sinon Beaucoup', () => {
  assert.equal(oilKcal(I, S({ c: 'four' }), 150), 60);
  assert.equal(oilKcal({ ...I, fritF: 1 }, S({ c: 'friture', l: null }), 150), 13);
  assert.equal(oilKcal(I, S({ c: 'friture', l: null }), 150), 240);
});
test('une seule information par cran', () => {
  assert.equal(oilLine(I, S({})), 'Huile · Moyen');
  assert.equal(oilLine(I, S({ t: 'beurre', l: 4 })), 'Beurre · Très gras');
  assert.equal(oilLine(I, S({ c: 'four' })), 'Huile · Moyen · four');
  assert.equal(oilWord(I, S({ c: 'friture', l: null })), 'friture');
  assert.ok(!oilLine(I, S({})).includes('soupe'));
});
test('autre quantité : part du cran, ½ cuillère par pas, conversion qui garde les kcal', () => {
  assert.equal(oilQText(I, S({ l: 3 })), '2 c. à soupe');
  const a = oilStep(I, S({ l: 3 }), 1);
  assert.deepEqual([oilQText(I, a), oilKcal(I, a, 150)], ['2,5 c. à soupe', 300]);
  const b = oilUnit(I, a, 'cc');
  assert.deepEqual([oilQText(I, b), oilKcal(I, b, 150)], ['7,5 c. à café', 300]);
  assert.equal(oilLine(I, S({ l: null, q: { n: 2, u: 'cc' } })), 'Huile · 2 c. à café');
  assert.equal(oilKcal(I, S({ l: null, q: { n: 10, u: 'g' } }), 150), 90);
  assert.deepEqual(oilLevel(b, 1), S({ l: 1 }));
  assert.equal(oilStep(I, S({ l: 0 }), -1).q?.n, 0); // jamais en dessous de 0
});
test('changer de type ou de cuisson', () => {
  assert.equal(oilType(S({ l: null, q: { n: 1, u: 'cs' } }), 'spray').q?.u, 'g');
  assert.equal(oilCook(S({ l: null, q: { n: 1, u: 'cs' } }), 'friture').q, null);
});
test('lipides de l\'huile : Beaucoup = 26,7 g ; beurre Moyen = 11,0 g', () => {
  assert.equal(Math.round(oilFat(I, S({ l: 3 }), 150) * 10) / 10, 26.7);
  assert.equal(Math.round(oilFat(I, S({ t: 'beurre' }), 150) * 10) / 10, 11);
});
test('journal : chaque huile juste sous son aliment, l\'huile seule reste à sa place', () => {
  const es = [{ id: 'a' }, { id: 'o1', under: 'b' }, { id: 'b' }, { id: 'o2', under: 'zz' }];
  assert.deepEqual(nestOil(es).map(r => `${r.e.id}${r.oil ? '*' : ''}`), ['a', 'b', 'o1*', 'o2']);
});
