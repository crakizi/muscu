import assert from 'node:assert/strict';
import { test } from 'node:test';

import { goalTag, nextGoal, realRests, withRir } from './seance-extra.ts';
import { buildRows, type LSet } from './seance-rows.ts';

const S = (o: Partial<LSet> = {}): LSet => ({ w: 80, r: 8, rir: null, wu: false, t: 0, ...o });
const T = 1_700_000_000_000;

test('repos réel : heure de validation, rien sans heure, à la même heure ou après une longue coupure', () => {
  assert.deepEqual(realRests([S({ t: T }), S({ t: T + 130_000 }), S({ t: T + 175_000 })]), ['2:10', '45 s']);
  assert.deepEqual(realRests([S({ t: T }), S({ t: T })]), []);
  assert.deepEqual(realRests([S({ t: undefined }), S({ t: T })]), []);
  assert.deepEqual(realRests([S({ t: T }), S({ t: T + 3 * 3600_000 })]), []);
  assert.deepEqual(realRests([S({ t: T })]), []);
});

test('objectif de la série suivante du programme', () => {
  assert.equal(nextGoal('/4 · dégressive 10-12', [S(), S({ wu: true })]), 'Série 2 sur 4 · dégressive 10-12');
  assert.equal(nextGoal('/4 · 2 échauffements prévus', []), 'Série 1 sur 4 · 2 échauffements prévus');
  assert.equal(nextGoal('/1', [S()]), null);
  assert.equal(nextGoal('', []), null);
  assert.equal(goalTag('/4 · dégressive 10-12', [S()]), 'série 2 : dégressive 10-12');
  assert.equal(goalTag('/4 · 4-6 reps · 1 échauffement prévu', []), 'série 1 : 4-6 reps');
  assert.equal(goalTag('/4', [S()]), null);
});

test('RIR de la dernière fois', () => {
  assert.equal(withRir('80 × 8', { rir: 0 }), '80 × 8 @0');
  assert.equal(withRir('80 × 8', { rir: null }), '80 × 8');
});

// chiffres du 31/12 : même calcul que la montée en charge (montee.ts), à la place des 50, 70 et 85 %
test('échauffement proposé : jamais plus léger que la barre réglée', () => {
  const ramp = (top: number, bar: number | null) => buildRows({ sets: [], pend: [{ k: 'w' }, { k: 'w' }, { k: 'w' }, { k: 'n' }], prev: null, rr: [6, 8], mt: 'wr', step: 2.5, sug: { w: top }, bar }).slice(0, 3).map(r => r.vals.w);
  assert.deepEqual(ramp(30, 20), [20, 25, 25]);
  assert.deepEqual(ramp(30, null), [15, 22.5, 25]);
  assert.deepEqual(ramp(100, 20), [50, 75, 85]);
  assert.deepEqual(ramp(15, 20), [15, 15, 15]); // charge notée sous la barre (barre plus légère à la salle) : jamais au-dessus de la série
});
