/// <reference types="node" />
// Types de mesure (livraison 3b du bloc Exercices, 30/11) : mêmes cas que l'app web (dev/testmesure.py).
// Lancer depuis mobile/ : node --test src/data/measure.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { curveLabel, fmtSec, fmtSet, fmtShort, isWorkSet, type Mt, type MSet, recordNote, scoreUnit, setCmp, setScore, sugM, sugPillM, volLabel, volM } from './measure.ts';

type Case = { mt: Mt; s: MSet };
const C = JSON.parse(readFileSync(new URL('./measure.cases.json', import.meta.url), 'utf8')) as {
  bw: number; dur: [number, string][];
  fmt: (Case & { set: string; short: string })[];
  cmp: { why: string; mt: Mt; cur: MSet; prev: MSet | null; g: 1 | 0 | -1 | null }[];
  score: (Case & { v: number; unit: string; note: string })[];
  labels: Record<Mt, string>; volLabels: Record<Mt, string>;
  work: { why: string; s: MSet; ok: boolean }[];
  vol: { mt: Mt; sets: MSet[]; v: number }[];
  sug: { why: string; mt: Mt; last: MSet[] | null; rr: [number, number]; inc: number; kind: string; up: boolean; goal: string; w: number | null; sec: number | null; km: number | null }[];
};

test('durées : 45 s, 1:30, 1:02:05', () => { for (const [v, s] of C.dur) assert.equal(fmtSec(v), s, String(v)); });
for (const c of C.fmt) test(`affichage ${c.mt} ${JSON.stringify(c.s)}`, () => { assert.equal(fmtSet(c.s, c.mt), c.set); assert.equal(fmtShort(c.s, c.mt), c.short); });
for (const c of C.cmp) test(c.why, () => assert.equal(setCmp(c.cur, c.prev, c.mt, C.bw), c.g));
for (const c of C.score) test(`score ${c.mt}`, () => {
  assert.ok(Math.abs(setScore(c.s, c.mt, C.bw) - c.v) < 0.01, String(setScore(c.s, c.mt, C.bw)));
  assert.equal(scoreUnit(setScore(c.s, c.mt, C.bw), c.mt), c.unit);
  assert.equal(recordNote(setScore(c.s, c.mt, C.bw), c.mt), c.note);
});
test('titres de la courbe et du résumé', () => {
  for (const [mt, l] of Object.entries(C.labels)) assert.equal(curveLabel(mt as Mt), l);
  for (const [mt, l] of Object.entries(C.volLabels)) assert.equal(volLabel(mt as Mt), l);
});
for (const c of C.work) test(c.why, () => assert.equal(isWorkSet(c.s), c.ok));
for (const c of C.vol) test(`volume ${c.mt}`, () => assert.equal(volM(c.sets, c.mt, C.bw), c.v));
for (const c of C.sug) test(c.why, () => {
  const s = sugM(c.mt, c.last, c.rr, c.inc), p = sugPillM(s, c.mt);
  assert.equal(s.kind, c.kind); assert.equal(p.goal, c.goal); assert.equal(p.up, c.up);
  assert.equal(s.w, c.w); assert.equal(s.sec, c.sec); assert.equal(s.km, c.km);
  assert.ok(p.why.length > 10);
});
