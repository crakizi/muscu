/// <reference types="node" />
// Historique d'un exercice : mêmes résultats que l'app web (dev/src/core.js exHistInfo).
// Lancer depuis mobile/ : node --test src/data/history.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { axisLabels, curve, exHistory, fmtHistDay, fmtKg, hcCurve, hcDefaultPer, hcDeltaText, hcHasCurve, hcInfoText, hcMerge, hcMetLabel, hcMetrics, hcPRs, hcRepBest, hcValText, type HcMet, type HcPer } from './history.ts';
import type { Mt } from './measure.ts';

const S = (w: number, r: number) => ({ w, r });
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
// plus récent d'abord, comme exerciseHistory du web
const RAW = [
  { date: D(2026, 11, 28), sets: [S(7.5, 8), S(7.5, 7), S(7.5, 7)] }, // vs 25/11 : 1▲ 0＝ … → ▲
  { date: D(2026, 11, 25), sets: [S(7.5, 7), S(7.5, 6), S(5, 8)] },   // vs 21/11 : ▲ ▲ ＝ → ▲
  { date: D(2026, 11, 21), sets: [S(5, 8), S(5, 8), S(5, 8)] },       // vs 18/11 : ＝ ▲ ▲ → ▲
  { date: D(2026, 11, 18), sets: [S(5, 8), S(5, 7), S(5, 7)] },       // vs 14/11 : ▲ ＝ ▲ → ▲
  { date: D(2026, 11, 14), sets: [S(5, 7), S(5, 7), S(5, 6)] },       // la plus ancienne : rien
];

test('record = meilleure série au 1RM estimé, avec sa date', () => {
  const h = exHistory(RAW);
  assert.deepEqual([h.best?.w, h.best?.r, h.best?.date], [7.5, 8, D(2026, 11, 28)]);
  assert.equal(Math.round(h.best!.rm * 10) / 10, 9.5);
});

test('▲ ＝ ▼ par rapport à la fois d’avant ; rien pour la plus ancienne', () => {
  assert.deepEqual(exHistory(RAW).rows.map(r => r.g), [1, 1, 1, 1, null]);
  const pareil = exHistory([{ date: 2, sets: [S(60, 8)] }, { date: 1, sets: [S(60, 8)] }]).rows.map(r => r.g);
  const moins = exHistory([{ date: 2, sets: [S(60, 6), S(60, 6)] }, { date: 1, sets: [S(60, 8), S(60, 6)] }]).rows.map(r => r.g);
  assert.deepEqual(pareil, [0, null]);
  assert.deepEqual(moins, [-1, null]);
});

test('courbe : un point par séance, du plus ancien au plus récent', () => {
  const h = exHistory(RAW);
  assert.equal(h.pts.length, 5);
  assert.ok(h.pts[0].date < h.pts[4].date);
  const c = curve(h.pts, 300, 100)!;
  assert.ok(c.d.startsWith('M8.0 '));
  assert.equal(c.last.x, 292); // dernier point à droite
  assert.equal(c.last.y, 8);   // plus haut 1RM = en haut
  assert.equal(curve([{ date: 1, rm: 50 }], 300, 100)!.last.x, 150); // une seule séance : au milieu
  assert.equal(curve([], 300, 100), null);
});

test('aucune séance : pas de record', () => {
  assert.deepEqual(exHistory([]), { best: null, rows: [], pts: [] });
});

test('dates et kilos à la française', () => {
  assert.equal(fmtHistDay(D(2026, 11, 28), D(2026, 11, 29)), 'Sam. 28 nov.');
  assert.equal(fmtHistDay(D(2025, 7, 4), D(2026, 11, 29)), 'Ven. 4 juil. 2025');
  assert.equal(fmtKg(7.5), '7,5');
  assert.equal(fmtKg(102.25), '102,25');
});

test('bas de la courbe : jours dans un même mois, sinon mois', () => {
  assert.deepEqual(axisLabels(D(2026, 11, 2), D(2026, 11, 29)), ['2 nov.', '29 nov.']);
  assert.deepEqual(axisLabels(D(2026, 5, 4), D(2026, 11, 29)), ['mai 2026', 'nov. 2026']);
  assert.deepEqual(axisLabels(D(2026, 11, 2), D(2026, 11, 2)), ['2 nov.', '']);
});

// types de mesure (livraison 3b, 30/11) : record et courbe au meilleur temps
test('historique en durée : record = meilleur temps, courbe en secondes, ▲ vs la fois d’avant', () => {
  const h = exHistory([{ date: 3, sets: [{ w: 0, r: 0, sec: 50 }] }, { date: 1, sets: [{ w: 0, r: 0, sec: 45 }, { w: 0, r: 0, sec: 30 }] }], 'time', 80);
  assert.equal(h.best?.sec, 50); assert.equal(h.best?.rm, 50);
  assert.deepEqual(h.pts.map(p => p.rm), [45, 50]);
  assert.equal(h.rows[0].g, 1);
});
test('historique assisté : moins d’aide = meilleur record', () => {
  const h = exHistory([{ date: 2, sets: [{ w: 10, r: 8 }] }, { date: 1, sets: [{ w: 20, r: 8 }] }], 'assist', 80);
  assert.equal(h.best?.w, 10); assert.equal(h.rows[0].g, 1);
});

// relecture du bloc 3 (03/12) : à score égal (exercice noté à 0 kg), le record est la série avec le plus de reps
// (même départage que « Mes exercices » et « Tous les records » de l'app web)
test('historique à 0 kg : record = la série avec le plus de reps', () => {
  const h = exHistory([{ date: 4, sets: [{ w: 0, r: 22 }] }, { date: 3, sets: [{ w: 0, r: 20 }, { w: 0, r: 25 }] }, { date: 1, sets: [{ w: 0, r: 8 }] }], 'wr', 80);
  assert.equal(h.best?.r, 25); assert.equal(h.best?.date, 3);
});

// ---------- Fiche › Historique réorganisée (bloc 3, livraison C, 03/12) : mêmes cas que l'app web (history.cases.json) ----------

type CRow = { ago: number; sets: { w: number; r: number; sec?: number; km?: number }[] };
const HC = JSON.parse(readFileSync(new URL('./history.cases.json', import.meta.url), 'utf8')) as {
  now: string; data: Record<string, { mt: Mt; bw: number; rows: CRow[] }>; metrics: Record<Mt, HcMet[]>; labels: [HcMet, Mt, string][];
  curve: { why: string; d: string; met: HcMet; per: HcPer; vals: number[]; cur: string; delta: string }[];
  defPer: { why: string; agos: number[]; per: HcPer }[];
  prs: { why: string; d: string; out: [string, string, string, string][] }[];
  reps: { why: string; d: string; out: [number, string, boolean, boolean][] }[];
  hasCurve: { why: string; d: string; out: boolean }[];
};
const NOW = Date.parse(HC.now), DAY = 864e5;
const rowsOf = (k: string) => hcMerge(HC.data[k].rows.map(x => ({ date: NOW - x.ago * DAY, sets: x.sets })));

test('fiche › historique : mesures et titres de la courbe', () => {
  for (const mt of Object.keys(HC.metrics) as Mt[]) assert.deepEqual(hcMetrics(mt), HC.metrics[mt], mt);
  for (const [met, mt, l] of HC.labels) assert.equal(hcMetLabel(met, mt), l);
  for (const mt of Object.keys(HC.metrics) as Mt[]) for (const met of hcMetrics(mt)) assert.ok(hcInfoText(met, mt).length > 20, `${met} ${mt}`);
});
for (const c of HC.curve) test(`courbe : ${c.why}`, () => {
  const d = HC.data[c.d], k = hcCurve(rowsOf(c.d), d.mt, d.bw, c.met, c.per, NOW);
  assert.deepEqual(k.pts.map(p => p.v), c.vals);
  assert.equal(hcValText(k.cur, d.mt, c.met), c.cur);
  assert.equal(hcDeltaText(k.delta, d.mt, c.met), c.delta);
});
for (const c of HC.defPer) test(`période par défaut : ${c.why}`, () => {
  assert.equal(hcDefaultPer(hcMerge(c.agos.map(a => ({ date: NOW - a * DAY, sets: [{ w: 50, r: 8 }] }))), NOW), c.per);
});
for (const c of HC.prs) test(`records personnels : ${c.why}`, () => {
  const d = HC.data[c.d];
  assert.deepEqual(hcPRs(rowsOf(c.d), d.mt, d.bw, NOW).map(p => [p.k, p.label, p.val, p.note]), c.out);
});
for (const c of HC.reps) test(`meilleure charge par nombre de reps : ${c.why}`, () => {
  const d = HC.data[c.d];
  assert.deepEqual(hcRepBest(rowsOf(c.d), d.mt).map(x => [x.n, x.val, x.one, x.isNew]), c.out);
});

for (const c of HC.hasCurve) test(`courbe à montrer : ${c.why}`, () => {
  const d = HC.data[c.d];
  assert.equal(hcHasCurve(rowsOf(c.d), d.mt, d.bw), c.out);
});
test('ⓘ du 1RM estimé : le vrai 1RM est marqué « (vrai 1RM) » quand tu en as fait un', () => {
  const t = hcInfoText('rm', 'wr'); assert.ok(t.includes('marqué « (vrai 1RM) »') && !t.includes('ligne « 1 rep »'), t);
});
test('une ligne par séance : même wid (exercice repris dans la séance), sinon même date', () => {
  const m = hcMerge([{ date: 5, wid: 'a', sets: [S(100, 8)] }, { date: 5, wid: 'a', sets: [S(105, 6)] }, { date: 5, wid: 'b', sets: [S(90, 10)] }, { date: 1, sets: [S(80, 8)] }, { date: 1, sets: [S(85, 6)] }]);
  assert.deepEqual(m.map(x => [x.date, x.sets.map(s => s.w)]), [[5, [100, 105]], [5, [90]], [1, [80, 85]]]);
});

// relecture de la livraison C : avec « Échauffement dans les stats », le pont envoie aussi l'échauffement (marqué wu) ;
// les ▲ ＝ ▼ des séances ne comparent que les séries de travail
test('▲ ＝ ▼ des séances : l’échauffement ne compte pas', () => {
  const g = exHistory([{ date: 2, sets: [{ w: 60, r: 10, wu: true }, { w: 80, r: 5, wu: true }, S(100, 8), S(100, 8)] }, { date: 1, sets: [{ w: 60, r: 10, wu: true }, S(100, 8), S(100, 8)] }]).rows.map(r => r.g);
  assert.deepEqual(g, [0, null]);
});
