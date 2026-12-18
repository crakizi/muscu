/// <reference types="node" />
// Base d'aliments (lot L2) : textes de l'app iPhone. Lancer depuis mobile/ : node --test src/data/aliments.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type AlState, etatPill, paysLine, srcWord } from './aliments.ts';

test('pastille CRU / CUIT, rien sinon', () => {
  assert.equal(etatPill('cru'), 'CRU');
  assert.equal(etatPill('cuit'), 'CUIT');
  assert.equal(etatPill(''), '');
  assert.equal(etatPill(undefined), '');
  assert.equal(etatPill(null), '');
});

test('mot de la source dans la liste : marque, mes aliments, récent ; rien pour les tables officielles', () => {
  assert.equal(srcWord('off'), 'produit de marque');
  assert.equal(srcWord('perso'), 'mes aliments');
  assert.equal(srcWord('récent'), 'récent');
  assert.equal(srcWord('ciq'), '');
  assert.equal(srcWord('usda-sr'), '');
  assert.equal(srcWord('base'), '');
  assert.equal(srcWord(undefined), '');
});

test('ligne du pays : « deviné » tant que la personne n’a pas choisi', () => {
  const s: AlState = { pays: 'FR', devine: true, etat: 'ok', n: 3323, ligne: '3 323 aliments · Anses, Table Ciqual 2025 · gardée sur ton appareil', choix: [['FR', 'France']], sources: [], note: '' };
  assert.equal(paysLine(s), '3 323 aliments · Anses, Table Ciqual 2025 · gardée sur ton appareil · deviné d’après ton téléphone');
  assert.equal(paysLine({ ...s, devine: false }), s.ligne);
});
