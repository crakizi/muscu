/// <reference types="node" />
// Catalogue d'exercices injecté par le pont tant que l'app web publiée ne l'a pas (30/11).
// Lancer depuis mobile/ : node --test src/data/exlib-inject.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { exlibInject } from './exlib-inject.ts';

const data = JSON.parse(readFileSync(new URL('./exlib.json', import.meta.url), 'utf8'));
// exécute le code injecté dans une fausse page : window, EX (const globale du moteur), render
const run = (EX: Record<string, any>) => {
  const win: Record<string, any> = {}; let renders = 0;
  new Function('window', 'EX', 'render', exlibInject(data))(win, EX, () => { renders++; });
  return { win, renders };
};

test('ajoute tout le catalogue dans EX (768 de la base + fiches sans image), en français, sans toucher aux nôtres', () => {
  const ours = { id: 'lat_raise_db', name: 'Élévation latérale haltères', prim: ['delt_lat'] };
  const EX: Record<string, any> = { lat_raise_db: ours };
  const { win, renders } = run(EX);
  assert.equal(Object.keys(EX).filter(k => k.startsWith('f_') && !k.startsWith('f_cat_')).length, 768);
  assert.equal(Object.keys(EX).filter(k => k.startsWith('f_')).length, data.lib.length);
  assert.equal(EX.lat_raise_db, ours);
  assert.equal(EX.f_Barbell_Curl.name, 'Curl barre');
  assert.deepEqual(EX.f_Barbell_Curl.prim, ['biceps_long', 'biceps_short']);
  assert.equal(EX.f_Barbell_Curl.cat, 'Biceps');
  assert.equal(EX.f_Barbell_Curl.img, 'Barbell_Curl');
  assert.equal(EX.f_Barbell_Curl.lib, true);
  assert.ok(EX.f_Barbell_Curl.cues.length >= 2 && EX.f_Barbell_Curl.cues.length <= 3); // consignes « Bien le faire » en français (1b)
  assert.ok(win.EX_EN.lat_raise_db.includes('Side Lateral Raise'));
  assert.equal(win.EX_EQ.bench_press, 'barre'); // matériel de nos exercices (pastilles de la recherche)
  assert.equal(renders, 1); // l'écran se redessine : une séance passée avec un exercice f_ montre son nom français
});

test('un exercice sans photo dans la base n’a pas d’image (jamais de cadre vide)', () => {
  const EX: Record<string, any> = {};
  run(EX);
  assert.equal(EX.f_Kettlebell_Halo.img, null);
  assert.equal(EX.f_Barbell_Curl.img, 'Barbell_Curl');
});

test('une erreur dans le catalogue ne casse pas le reste du pont', () => {
  const EX = new Proxy({}, { set() { throw new Error('EX en lecture seule'); } });
  assert.doesNotThrow(() => run(EX as Record<string, any>));
});

test('ne remplace jamais un exercice déjà présent avec le même id', () => {
  const EX: Record<string, any> = { f_Plank: { id: 'f_Plank', name: 'Déjà là' } };
  run(EX);
  assert.equal(EX.f_Plank.name, 'Déjà là');
});

test('le code injecté est gardé par typeof EX_LIB (rien à faire si le web publié a déjà le catalogue)', () => {
  assert.match(exlibInject(data), /^try \{ if \(typeof EX_LIB === 'undefined'/);
});

test('fiches du catalogue (09/12) : sans image, avec consignes et étiquettes', () => {
  const EX: Record<string, any> = {};
  run(EX);
  const cat = Object.keys(EX).filter(k => k.startsWith('f_cat_'));
  assert.ok(cat.length >= 650, `${cat.length} fiches`);
  for (const k of cat) {
    const x = EX[k];
    assert.equal(x.img, null); // place réservée à l'image : jamais de cadre cassé
    assert.ok(x.cues.length >= 4 && x.cues[x.cues.length - 1].startsWith('À éviter'));
    assert.ok([1, 2, 3].includes(x.niv) && x.fam && x.cat2 && x.lieux.length);
  }
});

test('les étiquettes du catalogue s’ajoutent aux exercices déjà présents sans changer leur nom', () => {
  const ours = { id: 'bench_press', name: 'Développé couché barre', prim: ['pec_mid'] };
  const EX: Record<string, any> = { bench_press: ours };
  run(EX);
  assert.equal(EX.bench_press.name, 'Développé couché barre');
  assert.equal(EX.bench_press.fam, 'Développé couché');
});
