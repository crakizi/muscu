/// <reference types="node" />
// Profil nutrition (lot L3) : textes de l'écran natif. Lancer depuis mobile/ : node --test src/data/profil-nut.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allergySummary, extraSummary, inviteText, parseAmount, storeChoices, toggle, type PnState } from './profil-nut.ts';

const base: PnState = {
  sex: 'm', diet: 'tout', avoid: [], avoidTxt: '', allergies: [], budget: null, stores: [], kitchen: [], missing: [], cur: 'EUR', curSym: '€',
  lists: { sexes: [['m', 'Homme'], ['f', 'Femme'], ['', 'Non précisé']], diets: [['tout', 'De tout']], avoid: [['porc', 'Porc']],
    allergens: [['lait', 'Lait'], ['gluten', 'Gluten']], kitchen: [['four', 'Four']], stores: ['Lidl', 'Aldi'] },
};

test('toggle : ajoute puis retire', () => {
  assert.deepEqual(toggle([], 'lait'), ['lait']);
  assert.deepEqual(toggle(['lait', 'gluten'], 'lait'), ['gluten']);
});
test('allergies : « aucune » ou les noms', () => {
  assert.equal(allergySummary(base), 'aucune');
  assert.equal(allergySummary({ ...base, allergies: ['lait', 'gluten'] }), 'Lait, Gluten');
});
test('courses et cuisine : résumé', () => {
  assert.equal(extraSummary(base), 'budget, magasins, matériel');
  assert.equal(extraSummary({ ...base, budget: { amount: 45.5, per: 'semaine', cur: 'EUR' }, stores: ['Lidl', 'Aldi'], kitchen: ['four'] }), '45,5 € par semaine · 2 magasins · 1 appareil');
});
test('budget : virgule acceptée, vide = retiré', () => {
  assert.equal(parseAmount('45,5'), 45.5);
  assert.equal(parseAmount('60 €'), 60);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('0'), null);
});
test('invitation seulement s’il manque quelque chose', () => {
  assert.equal(inviteText(base), '');
  assert.equal(inviteText({ ...base, missing: ['sexe', 'âge'] }), 'Indique ton sexe, âge pour qu’ils soient calculés pour toi.');
});
test('magasins : proposés puis ajoutés à la main', () => {
  assert.deepEqual(storeChoices({ ...base, stores: ['Aldi', 'Épicerie du coin'] }).map(x => x[0]), ['Lidl', 'Aldi', 'Épicerie du coin']);
});
