// Types de série (décision Séance 8 du 18/12) : types en entier + techniques avancées, rest-pause / myo-reps « 6+3+2 ».
// Attendus écrits à la main (pas recopiés de la règle). La copie web (SVR, dev/src/seancerows.js) est comparée par dev/testtypesserie.py.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cellVal, padKey, type PadState } from './pad.ts';
import { afterLog, buildRows, kindName, kindOf, kindPatch, kindSay, parseReps, repsTxt, type RowsIn, setKindPending, TECH, toPend, typeReps, TYPES } from './seance-rows.ts';

const base: RowsIn = { sets: [], pend: null, prev: null, planK: null, planN: 3, sug: null, rr: [8, 12], mt: 'wr', step: 2.5, eq: 'barre', sib: null, bw: 80, start: null, bar: 20 };

test('la feuille : 4 types en entier puis 7 techniques avancées, chacun avec une phrase', () => {
  assert.deepEqual(TYPES.map(x => x[2]), ['Normale', 'Échauffement', 'Drop set', "À l'échec"]);
  assert.deepEqual(TECH.map(x => x[2]), ['Rest-pause', 'Myo-reps', 'Pause', 'Tempo', 'Partielles', 'AMRAP', 'Négatives']);
  for (const x of [...TYPES, ...TECH]) assert.ok(x[3].length > 20 && x[3].endsWith('.'), x[2]);
});

test('les séries déjà notées gardent leur type ; un type inconnu se lit « normale »', () => {
  assert.equal(kindOf({ k: 'd' }), 'd'); assert.equal(kindOf({ k: 'f' }), 'f'); assert.equal(kindOf({}), 'n'); assert.equal(kindOf({ wu: true }), 'w');
  assert.equal(kindOf({ k: 'rp' }), 'rp'); assert.equal(kindOf({ k: 'ng' }), 'ng'); assert.equal(kindOf({ k: 'zz' }), 'n'); assert.equal(kindOf({ wu: true, k: 'rp' }), 'w');
});

test('« 6+3+2 » : total et mini-séries', () => {
  assert.deepEqual(parseReps('6+3+2'), { r: 11, rp: [6, 3, 2] });
  assert.deepEqual(parseReps('8'), { r: 8, rp: null });
  assert.deepEqual(parseReps('6+'), { r: 6, rp: null });
  assert.equal(parseReps(''), null);
  assert.equal(repsTxt(11, [6, 3, 2]), '6+3+2'); assert.equal(repsTxt(8, null), '8'); assert.equal(repsTxt(8, [8]), '8');
  assert.equal(cellVal('rp', '12+4+4'), 20);
});

test('pavé des reps « 6+3+2 » : + entre les mini-séries', () => {
  const go = (st: PadState, keys: string[]) => keys.reduce((s, k) => padKey(s, k, 'rp'), st);
  assert.equal(go({ text: '8', fresh: true }, ['6', '+', '3', '+', '2']).text, '6+3+2');
  assert.equal(go({ text: '8', fresh: true }, ['+', '3']).text, '8+3'); // « + » sur la case grise garde son nombre
  assert.equal(go({ text: '', fresh: false }, ['+']).text, ''); // pas de « + » au début
  assert.equal(go({ text: '6', fresh: false }, ['+', '+', '3']).text, '6+3'); // pas deux « + » de suite
  assert.equal(go({ text: '6+3', fresh: false }, ['⌫', '⌫']).text, '6');
  assert.equal(go({ text: '123', fresh: false }, ['4']).text, '123'); // 3 chiffres au plus par mini-série
  assert.equal(go({ text: '6+0', fresh: false }, ['4']).text, '6+4');
  assert.equal(padKey({ text: '8', fresh: false }, '+', 'r').text, '8'); // case des reps normale : pas de « + »
});

test('tableau : lettre RP, rang des séries de travail, mini-séries affichées', () => {
  const rows = buildRows({ ...base, sets: [{ w: 80, r: 8, wu: false }, { w: 80, r: 11, wu: false, k: 'rp', rp: [6, 3, 2] }], pend: [{ k: 'n' }] });
  assert.deepEqual(rows.map(r => r.label), ['1', 'RP', '3']);
  assert.deepEqual(rows[1].vals.rp, [6, 3, 2]); assert.equal(rows[1].vals.r, 11);
  assert.equal(kindSay(rows[1]), 'Série 2 en Rest-pause'); assert.equal(kindName(rows[1]), 'série 2 · Rest-pause');
  assert.equal(kindName(rows[2]), 'série 3');
});

test('ligne à faire en rest-pause : gris = les mini-séries de la dernière fois', () => {
  const rows = buildRows({ ...base, prev: [{ w: 80, r: 11, wu: false, k: 'rp', rp: [6, 3, 2] }], pend: [{ k: 'rp' }] });
  assert.equal(rows[0].label, 'RP'); assert.deepEqual(rows[0].vals.rp, [6, 3, 2]); assert.equal(rows[0].vals.r, 11); assert.equal(rows[0].typed.r, false);
});

test('noter « 6+3+2 » : r = 11, rp gardé, type écrit', () => {
  let rows = buildRows({ ...base, pend: [{ k: 'rp', w: 80 }] });
  const pend = typeReps(rows, 0, parseReps('6+3+2'));
  assert.deepEqual(pend, [{ k: 'rp', w: 80, r: 11, rp: [6, 3, 2] }]);
  rows = buildRows({ ...base, pend });
  assert.deepEqual(afterLog(rows, 0).set, { w: 80, r: 11, wu: false, k: 'rp', rp: [6, 3, 2] });
  assert.deepEqual(toPend(rows[0]), { k: 'rp', w: 80, r: 11, rp: [6, 3, 2] });
});

test('changer de type : les mini-séries ne restent qu’en rest-pause / myo-reps', () => {
  const rows = buildRows({ ...base, pend: [{ k: 'rp', w: 80, r: 11, rp: [6, 3, 2] }] });
  assert.deepEqual(setKindPending(rows, 0, 'my'), [{ k: 'my', w: 80, r: 11, rp: [6, 3, 2] }]);
  assert.deepEqual(setKindPending(rows, 0, 'n'), [{ k: 'n', w: 80, r: 11 }]);
  const n = buildRows({ ...base, pend: [{ k: 'n', w: 80 }] });
  assert.deepEqual(typeReps(n, 0, parseReps('6+3+2')), [{ k: 'n', w: 80, r: 11 }]); // série normale : seulement le total
  assert.deepEqual(kindPatch({ w: 80, r: 11, wu: false, k: 'rp', rp: [6, 3, 2], rir: 1 }, 'f'), { w: 80, r: 11, wu: false, k: 'f', rir: 1 });
  assert.deepEqual(kindPatch({ w: 80, r: 8, wu: false, k: 'd', rir: 1 }, 'w'), { w: 80, r: 8, wu: true, rir: null });
  assert.deepEqual(kindPatch({ w: 40, r: 10, wu: true, rir: null }, 'n'), { w: 40, r: 10, wu: false, rir: null });
  assert.deepEqual(kindPatch({ w: 80, r: 8, wu: false }, 'tp'), { w: 80, r: 8, wu: false, k: 'tp' });
});
