/// <reference types="node" />
// Journal complet en natif (lot L5) : textes et petites règles des écrans. Lancer depuis mobile/ : node --test src/data/journal.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { copyButton, copyTotal, dayRows, dayTypeNote, entrySub, favDefaultName, favSub, kg, moreMenu, num, parseWeight, parseWeightU, quickKcal, weightMsg, weightShown, type CopyEntry, type DayTypes } from './journal.ts';

const DT: DayTypes = { k: '2026-12-18', today: '2026-12-18', cur: '', cycle: true, pct: 10, auto: { v: 'muscu', emoji: '🏋️', label: 'Muscu', src: 'prévu' },
  opts: [{ v: 'muscu', emoji: '🏋️', label: 'Muscu' }, { v: 'sport', emoji: '⚽', label: 'Sport' }, { v: 'cardio', emoji: '🏃', label: 'Cardio' }, { v: 'repos', emoji: '😌', label: 'Repos' }] };

test('nombres au clavier français', () => {
  assert.equal(num('80,2'), 80.2); assert.equal(num(''), 0); assert.equal(num('abc'), 0); assert.equal(num(null), 0);
  assert.equal(kg(80.24), '80,2 kg'); assert.equal(kg(80), '80 kg');
});
test('type de jour : Auto d’abord (ce que l’app déduit), puis 4 types, un seul coché', () => {
  const r = dayRows(DT);
  assert.deepEqual(r.map(x => x.v), ['', 'muscu', 'sport', 'cardio', 'repos']);
  assert.equal(r[0].sub, '🏋️ muscu · prévu'); assert.deepEqual(r.filter(x => x.on).map(x => x.v), ['']);
  assert.deepEqual(dayRows({ ...DT, cur: 'repos' }).filter(x => x.on).map(x => x.v), ['repos']);
  assert.match(dayTypeNote(DT), /±10 %/); assert.match(dayTypeNote({ ...DT, cycle: false }), /mêmes tous les jours/);
});
test('copier : total de ce qui est coché, libellé du bouton', () => {
  const es: CopyEntry[] = [{ i: 0, name: 'Riz', brand: '', g: 200, meal: 'Déjeuner', kcal: 260.4, quick: false }, { i: 1, name: 'Kebab', brand: '', g: 100, meal: '', kcal: 650, quick: true }, { i: 2, name: 'Pomme', brand: '', g: 150, meal: '', kcal: 81, quick: false }];
  assert.deepEqual(copyTotal(es, [true, false, true]), { n: 2, kcal: 341, idx: [0, 2] });
  assert.equal(copyButton(2, 341), 'Copier 2 aliments · 341 kcal'); assert.equal(copyButton(1, 81), 'Copier 1 aliment · 81 kcal'); assert.match(copyButton(0, 0), /Coche/);
  assert.equal(entrySub(es[0]), '200 g · Déjeuner'); assert.equal(entrySub(es[1]), 'ajout rapide');
});
test('ajout rapide : kcal tapées, sinon P×4 + G×4 + L×9', () => {
  assert.deepEqual(quickKcal('650', '', '', ''), { kcal: 650, auto: false });
  assert.deepEqual(quickKcal('', '30', '60', '20'), { kcal: 540, auto: true });
  assert.deepEqual(quickKcal('', '', '', ''), { kcal: 0, auto: true });
  assert.deepEqual(quickKcal('', '12,5', '', ''), { kcal: 50, auto: true });
});
test('poids : 30 à 300 kg au dixième, vide = effacer', () => {
  assert.deepEqual(parseWeight('80,26'), { ok: true, w: 80.3 }); assert.deepEqual(parseWeight(''), { ok: true, w: 0 });
  assert.equal(parseWeight('8').ok, false); assert.equal(parseWeight('802').ok, false); assert.equal(parseWeight('abc').ok, false);
  assert.match(weightMsg({ k: '', today: '', w: null, trend: 79.84, raw: 80, rawK: '' }), /Poids tendance : 79,8 kg/);
  assert.doesNotMatch(weightMsg({ k: '', today: '', w: null, trend: null, raw: null, rawK: null }), /tendance/);
});
test('« Plus » : seulement ce qui sert ce jour-là', () => {
  const keys = (d: Parameters<typeof moreMenu>[0]) => moreMenu(d).map(x => x.key);
  assert.deepEqual(keys({ k: '2026-12-18', today: '2026-12-18', entries: [1], prev: { n: 3 }, weight: null }), ['copy', 'weight', 'fav', 'profile', 'web']);
  assert.deepEqual(keys({ k: '2026-12-19', today: '2026-12-18', entries: [], prev: { n: 0 } }), ['profile', 'web']); // demain : pas de poids, rien à copier ni enregistrer
  assert.equal(moreMenu({ k: '2026-12-18', today: '2026-12-18', entries: [], weight: 80.2 })[0].label, 'Mon poids (80,2 kg)');
});
test('favoris : nom proposé et ligne', () => {
  assert.equal(favDefaultName([{ meal: 'Déjeuner' }, { meal: 'Déjeuner' }]), 'Déjeuner');
  assert.equal(favDefaultName([{ meal: 'Déjeuner' }, { meal: '' }]), 'Ma journée'); assert.equal(favDefaultName([{ meal: '' }]), 'Ma journée');
  assert.equal(favSub({ id: 'a', name: 'x', n: 1, kcal: 99.6, names: [] }), '1 aliment · 100 kcal');
});

// relecture du 20/12 : poids tapé en lb puis retour en kg → affiché au dixième, donnée inchangée si on ne touche à rien
test('poids du corps en kg : affiché au dixième, pas retouché = gardé', () => {
  const w = 180 * 0.45359237;
  assert.equal(weightShown(w, 'kg'), '81,6');
  assert.equal(weightShown(80.2, 'kg'), '80,2');
  assert.equal(weightShown(w, 'lb'), '180');
  assert.deepEqual(parseWeightU('81,6', 'kg', w), { ok: true, w, exact: true });
  assert.deepEqual(parseWeightU('82', 'kg', w), { ok: true, w: 82, exact: false });
  assert.deepEqual(parseWeightU('80,2', 'kg', null), { ok: true, w: 80.2, exact: false });
});
