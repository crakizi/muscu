/// <reference types="node" />
// « Récupérer mon historique » (23/12) : sur l'iPhone, l'assistant est la page web du Profil ; ses règles (dev/src/recuperer.js)
// lisent le texte décodé par import-file.ts. On vérifie ici, sans navigateur, la chaîne complète de l'iPhone :
// octets du fichier → decodeBytes → IMP.read → IMP.group (séances, kg pleine précision), avec des attendus écrits à la main.
// Lancer depuis mobile/ : node --experimental-strip-types --test src/data/import-histo.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { decodeBytes } from './import-file.ts';

const IMP = createRequire(import.meta.url)(new URL('../../../dev/src/recuperer.js', import.meta.url).pathname);
const load = (f: string) => IMP.read(decodeBytes(new Uint8Array(readFileSync(new URL(`../../../dev/exemples-import/${f}`, import.meta.url)))));
const LB = 0.45359237;
const sets = (w: any, i: number) => w.ex[i].sets.map((s: any) => [s.w, s.r]);

test('séries par ligne, virgule, sans unité : 3 séances, échauffement absent, durée « 1h 5m », RPE → RIR', () => {
  const R = load('series-nom-exercice-virgule.csv'); assert.equal(R.reader, 'csvSeriesNomExercice');
  const ws = IMP.group(R.sets); assert.equal(ws.length, 3);
  assert.equal(ws[0].name, 'Push A'); assert.equal(ws[0].end - ws[0].start, 65 * 60000);
  assert.deepEqual(sets(ws[0], 0), [[60, 10], [80, 8], [80, 7]]);
  assert.deepEqual(ws[0].ex[0].sets.map((s: any) => s.rir ?? null), [null, 2, 1]);
  assert.equal(ws[0].notes, 'Séance du jeudi, bonne énergie');
  assert.equal(ws[0].ex[2].sets[0].sec, 60); // gainage : 60 s
  assert.equal(ws[2].ex[2].sets[0].km, 3.2);
  assert.deepEqual(IMP.unitInfo(R.sets), { said: false, units: ['?'] }); // unité pas écrite : on demande
  assert.equal(IMP.weird(ws).length, 1); // squat 800 kg montré, pas corrigé
  assert.equal(IMP.weird(ws)[0].s.w, 800);
});
test('« C\'était en lb ? » : tout est converti en kg pleine précision', () => {
  const ws = IMP.group(load('series-nom-exercice-virgule.csv').sets, { unit: 'lb' });
  assert.equal(ws[0].ex[0].sets[1].w, 80 * LB);
});
test('séries par ligne, point-virgule, colonne d\'unité : échauffement W, dégressive D, « Rest Timer » laissé, lbs et miles', () => {
  const R = load('series-nom-exercice-pointvirgule.csv'), ws = IMP.group(R.sets);
  assert.equal(ws.length, 2);
  const b = ws[0].ex[0].sets; assert.equal(b.length, 4);
  assert.equal(b[0].wu, true); assert.equal(b[3].k, 'd'); assert.equal(b[1].rir, 2); // RPE 8,5 → RIR 2 (arrondi)
  assert.equal(ws[0].ex[1].sets[0].w, 65.5); assert.equal(ws[0].notes, 'Bonne séance; dos ok'); assert.equal(ws[0].end - ws[0].start, 44 * 60000);
  assert.equal(ws[1].ex[0].sets[0].w, 225 * LB); assert.equal(ws[1].end - ws[1].start, 62 * 60000);
  assert.ok(Math.abs(ws[1].ex[2].sets[0].km - 5 * 1.609344) < 1e-9);
});
test('titre + début : dates « 15 Dec 2024, 18:30 », index 0, échauffement, échec, dégressive, fin lue', () => {
  const R = load('series-titre-debut.csv'); assert.equal(R.reader, 'csvSeriesTitreDebut');
  const ws = IMP.group(R.sets); assert.equal(ws.length, 2);
  const d = new Date(ws[0].start); assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()], [2024, 11, 15, 18, 30]);
  assert.equal(ws[0].end - ws[0].start, 72 * 60000);
  const b = ws[0].ex[0].sets; assert.equal(b[0].wu, true); assert.equal(b[2].k, 'f'); assert.equal(b[2].rir, 0);
  assert.equal(ws[0].ex[1].sets[1].k, 'd'); assert.equal(ws[0].ex[1].sets[1].w, 17.5);
  assert.equal(ws[1].notes, 'Matin, à jeun');
});
test('titre + début en livres : 185 lb → 83,9145 kg, 2 miles → km', () => {
  const ws = IMP.group(load('series-titre-debut-lbs.csv').sets);
  assert.equal(ws[0].ex[0].sets[0].w, 185 * LB); assert.ok(Math.abs(ws[0].ex[1].sets[0].km - 2 * 1.609344) < 1e-9);
});
test('fait / prévu : heure UTC, échauffement 1/0, unité par ligne (lb et kg), heure de chaque série', () => {
  const R = load('series-fait-prevu.csv'); assert.equal(R.reader, 'csvSeriesFaitPrevu');
  const ws = IMP.group(R.sets); assert.equal(ws.length, 1);
  assert.equal(ws[0].start, Date.UTC(2024, 10, 2, 9, 15));
  const sq = ws[0].ex[0].sets; assert.equal(sq[0].wu, true); assert.equal(sq[1].w, 135 * LB); assert.equal(sq[2].r, 4); assert.equal(sq[2].rir, 2);
  assert.equal(ws[0].ex[1].sets[0].w, 60); assert.equal(ws[0].ex[1].sets[0].t, Date.UTC(2024, 10, 2, 9, 31));
});
test('un tableau libre : colonnes devinées (FR), « 4 séries de 8 » → 4 séries, jj/mm/aaaa, durée inconnue = rien d\'inventé', () => {
  const R = load('tableau-libre.csv'); assert.equal(R.reader, 'tableau'); assert.equal(R.ok, true);
  assert.deepEqual(R.cols, { date: 0, exercice: 1, nbs: 2, reps: 3, charge: 4, note: 5 });
  const ws = IMP.group(R.sets); assert.equal(ws.length, 3);
  assert.equal(ws[0].ex[0].sets.length, 4); assert.equal(ws[0].ex[1].sets.length, 3);
  const d = new Date(ws[0].start); assert.deepEqual([d.getDate(), d.getMonth(), d.getFullYear()], [2, 8, 2022]);
  assert.equal(ws[0].end, ws[0].start); assert.equal(ws[2].ex[0].sets[0].w, 72.5);
});
test('doublons : une séance qui commence à moins d\'une minute d\'une séance déjà là', () => {
  const ws = IMP.group(load('series-titre-debut.csv').sets);
  assert.deepEqual(IMP.dups(ws, [ws[0].start + 30000]).map((w: any) => w.name), ['Push Day']);
  assert.deepEqual(IMP.dups(ws, [ws[0].start + 61000]), []);
});
test('noms courants → nos exercices (anglais, français, espagnol)', () => {
  assert.equal(IMP.tableId('Bench Press (Barbell)'), 'bench_press');
  assert.equal(IMP.tableId('Lat Pulldown (Cable)'), 'lat_pulldown_pron');
  assert.equal(IMP.tableId('Développé couché'), 'bench_press');
  assert.equal(IMP.tableId('Sentadilla'), 'squat');
  assert.equal(IMP.tableId('Mon exo spécial'), null);
});
