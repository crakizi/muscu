/// <reference types="node" />
// Bande des jours du journal Nutrition (19/12) : mêmes règles que le web (weekStripHTML, maxPlanDay, dayNav).
// Lancer depuis mobile/ : node --experimental-strip-types --test src/data/week-strip.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canNextWeek, dayMark, keyAdd, maxPlanDay, weekCells, weekGo, weekStart, type WkIn } from './week-strip.ts';

// samedi 19 décembre 2026 : la semaine va du lundi 14 au dimanche 20 (« L 14 M 15 M 16 J 17 V 18 S 19 D 20 » du web)
const TODAY = '2026-12-19';

test('dates : jours, changements de mois et d’année, sans fuseau horaire', () => {
  assert.equal(keyAdd('2026-12-31', 1), '2027-01-01');
  assert.equal(keyAdd('2026-03-01', -1), '2026-02-28');
  assert.equal(keyAdd('2028-03-01', -1), '2028-02-29');
  assert.equal(keyAdd('2026-03-29', 1), '2026-03-30'); // passage à l'heure d'été en France
  assert.equal(keyAdd('2026-10-25', 1), '2026-10-26'); // retour à l'heure d'hiver
});

test('semaine du lundi au dimanche', () => {
  assert.equal(weekStart('2026-12-14'), '2026-12-14'); // lundi
  assert.equal(weekStart(TODAY), '2026-12-14'); // samedi
  assert.equal(weekStart('2026-12-20'), '2026-12-14'); // dimanche : encore la même semaine
  assert.equal(weekStart('2027-01-01'), '2026-12-28'); // semaine à cheval sur deux années
  const c = weekCells(TODAY, TODAY);
  assert.deepEqual(c.map(x => `${x.letter} ${x.num}`), ['L 14', 'M 15', 'M 16', 'J 17', 'V 18', 'S 19', 'D 20']);
});

test('jour choisi, aujourd’hui, jours à venir', () => {
  const c = weekCells('2026-12-16', TODAY);
  assert.deepEqual(c.filter(x => x.on).map(x => x.k), ['2026-12-16']);
  assert.deepEqual(c.filter(x => x.today).map(x => x.k), [TODAY]);
  assert.deepEqual(c.filter(x => x.fut).map(x => x.k), ['2026-12-20']);
  assert.equal(c[5].label, 'samedi 19, aujourd’hui');
});

test('on va jusqu’à la fin de la semaine prochaine, pas plus loin', () => {
  assert.equal(maxPlanDay(TODAY), '2026-12-27');
  assert.equal(canNextWeek(TODAY, TODAY), true); // semaine prochaine : ouverte
  assert.equal(canNextWeek('2026-12-22', TODAY), false); // déjà la semaine prochaine
  assert.equal(weekCells('2026-12-22', TODAY).some(x => x.dis), false); // 21 → 27 : tous ouverts
  assert.equal(weekGo(TODAY, 1, TODAY), '2026-12-26');
  assert.equal(weekGo('2026-12-27', 1, TODAY), '2026-12-27'); // bloqué au dernier jour permis (comme dayNav du web)
  assert.equal(weekGo(TODAY, -1, TODAY), '2026-12-12');
  assert.equal(weekGo('2026-12-01', -1, TODAY), '2026-11-24'); // passé : sans limite
});

test('repères des jours : ✓ objectif à ±10 %, • hors objectif, ○ prévu, rien = rien noté', () => {
  const wk: WkIn = { tk: 2500, days: [
    { k: '2026-12-14', n: 4, kcal: 2400 }, // dans l'objectif
    { k: '2026-12-15', n: 3, kcal: 2750 }, // pile 10 % au-dessus : dans l'objectif
    { k: '2026-12-16', n: 2, kcal: 1900 }, // hors objectif
    { k: '2026-12-17', n: 0, kcal: 0 },
    { k: '2026-12-18', n: 1, kcal: 3000 },
    { k: '2026-12-19', n: 2, kcal: 900 }, // aujourd'hui, pas fini : hors objectif (comme le web)
    { k: '2026-12-20', n: 1, kcal: 600 }, // demain, déjà prévu
  ] };
  assert.deepEqual(weekCells(TODAY, TODAY, wk).map(x => x.mark), ['✓', '✓', '•', '', '•', '•', '○']);
  assert.equal(weekCells(TODAY, TODAY, wk)[0].label, 'lundi 14, dans l’objectif');
  assert.equal(dayMark({ k: TODAY, n: 3, kcal: 2000 }, TODAY, TODAY, 0), '•'); // pas d'objectif : jamais ✓
  assert.deepEqual(weekCells(TODAY, TODAY, null).map(x => x.mark), ['', '', '', '', '', '', '']); // ancienne app web : pas de repères
});
