/// <reference types="node" />
// Scanner, produit inconnu : vérification de l'étiquette saisie à la main (lot L0, 18/12).
// Lancer depuis mobile/ : node --test src/data/label.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { labelCheck, labelNum } from './label.ts';

const ok = { name: 'Yaourt grec', kcal: '97', p: '9', c: '3,6', f: '5' };

test('les virgules françaises sont lues, le vide reste vide', () => {
  assert.equal(labelNum('3,6'), 3.6);
  assert.equal(labelNum(' 12.5 '), 12.5);
  assert.equal(labelNum(''), null);
  assert.equal(labelNum(undefined), null);
  assert.ok(Number.isNaN(labelNum('abc')));
  assert.ok(Number.isNaN(labelNum('-3')));
});
test('une étiquette complète donne les valeurs pour 100 g, facultatifs à 0', () => {
  const r = labelCheck(ok);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.name, 'Yaourt grec');
    assert.deepEqual(r.per100, { kcal: 97, p: 9, c: 3.6, f: 5, fib: 0, sugar: 0, satfat: 0, salt: 0 });
  }
});
test('fibres, sucres et sel facultatifs sont gardés', () => {
  const r = labelCheck({ ...ok, fib: '1,2', sugar: '3,6', salt: '0,1' });
  assert.ok(r.ok && r.per100.fib === 1.2 && r.per100.sugar === 3.6 && r.per100.salt === 0.1);
});
test('nom manquant, valeur manquante : on dit laquelle', () => {
  assert.deepEqual(labelCheck({ ...ok, name: '  ' }), { ok: false, field: 'name', msg: 'Donne un nom au produit.' });
  const r = labelCheck({ ...ok, f: '' });
  assert.equal(r.ok, false); if (!r.ok) assert.equal(r.field, 'f');
});
test('0 est accepté (pas de lipides)', () => {
  assert.ok(labelCheck({ ...ok, f: '0' }).ok);
});
test('chiffres impossibles refusés', () => {
  const big = labelCheck({ ...ok, kcal: '1200' }); assert.equal(big.ok, false); if (!big.ok) assert.equal(big.field, 'kcal');
  const sum = labelCheck({ ...ok, p: '50', c: '40', f: '20' }); assert.equal(sum.ok, false); if (!sum.ok) assert.equal(sum.field, 'p');
  const sug = labelCheck({ ...ok, sugar: '10' }); assert.equal(sug.ok, false); if (!sug.ok) assert.equal(sug.field, 'sugar');
  const txt = labelCheck({ ...ok, p: 'neuf' }); assert.equal(txt.ok, false);
});
test('nom trop long coupé à 80 signes', () => {
  const r = labelCheck({ ...ok, name: 'a'.repeat(120) });
  assert.ok(r.ok && r.name.length === 80);
});
