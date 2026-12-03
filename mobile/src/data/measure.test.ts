/// <reference types="node" />
// Types de mesure (livraison 3b du bloc Exercices, 30/11) : mêmes cas que l'app web (dev/testmesure.py).
// Lancer depuis mobile/ : node --test src/data/measure.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { curveLabel, isNewRecord, draftM, fmtSec, fmtSet, fmtShort, isWorkSet, type Mt, type MSet, recordNote, scoreUnit, setCmp, setScore, sugM, sugPillM, volLabel, volM } from './measure.ts';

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

// pré-remplissage de la carte iPhone (même ordre que exDraft du web : la série d'avant, le conseil, la même série la dernière fois)
test('pré-remplissage durée : objectif, puis la série d’avant', () => {
  assert.equal(draftM('time', [], null, [8, 12], 2.5).sec, 30);
  assert.equal(draftM('time', [], [{ sec: 40 }, { sec: 45 }, { sec: 30 }], [8, 12], 2.5).sec, 50);
  assert.equal(draftM('time', [{ w: 0, r: 0, sec: 44 }], [{ sec: 40 }, { sec: 45 }], [8, 12], 2.5).sec, 44);
});
test('pré-remplissage distance : la même série la dernière fois, sinon 1 km en 10 min', () => {
  assert.deepEqual([draftM('dist', [], [{ km: 2.5, sec: 750 }], [8, 12], 2.5).km, draftM('dist', [], [{ km: 2.5, sec: 750 }], [8, 12], 2.5).sec], [2.5, 750]);
  assert.deepEqual([draftM('dist', [], null, [8, 12], 2.5).km, draftM('dist', [], null, [8, 12], 2.5).sec], [1, 600]);
});
test('pré-remplissage assisté : un cran d’aide en moins, bas de fourchette', () => {
  const d = draftM('assist', [], [{ w: 20, r: 12 }, { w: 20, r: 12 }], [8, 12], 2.5);
  assert.deepEqual([d.w, d.r], [17.5, 8]);
});
test('pré-remplissage reps seules : +1 rep, sans charge', () => {
  const d = draftM('r', [], [{ w: 0, r: 10 }], [8, 12], 2.5);
  assert.deepEqual([d.w, d.r], [0, 11]);
});

// relecture finale : reps seules au-dessus de la fourchette = on continue à monter (pas de retour au bas de la fourchette)
test('pré-remplissage reps seules au-dessus de la fourchette : +1 rep, pas 6', () => {
  assert.equal(draftM('r', [], [{ w: 0, r: 20 }, { w: 0, r: 18 }], [6, 8], 2.5).r, 21);
  assert.equal(draftM('r', [], [{ w: 0, r: 5 }], [6, 8], 2.5).r, 6);
});

// relecture du bloc 3 (03/12) : le message « Nouveau record » suit la règle des records de Progrès (égalité exclue,
// séries déjà notées dans la séance comprises, jamais la 1re fois, échauffement selon le réglage « Échauffement dans les stats »)
test('isNewRecord : strictement mieux que les séances d’avant (arrondis compris), jamais la 1re fois', () => {
  const bw = 80, ex = (best: number | null, sets: MSet[] = [], wuStats = false) => ({ best, sets, wuStats });
  const b = setScore({ w: 70, r: 10 }, 'wr', bw);
  assert.equal(isNewRecord({ w: 80, r: 5 }, false, ex(b), 'wr', bw), false); // même 1RM estimé (93,3), à 1e-14 près
  assert.equal(isNewRecord({ w: 82.5, r: 5 }, false, ex(b), 'wr', bw), true);
  assert.equal(isNewRecord({ w: 100, r: 5 }, false, ex(null), 'wr', bw), false); // pas de séance d'avant : pas de record
  assert.equal(isNewRecord({ w: 10, r: 5 }, false, ex(0), 'wr', bw), true); // avant : 0 kg seulement (score 0) → record, comme Progrès
});
test('isNewRecord : les séries déjà notées dans la séance comptent (un seul message par record)', () => {
  const bw = 80, best = setScore({ w: 100, r: 5 }, 'wr', bw);
  const today = [{ w: 105, r: 5 }];
  assert.equal(isNewRecord({ w: 105, r: 5 }, false, { best, sets: today }, 'wr', bw), false); // égale la série d'avant de la séance
  assert.equal(isNewRecord({ w: 102.5, r: 5 }, false, { best, sets: today }, 'wr', bw), false);
  assert.equal(isNewRecord({ w: 110, r: 5 }, false, { best, sets: today }, 'wr', bw), true);
  // un échauffement de la séance ne compte pas, sauf avec le réglage
  const wu = [{ w: 120, r: 5, wu: true }];
  assert.equal(isNewRecord({ w: 110, r: 5 }, false, { best, sets: wu }, 'wr', bw), true);
  assert.equal(isNewRecord({ w: 110, r: 5 }, false, { best, sets: wu, wuStats: true }, 'wr', bw), false);
});
test('isNewRecord : échauffement = record seulement avec « Échauffement dans les stats »', () => {
  const bw = 80, best = setScore({ w: 100, r: 5 }, 'wr', bw);
  assert.equal(isNewRecord({ w: 120, r: 5 }, true, { best, sets: [] }, 'wr', bw), false);
  assert.equal(isNewRecord({ w: 120, r: 5 }, true, { best, sets: [], wuStats: true }, 'wr', bw), true);
});
