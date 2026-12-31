/// <reference types="node" />
// Superset tour par tour (lot 1 du 28/12) : les mêmes cas que l'app web (superset-tours.cases.json, résultats écrits à la main).
// Lancer depuis mobile/ : node --test src/data/superset-tours.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { sxCut, sxLast, sxGroup, sxNomLong, sxPdc, sxShort, sxTourEnd, sxTourNext, sxTours, sxWorkN, type Tour, type TourEx } from './superset-tours.ts';

type CaseEx = { ss?: string; wu?: number; n: number; total: number; done?: boolean; hidden?: boolean; dropped?: boolean; swapped?: boolean };
type Case = { nom: string; ex: CaseEx[]; i: number; t?: number; group: number[]; end: boolean; next: number | null; tours?: Tour[] };
const { cases } = JSON.parse(readFileSync(new URL('./superset-tours.cases.json', import.meta.url), 'utf8')) as { cases: Case[] };

const build = (c: Case) => {
  const ex: TourEx[] = c.ex.map(e => ({ ss: e.ss ?? null, done: !!e.done, hidden: !!e.hidden, dropped: !!e.dropped, swapped: !!e.swapped,
    sets: [...Array.from({ length: e.wu ?? 0 }, () => ({ wu: true })), ...Array.from({ length: e.n }, () => ({}))] }));
  return { ex, total: (k: number) => c.ex[k].total };
};

test('le fichier de cas couvre ce qui est demandé', () => {
  assert.ok(cases.length >= 10);
  for (const mot of ['ordre', 'envers', '3 exercices', 'série de plus', 'Fini', 'caché', 'retiré', 'remplacé', 'échauffement'])
    assert.ok(cases.some(c => c.nom.includes(mot)), `aucun cas « ${mot} »`);
});

for (const c of cases) {
  test(c.nom, () => {
    const { ex, total } = build(c);
    assert.deepEqual(sxGroup(ex, c.i), c.group, 'groupe');
    assert.equal(sxTourEnd(ex, c.i, total, c.t), c.end, 'fin du tour');
    assert.equal(sxTourNext(ex, c.i, total, c.t), c.next, 'exercice à enchaîner');
    if (c.tours) assert.deepEqual(sxTours(ex, c.i, total), c.tours, 'tours');
  });
}

test('les échauffements ne comptent pas dans les séries de travail', () => {
  assert.equal(sxWorkN({ sets: [{ wu: true }, {}, {}] }), 2);
  assert.equal(sxWorkN({ sets: null }), 0);
  assert.equal(sxWorkN(null), 0);
});

test('le repos part une seule fois par tour, quel que soit l’ordre des coches', () => {
  const orders = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [1, 0, 2]];
  for (const o of orders) {
    const n = [0, 0, 0]; let rests = 0;
    for (const i of o) {
      n[i]++;
      const ex: TourEx[] = n.map(k => ({ ss: 'A', sets: Array.from({ length: k }, () => ({})) }));
      if (sxTourEnd(ex, i, () => 3)) rests++;
    }
    assert.equal(rests, 1, `ordre ${o.join(',')}`);
  }
});

test('nom court dans les tours : avant « – », sauf deux noms courts pareils dans le même superset', () => {
  assert.equal(sxCut('Tirage vertical – prise pronation'), 'Tirage vertical'); assert.equal(sxCut('Dips'), 'Dips'); assert.equal(sxCut('Demi-squat'), 'Demi-squat');
  const ex = [{ name: 'Développé couché – barre', ss: 'A' }, { name: 'Tirage vertical – prise pronation', ss: 'A' }, { name: 'Tirage vertical – prise neutre', ss: 'B' }, { name: 'Dips' }];
  assert.equal(sxShort(ex, 0), 'Développé couché'); assert.equal(sxShort(ex, 1), 'Tirage vertical'); assert.equal(sxShort(ex, 3), 'Dips');
  const same = [{ name: 'Tirage vertical – prise pronation', ss: 'A' }, { name: 'Tirage vertical – prise neutre', ss: 'A' }];
  assert.equal(sxShort(same, 0), 'Tirage vertical – prise pronation'); assert.equal(sxShort(same, 1), 'Tirage vertical – prise neutre');
});
test('nom long : sa propre ligne (plus de 30 lettres, ou un mot de plus de 11)', () => {
  assert.equal(sxNomLong('Développé couché (haltères)'), false); assert.equal(sxNomLong('Tirage horizontal prise serrée neutre (poulie basse, triangle)'), true);
  assert.equal(sxNomLong('Bankdrücken (Kurzhanteln)'), true); assert.equal(sxNomLong('Dips'), false);
});
test('« PDC » : seulement un exercice lesté sans charge ajoutée, dans la case des kilos', () => {
  assert.equal(sxPdc('lest', 'w', 0), true); assert.equal(sxPdc('lest', 'w', null), true); assert.equal(sxPdc('lest', 'w', 10), false);
  assert.equal(sxPdc('wr', 'w', 0), false); assert.equal(sxPdc('lest', 'r', 0), false); assert.equal(sxPdc('assist', 'w', 0), false);
});
test('la ligne allumée repart du début dans une nouvelle séance (le dernier exercice coché ne vaut que pour sa séance)', () => {
  assert.equal(sxLast({ id: 'w-1', i: 3 }, 'w-1'), 3); assert.equal(sxLast({ id: 'w-1', i: 3 }, 'w-2'), null);
  assert.equal(sxLast(null, 'w-1'), null); assert.equal(sxLast({ id: 'w-1', i: 0 }, 'w-1'), 0);
});
