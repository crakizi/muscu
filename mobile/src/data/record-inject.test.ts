/// <reference types="node" />
// Copie ES5 de recordPrior injectée par le pont (records de la séance iPhone, bloc 3, 03/12) : mêmes maxima et mêmes records que
// measure.ts sur les cas communs (measure.cases.json), et passe par JSON (le pont envoie la vue en JSON).
// Lancer depuis mobile/ : node --test src/data/record-inject.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { type MSet, type Mt, type Prior, recordKind, recordPrior } from './measure.ts';
import { recordPriorJs } from './record-inject.ts';

const C = JSON.parse(readFileSync(new URL('./measure.cases.json', import.meta.url), 'utf8')) as { rec: { why: string; mt: Mt; prior: MSet[] | null; s: MSet; kind: string | null }[] };
const injected = vm.runInNewContext(`(${recordPriorJs})`) as (sets: MSet[]) => Prior;
const viaJson = (sets: MSet[]) => JSON.parse(JSON.stringify(injected(sets))) as Prior;

for (const c of C.rec.filter(c => c.prior)) test(`pont : ${c.why}`, () => {
  assert.deepEqual(viaJson(c.prior!), JSON.parse(JSON.stringify(recordPrior(c.prior!))));
  assert.equal(recordKind(c.s, viaJson(c.prior!), c.mt), c.kind);
});
test('pont : séries d’avant mêlées (charge, reps, durée) → mêmes maxima que recordPrior', () => {
  const sets: MSet[] = [{ w: 100, r: 5 }, { w: 60, r: 15 }, { w: 0, r: 0, sec: 40 }, { w: 80, r: 12, wu: true }];
  assert.deepEqual(viaJson(sets), JSON.parse(JSON.stringify(recordPrior(sets))));
  assert.deepEqual(viaJson([]), { nR: 0, maxW: 0, maxR: 0, maxVol: 0, minAid: null, maxSec: 0, maxKm: 0 });
});
