/// <reference types="node" />
// Date de la séance et « Noter une séance passée » (parité web, lot 3, 17/12/2026). Lancer depuis mobile/ : node --test src/data/past-day.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clampDay, dayLabel, keyOf, parseDay, shiftDay } from './past-day.ts';

test('jour ↔ date, heure locale (jamais le jour d’avant)', () => {
  assert.equal(keyOf(new Date(2026, 11, 5, 0, 5)), '2026-12-05'); assert.equal(keyOf(new Date(2026, 11, 5, 23, 55)), '2026-12-05');
  assert.equal(keyOf(parseDay('2026-03-29')), '2026-03-29'); assert.equal(parseDay('2026-03-29').getHours(), 12); // midi : pas de surprise au changement d'heure
});
test('décaler d’un jour, fins de mois et changement d’heure compris', () => {
  assert.equal(shiftDay('2026-12-01', -1), '2026-11-30'); assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
  assert.equal(shiftDay('2026-03-29', -1), '2026-03-28'); assert.equal(shiftDay('2026-10-25', 1), '2026-10-26');
});
test('jamais demain ; valeur illisible = aujourd’hui', () => {
  assert.equal(clampDay('2026-12-18', '2026-12-17'), '2026-12-17'); assert.equal(clampDay('2026-12-10', '2026-12-17'), '2026-12-10');
  assert.equal(clampDay('', '2026-12-17'), '2026-12-17'); assert.equal(clampDay('1969-12-31', '2026-12-17'), '2026-12-17');
});
test('le jour en clair', () => {
  assert.equal(dayLabel('2026-12-17', '2026-12-17'), 'aujourd’hui'); assert.equal(dayLabel('2026-12-16', '2026-12-17'), 'hier');
  assert.equal(dayLabel('2026-12-12', '2026-12-17'), 'sam. 12 déc.'); assert.equal(dayLabel('2025-12-31', '2026-12-17'), 'mer. 31 déc. 2025');
});
