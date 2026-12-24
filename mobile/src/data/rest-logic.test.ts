/// <reference types="node" />
// Minuteur de repos : textes de la notification, fin en retard, reprise après fermeture de l'app.
// Lancer depuis mobile/ : node --test src/data/rest-logic.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expliquer, hhmm, isLateEnd, nextLabel, restoreRest, startTitle } from './rest-logic.ts';

const at = (h: number, m: number) => new Date(2026, 10, 29, h, m, 30).getTime();

test('notification du début : heure de fin et exercice suivant', () => {
  assert.equal(hhmm(at(21, 16)), '21:16');
  assert.equal(hhmm(at(9, 5)), '09:05');
  assert.equal(startTitle(at(21, 16)), 'Repos jusqu’à 21:16');
  assert.equal(nextLabel('Élévations latérales', 3), 'Élévations latérales · série 3 ensuite');
});

test('fin vue tout de suite = son + vibration ; vue en retard (app fermée) = rien de plus', () => {
  const end = at(21, 16);
  assert.equal(isLateEnd(end + 250, end), false);
  assert.equal(isLateEnd(end + 2900, end), false);
  assert.equal(isLateEnd(end + 60000, end), true);
});

test('reprise au lancement : seulement un repos encore en cours', () => {
  const now = at(21, 15);
  assert.deepEqual(restoreRest({ end: now + 30000, total: 105, exId: 'lat_raise_cable', label: 'x' }, now), { id: now - 75000, end: now + 30000, total: 105, exId: 'lat_raise_cable', label: 'x' });
  assert.equal(restoreRest({ id: 7, end: now + 1000, total: 60 }, now)?.id, 7); // carte de l'écran verrouillé : c'est toujours CE repos
  assert.equal(restoreRest({ end: now - 1000, total: 105 }, now), null); // déjà fini : la notification a sonné
  assert.equal(restoreRest(null, now), null);
  assert.equal(restoreRest({ end: 'demain' }, now), null);
  assert.deepEqual(restoreRest({ end: now + 1000, total: 60 }, now), { id: now - 59000, end: now + 1000, total: 60, exId: '', label: '' });
});

test('autorisation des notifications : expliquée avant la question de l’iPhone, une seule fois', () => {
  assert.equal(expliquer({ granted: false, canAskAgain: true }, false), true);
  assert.equal(expliquer({ granted: false, canAskAgain: true }, true), false); // « Non merci » : on n'insiste pas
  assert.equal(expliquer({ granted: true, canAskAgain: true }, false), false);
  assert.equal(expliquer({ granted: false, canAskAgain: false }, false), false); // refusé dans l'iPhone : la question ne s'affiche plus
});
