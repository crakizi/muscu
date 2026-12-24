// Liens muscu://… de la carte et des widgets (24/12) — cd mobile && node --test src/data/liens.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LIEN_FIN, LIEN_SEANCE } from './carte.ts';
import { Liens, lireLien } from './liens.ts';

test('les liens de la carte', () => { assert.deepEqual(lireLien(LIEN_FIN), { k: 'terminer' }); assert.deepEqual(lireLien(LIEN_SEANCE), { k: 'seance' }); assert.deepEqual(lireLien('muscu:///seance'), { k: 'seance' }); });
test('les liens des widgets', () => {
  assert.deepEqual(lireLien('muscu://commencer/Pecs%20%2F%20Dos%20A'), { k: 'commencer', nom: 'Pecs / Dos A' }); assert.deepEqual(lireLien('muscu://commencer'), { k: 'onglet', v: 'workout' });
  assert.deepEqual(lireLien('muscu://ajout/photo'), { k: 'ajout', mode: 'photo' }); assert.deepEqual(lireLien('muscu://ajout'), { k: 'ajout', mode: '' }); assert.deepEqual(lireLien('muscu://cuisine'), { k: 'onglet', v: 'fridge' });
});
test('lien inconnu ou abîmé : rien', () => { for (const x of ['', null, undefined, 'https://exemple.fr/seance', 'muscu://', 'muscu://supprimer', 'muscu://commencer/%E0%A4%A', 'muscu://ajout/<b>'].slice(0, 7)) assert.equal(lireLien(x), null, String(x)); assert.deepEqual(lireLien('muscu://ajout/<b>'), { k: 'ajout', mode: '' }); });
test('retenu une seule fois, 30 secondes au plus', () => { let n = 0; const off = Liens.subscribe(() => n++); Liens.poser({ k: 'seance' }, 1000); assert.equal(n, 1); assert.deepEqual(Liens.prendre(2000), { k: 'seance' }); assert.equal(Liens.prendre(2000), null); Liens.poser({ k: 'terminer' }, 1000); assert.equal(Liens.prendre(40000), null); off(); });
