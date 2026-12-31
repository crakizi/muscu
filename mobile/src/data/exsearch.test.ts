/// <reference types="node" />
// Recherche d'exercices (livraison 2 du bloc Exercices, 30/11) : mêmes cas que l'app web (dev/testexsearch.py).
// Lancer depuis mobile/ : node --test src/data/exsearch.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { azLetter, azSections, CATS, EQ_PILLS, exNorm, exSearch, exSuggest, GROUPS, LIEUX, PARTS, type Filter, type PickItem, type Stats } from './exsearch.ts';

const C = JSON.parse(readFileSync(new URL('./exsearch.cases.json', import.meta.url), 'utf8')) as {
  items: PickItem[]; stats: Stats; cases: { why: string; f: Filter; ids: string[] }[]; noStats: { why: string; f: Filter; ids: string[] }[];
  suggest: { why: string; name: string; id: string | null; withExtra?: boolean }[]; suggestExtra: PickItem[];
  filters: { items: PickItem[]; cases: { why: string; f: Filter; ids: string[] }[] };
  ordre: { items: PickItem[]; cases: { why: string; f: Filter; stats: Stats; ids: string[] }[] };
  az: { items: PickItem[]; cases: { why: string; f: Filter; ids: string[] }[]; sections: [string, string[]][] } };

test('texte normalisé : minuscules, sans accents ni tirets', () => {
  assert.equal(exNorm('Élévation latérale – poulie (cuff)'), 'elevation laterale poulie cuff');
  assert.equal(exNorm("Leg curl assis à l'élastique"), 'leg curl assis a l elastique');
});

for (const c of C.cases) test(c.why, () => assert.deepEqual(exSearch(C.items, c.f, C.stats).map(x => x.id), c.ids));
for (const c of C.suggest) test(c.why, () => assert.equal(exSuggest(c.withExtra ? C.items.concat(C.suggestExtra) : C.items, c.name, C.stats)?.id ?? null, c.id));
for (const c of C.filters.cases) test(c.why, () => assert.deepEqual(exSearch(C.filters.items, c.f, {}).map(x => x.id), c.ids));
for (const c of C.ordre.cases) test('ordre : ' + c.why, () => assert.deepEqual(exSearch(C.ordre.items, c.f, c.stats).map(x => x.id), c.ids));
for (const c of C.az.cases) test(c.why, () => assert.deepEqual(exSearch(C.az.items, c.f, {}).map(x => x.id), c.ids));
test('A → Z : titres de lettres (une section par lettre, « # » pour les chiffres)', () => {
  const l = exSearch(C.az.items, { q: '', eq: null, mus: null, tab: 'all', sort: 'az' }, {});
  assert.deepEqual(azSections(l).map(x => [x.letter, x.data.map(y => y.id)]), C.az.sections);
  assert.deepEqual(['Écarté', 'élévation', 'Œil', '21s', '  burpees', '(test)'].map(azLetter), ['E', 'E', 'O', '#', 'B', '#']);
});
for (const c of C.noStats) test(c.why, () => assert.deepEqual(exSearch(C.items, c.f, {}).map(x => x.id), c.ids));

test('les 7 groupes de la feuille Muscle et les parties précises', () => {
  assert.deepEqual(GROUPS.map(g => g.label), ['Pecs', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Abdos']);
  assert.deepEqual(GROUPS.find(g => g.key === 'epaules')!.muscles, ['delt_ant', 'delt_lat', 'delt_post', 'rot_cuff']);
  assert.deepEqual(PARTS['Mollets'], ['calves']);
  assert.deepEqual(PARTS['Épaules arrière'], ['delt_post']);
});

test('feuille Filtres : 8 catégories, 4 lieux, 8 matériels (B1, 09/12)', () => {
  assert.deepEqual(CATS.map(c => c.label), ['Tout', 'Musculation', 'Poids du corps', 'Cardio', 'HIIT / circuit', 'Mobilité', 'Haltérophilie', 'Sports']);
  assert.deepEqual(LIEUX.map(c => c.label), ['Partout', 'Salle', '🏠 Maison', 'Sans matériel']);
  assert.deepEqual(EQ_PILLS.map(c => c.label), ['Barre', 'Haltères', 'Kettlebell', 'Poulie', 'Machine', 'Élastique', 'Poids du corps', 'Autre']);
});
