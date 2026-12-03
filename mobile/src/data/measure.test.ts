/// <reference types="node" />
// Types de mesure (livraison 3b du bloc Exercices, 30/11) : mêmes cas que l'app web (dev/testmesure.py).
// Lancer depuis mobile/ : node --test src/data/measure.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { curveLabel, liveRecordKind, recordKind, recordKindLive, recordLabel, recordPrior, draftM, fmtSec, fmtSet, fmtShort, isWorkSet, type Mt, type MSet, recordNote, scoreUnit, setCmp, setScore, sugM, sugPillM, volLabel, volM } from './measure.ts';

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
  rec: { why: string; mt: Mt; prior: MSet[] | null; s: MSet; kind: string | null; label: string | null }[];
  recLive: { why: string; mt: Mt; base: MSet[] | null; today: MSet[]; s: MSet; kind: string | null }[];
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

// Records (bloc 3, maquette corrigée du 03/12 au soir) : charge max, reps max (toutes charges confondues), volume max (série),
// 1 rep (vrai 1RM), moins d'aide, durée max, distance max ; mêmes cas que l'app web (testmesure.py)
for (const c of C.rec) test(`record : ${c.why}`, () => {
  const k = recordKind(c.s, c.prior ? recordPrior(c.prior) : null, c.mt);
  assert.equal(k, c.kind); assert.equal(k ? recordLabel(k, c.s) : null, c.label);
});
// message de séance : « jamais la 1re fois » se lit sur les séances d'avant seulement (comme l'écran Records), les maxima
// comptent aussi les séries déjà notées aujourd'hui ; mêmes cas que l'app web (testmesure.py)
for (const c of C.recLive) test(`message de séance : ${c.why}`, () => {
  assert.equal(recordKindLive(c.s, c.base ? recordPrior(c.base) : null, c.today, c.mt), c.kind);
});
// le message « Nouveau record » de la séance : séries d'avant (prior, null = 1re fois) + séries déjà notées dans la carte
// (un seul message par record), échauffement selon le réglage « Échauffement dans les stats »
test('liveRecordKind : les séries déjà notées dans la séance comptent (un seul message par record)', () => {
  const prior = recordPrior([{ w: 100, r: 5 }]), today = [{ w: 105, r: 5 }];
  assert.equal(liveRecordKind({ w: 105, r: 5 }, false, { prior, sets: [] }, 'wr'), 'charge');
  assert.equal(liveRecordKind({ w: 105, r: 5 }, false, { prior, sets: today }, 'wr'), null); // égale la série d'avant de la séance
  assert.equal(liveRecordKind({ w: 102.5, r: 5 }, false, { prior, sets: today }, 'wr'), null);
  assert.equal(liveRecordKind({ w: 110, r: 5 }, false, { prior, sets: today }, 'wr'), 'charge');
  assert.equal(liveRecordKind({ w: 100, r: 5 }, false, { prior: null, sets: [] }, 'wr'), null); // 1re fois
  // un échauffement de la séance ne compte pas, sauf avec le réglage
  const wu = [{ w: 120, r: 5, wu: true }];
  assert.equal(liveRecordKind({ w: 110, r: 5 }, false, { prior, sets: wu }, 'wr'), 'charge');
  assert.equal(liveRecordKind({ w: 110, r: 5 }, false, { prior, sets: wu, wuStats: true }, 'wr'), null);
});
test('liveRecordKind : 1re séance après un changement de type de mesure = pas de message ; séries des autres cartes comptées (relecture du 03/12 au soir)', () => {
  const timeBefore = recordPrior([{ w: 0, r: 0, sec: 40 }]);
  assert.equal(liveRecordKind({ w: 10, r: 5 }, false, { prior: timeBefore, sets: [{ w: 5, r: 5 }] }, 'lest'), null);
  assert.equal(liveRecordKind({ w: 10, r: 5 }, false, { prior: timeBefore, dayOther: [{ w: 5, r: 5 }], sets: [] }, 'lest'), null);
  const repsBefore = recordPrior([{ w: 0, r: 30 }]);
  assert.equal(liveRecordKind({ w: 0, r: 0, sec: 60 }, false, { prior: repsBefore, sets: [{ w: 0, r: 0, sec: 45 }] }, 'time'), null);
  const prior = recordPrior([{ w: 100, r: 5 }]);
  assert.equal(liveRecordKind({ w: 105, r: 5 }, false, { prior, dayOther: [{ w: 105, r: 5 }], sets: [] }, 'wr'), null); // déjà fait dans une autre carte
  assert.equal(liveRecordKind({ w: 110, r: 5 }, false, { prior, dayOther: [{ w: 105, r: 5 }], sets: [] }, 'wr'), 'charge');
});
test('liveRecordKind : échauffement = record seulement avec « Échauffement dans les stats »', () => {
  const prior = recordPrior([{ w: 100, r: 5 }]);
  assert.equal(liveRecordKind({ w: 120, r: 5 }, true, { prior, sets: [] }, 'wr'), null);
  assert.equal(liveRecordKind({ w: 120, r: 5 }, true, { prior, sets: [], wuStats: true }, 'wr'), 'charge');
});
test('recordPrior : passe par JSON (pont avec l’app web) sans perdre « aucune aide »', () => {
  const p = JSON.parse(JSON.stringify(recordPrior([{ w: 20, r: 8 }])));
  assert.equal(recordKind({ w: 15, r: 8 }, p, 'assist'), 'aid');
  const none = JSON.parse(JSON.stringify(recordPrior([{ w: 0, r: 0, sec: 30 }])));
  assert.equal(recordKind({ w: 10, r: 5 }, none, 'assist'), null); // aucune série avec des reps avant : pas de record
});
