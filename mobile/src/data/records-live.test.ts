/// <reference types="node" />
// Records de la séance (06/12), pavé numérique et très gros records. Lancer depuis mobile/ : node --test src/data/records-live.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { type MSet, recordPrior } from './measure.ts';
import { fmtNum, nextCell, padKey, padNum, stepBy, stepLabel } from './pad.ts';
import { capCrossed, RECORD_CAPS } from './record-caps.ts';
import { type Bests, bestsJs, bestsOf, dayRecords, type DSet, priorOf, recGap, recLine, recordBefore, rowRecords } from './records-live.ts';

const D = (w: number, r: number, d: number, o: Partial<DSet> = {}): DSet => ({ w, r, d, ...o });
const day = (n: number) => Date.UTC(2026, 10, n, 12);
const hist: DSet[] = [D(80, 8, day(4)), D(85, 8, day(18)), D(85, 7, day(18)), D(60, 15, day(11)), D(40, 10, day(18), { wu: true })];

test('bestsOf : meilleures séries par type, la plus ancienne à égalité ; priorOf = recordPrior (mêmes maxima)', () => {
  const work = hist.filter(s => !s.wu), b = bestsOf(work);
  assert.deepEqual(b.charge, { w: 85, r: 8, d: day(18) }); assert.deepEqual(b.reps, { w: 60, r: 15, d: day(11) });
  assert.deepEqual(b.volume, { w: 60, r: 15, d: day(11) }); assert.equal(b.n, 4);
  assert.deepEqual(priorOf(b), recordPrior(work));
  assert.equal(priorOf(bestsOf([])), null); // jamais de record la 1re fois
  assert.equal(bestsOf(work, day(12)).n, 2); // depuis une date (meilleur de l'année)
});

test('copie injectée (bestsJs) : mêmes résultats que bestsOf, et passe par JSON', () => {
  const js = vm.runInNewContext(`(${bestsJs})`) as (s: DSet[], since?: number) => Bests;
  const sets: DSet[] = [...hist, D(0, 0, day(20), { sec: 45 }), D(0, 0, day(21), { km: 5, sec: 1500 }), D(10, 8, day(2))];
  assert.deepEqual(JSON.parse(JSON.stringify(js(sets))), JSON.parse(JSON.stringify(bestsOf(sets))));
  assert.deepEqual(JSON.parse(JSON.stringify(js(sets, day(12)))), JSON.parse(JSON.stringify(bestsOf(sets, day(12)))));
});

test('🏆 sur la série validée : record seulement si elle bat toutes les séries d’avant (échauffement hors stats)', () => {
  const best = { all: bestsOf(hist.filter(s => !s.wu)), year: null };
  const sets = [{ w: 50, r: 12, wu: true }, { w: 87.5, r: 8 }, { w: 87.5, r: 8 }, { w: 85, r: 8 }];
  assert.deepEqual(rowRecords({ id: 'bench_press', name: 'DC', sets, best }), [null, 'charge', null, null]); // la 2e égale : pas un record
  assert.deepEqual(rowRecords({ id: 'x', name: 'X', sets: [{ w: 100, r: 8 }], best: { all: null, year: null } }), [null]); // 1re fois
});

test('« avant » du bandeau et de la bulle : séances d’avant ou plus tôt aujourd’hui ; écart en clair', () => {
  const h = bestsOf(hist.filter(s => !s.wu));
  const before = recordBefore('charge', h, []); assert.deepEqual(before, { w: 85, r: 8, d: day(18) });
  assert.equal(recLine(before, { w: 87.5, r: 8 }), '85 × 8 (18 nov.) → 87,5 × 8');
  assert.equal(recGap('charge', before, { w: 87.5, r: 8 }), '+2,5 kg');
  assert.deepEqual(recordBefore('charge', h, [{ w: 87.5, r: 8 }]), { w: 87.5, r: 8, d: null }); // plus tôt aujourd'hui
  assert.equal(recGap('reps', { w: 60, r: 15, d: 1 }, { w: 60, r: 17 }), '+2 reps');
});

test('Records du jour : 🥇 tous les temps, 🥈 meilleur de l’année, un par exercice et par type', () => {
  const old: DSet[] = [D(100, 8, Date.UTC(2025, 0, 10)), D(60, 15, Date.UTC(2025, 0, 10)), D(80, 8, day(1))];
  const best = { all: bestsOf(old), year: bestsOf(old, Date.UTC(2025, 11, 6)) };
  const recs = dayRecords([{ id: 'bench_press', name: 'Développé couché', sets: [{ w: 70, r: 12 }, { w: 102.5, r: 3 }], best }]);
  // 70 × 12 : reps max de l'année (pas de tous les temps : 60 × 15 en 2025) ; 102,5 × 3 : charge max de tous les temps
  assert.deepEqual(recs.map(r => [r.medal, r.kind, r.after.w]), [['gold', 'charge', 102.5], ['silver', 'reps', 70]]);
  assert.equal(recs[1].before?.w, 80); assert.equal(recs[1].before?.r, 8); // avant : le meilleur de l'année
  // deux records de suite dans la même séance : « avant » = le record d'avant la séance, pas la série d'un peu plus tôt
  const two = dayRecords([{ id: 'x', name: 'X', sets: [{ w: 27.5, r: 7 }, { w: 30, r: 7 }], best: { all: bestsOf([D(25, 7, day(30))]), year: null } }]);
  assert.equal(two.length, 1); assert.equal(two[0].after.w, 30); assert.equal(two[0].before?.w, 25); assert.equal(recGap('charge', two[0].before, two[0].after), '+5 kg');
});

test('pavé : la 1re touche remplace le gris ; virgule, ⌫, reps entières, 2 décimales', () => {
  assert.deepEqual(padKey({ text: '85', fresh: true }, '9', 'w'), { text: '9', fresh: false });
  assert.deepEqual(padKey({ text: '8', fresh: false }, '7', 'w'), { text: '87', fresh: false });
  assert.deepEqual(padKey({ text: '87', fresh: false }, ',', 'w'), { text: '87,', fresh: false });
  assert.deepEqual(padKey({ text: '87,25', fresh: false }, '5', 'w'), { text: '87,25', fresh: false });
  assert.deepEqual(padKey({ text: '8', fresh: false }, ',', 'r'), { text: '8', fresh: false });
  assert.deepEqual(padKey({ text: '85', fresh: true }, '⌫', 'w'), { text: '', fresh: false });
  assert.deepEqual(padKey({ text: '0', fresh: false }, '5', 'r'), { text: '5', fresh: false });
  assert.equal(padNum('87,5'), 87.5); assert.equal(padNum(''), null);
  assert.equal(stepBy(85, 2.5, 1), 87.5); assert.equal(stepBy(1, 2.5, -1), 0); assert.equal(stepLabel(2.5, -1), '− 2,5'); assert.equal(fmtNum(87.5), '87,5');
  assert.deepEqual(nextCell(['w', 'r'], [2, 3], { row: 2, field: 'w' }), { row: 2, field: 'r' });
  assert.deepEqual(nextCell(['w', 'r'], [2, 3], { row: 2, field: 'r' }), { row: 3, field: 'w' });
  assert.equal(nextCell(['w', 'r'], [2, 3], { row: 3, field: 'r' }), null);
});

test('très gros records : palier rond franchi pour la 1re fois (jamais à la toute 1re séance, une fois par palier)', () => {
  assert.equal(capCrossed('bench_press', 100, 1, 97.5, 0), 100);
  assert.equal(capCrossed('bench_press', 100, 1, 100, 0), null); // déjà fait
  assert.equal(capCrossed('bench_press', 102.5, 3, 97.5, 100), null); // déjà franchi plus tôt aujourd'hui
  assert.equal(capCrossed('bench_press', 100, 5, null, 0), null); // aucune séance d'avant
  assert.equal(capCrossed('squat', 205, 1, 175, 0), 200); // le plus haut palier franchi
  assert.equal(capCrossed('curl', 100, 5, 20, 0), null);
  assert.ok(Object.values(RECORD_CAPS).every(c => c.caps.every((v, k) => k === 0 || v > c.caps[k - 1])));
});

const _m: MSet = { w: 1 }; void _m;
