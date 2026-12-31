/// <reference types="node" />
// Règles du tableau de séance inspiré d'une autre appli (06/12) : un test par cas demandé (colonne PRÉCÉDENT, séries pas faites, variante…)
// Lancer depuis mobile/ : node --test src/data/seance-rows.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addRow, afterLog, bigAsk, bigMsg, buildRows, canLog, defaultKinds, type Kind, kindOf, type LSet, liveTotals, missing, moreLastTime, pendingOf,
  goneAfterLog, removePending, type RowsIn, setKindPending, startLine, stepFor, typePending, variantLine,
} from './seance-rows.ts';

const S = (w: number, r: number, o: Partial<LSet> = {}): LSet => ({ w, r, rir: null, wu: false, t: 1, ...o });
const W = (w: number, r: number) => S(w, r, { wu: true });
const fmt = (s: LSet) => `${String(s.w).replace('.', ',')} × ${s.r}`;
const base = (o: Partial<RowsIn>): RowsIn => ({ sets: [], prev: null, rr: [6, 10], mt: 'wr', step: 2.5, sug: { w: null }, ...o });
const prevOf = (rows: ReturnType<typeof buildRows>) => rows.map(r => (r.prev ? fmt(r.prev) : '—'));
const tag = (rows: ReturnType<typeof buildRows>) => rows.map(r => r.label);

test('ancien format (sans « k » ni « pend ») : se lit comme avant — normales et échauffements', () => {
  assert.equal(kindOf({ wu: false }), 'n'); assert.equal(kindOf({ wu: true }), 'w');
  assert.equal(kindOf({ wu: false, k: 'd' }), 'd'); assert.equal(kindOf({ wu: false, k: 'f' }), 'f');
  assert.equal(kindOf({ wu: false, k: 'zz' }), 'n'); // valeur inconnue : série normale (jamais d'erreur)
  const rows = buildRows(base({ sets: [W(40, 10), S(80, 8)], prev: [W(40, 10), S(80, 8), S(85, 8)] }));
  assert.deepEqual(tag(rows), ['W', '1', '2']); assert.deepEqual(prevOf(rows), ['40 × 10', '80 × 8', '85 × 8']);
});

test('comparer par type et rang : W avec W, 1re série de travail avec la 1re, D avec D', () => {
  const prev = [W(40, 10), S(80, 8), S(85, 8), S(85, 7), S(60, 12, { k: 'd' })];
  const rows = buildRows(base({ prev, sets: [W(40, 10), S(82.5, 8)], planN: 0 }));
  assert.deepEqual(tag(rows), ['W', '1', '2', '3', 'D']);
  assert.deepEqual(prevOf(rows), ['40 × 10', '80 × 8', '85 × 8', '85 × 7', '60 × 12']);
});

test('un échauffement en plus ne décale jamais les séries de travail', () => {
  const prev = [W(40, 10), S(80, 8), S(85, 8)];
  const rows = buildRows(base({ prev, sets: [W(40, 10), W(60, 5), S(80, 9)] }));
  assert.deepEqual(tag(rows), ['W', 'W', '1', '2']);
  assert.deepEqual(prevOf(rows), ['40 × 10', '—', '80 × 8', '85 × 8']); // le 2e échauffement n'a pas d'équivalent : « — »
});

test('séries en plus de la dernière fois : « — »', () => {
  const rows = buildRows(base({ prev: [S(80, 8), S(85, 8)], planN: 4 }));
  assert.deepEqual(prevOf(rows), ['80 × 8', '85 × 8', '—', '—']);
});

test('nombre de séries de départ : programme (plan série par série ou nombre), sinon la dernière fois, sinon 3', () => {
  assert.deepEqual(defaultKinds(['w', 'n', 'n', 'd'], 3, null), ['w', 'n', 'n', 'd']);
  assert.deepEqual(defaultKinds(['n', 'n', 'n', 'd'], 2, null), ['n', 'n']); // décharge : moins de séries
  assert.deepEqual(defaultKinds(['n', 'n'], 3, null), ['n', 'n', 'n']); // série à rattraper en plus
  assert.deepEqual(defaultKinds(null, 4, [W(40, 10), S(80, 8)]), ['w', 'n', 'n', 'n', 'n']); // nombre du programme + échauffements de la dernière fois
  assert.deepEqual(defaultKinds(null, 0, [W(40, 10), S(80, 8), S(60, 12, { k: 'd' })]), ['w', 'n', 'd']); // pas de programme : la dernière fois
  assert.deepEqual(defaultKinds(null, 0, null), ['n', 'n', 'n']);
});

test('lignes à faire : départ moins les séries notées (par classe) ; un échauffement sauté disparaît', () => {
  assert.deepEqual(pendingOf(null, ['w', 'n', 'n', 'n'], [W(40, 10), S(80, 8)]).map(p => p.k), ['n', 'n']);
  assert.deepEqual(pendingOf(null, ['w', 'n', 'n'], [S(80, 8)]).map(p => p.k), ['n']); // W sauté : pas une série « pas faite »
  assert.deepEqual(pendingOf([{ k: 'd', w: 50 }], ['n', 'n'], []), [{ k: 'd', w: 50 }]); // enregistré : fait foi
});

test('cases grises : charge conseillée, sinon la dernière fois ; reps : bas de la fourchette si on monte, sinon +1 rep', () => {
  let rows = buildRows(base({ prev: [S(80, 8), S(85, 8)], sug: { w: 87.5, up: true } }));
  assert.deepEqual(rows.map(r => [r.vals.w, r.vals.r]), [[87.5, 6], [87.5, 6]]);
  assert.ok(rows.every(r => !r.typed.w && !r.typed.r && !r.logged));
  rows = buildRows(base({ prev: [S(80, 8), S(85, 10)], sug: { w: null } }));
  assert.deepEqual(rows.map(r => [r.vals.w, r.vals.r]), [[80, 9], [85, 10]]);
});

test('taper remplace directement le gris (cette case seulement) ; ✓ valide tel quel', () => {
  let rows = buildRows(base({ prev: [S(80, 8), S(85, 8)] }));
  const pend = typePending(rows, 0, 'w', 82.5);
  rows = buildRows(base({ prev: [S(80, 8), S(85, 8)], pend }));
  assert.equal(rows[0].vals.w, 82.5); assert.equal(rows[0].typed.w, true); assert.equal(rows[0].typed.r, false); assert.equal(rows[1].typed.w, false);
  const r = afterLog(rows, 0);
  assert.deepEqual(r.set, { w: 82.5, r: 9, wu: false }); assert.equal(r.pend.length, 1); assert.equal(r.pend[0].w, undefined); // la 2e reste grise
});

test('série validée : ▲ seulement si mieux que la même série la dernière fois (pareil ou moins bien : rien, jamais de rouge)', () => {
  const rows = buildRows(base({ prev: [S(80, 8), S(85, 8), S(85, 8)], sets: [S(82.5, 8), S(85, 8), S(85, 6)] }));
  assert.deepEqual(rows.map(r => r.up), [true, false, false]);
  assert.ok(!('down' in rows[2]));
});

test('+ Ajouter une série : reprend en gris la ligne du dessus', () => {
  let rows = buildRows(base({ prev: [S(80, 8)], sets: [S(90, 5)], pend: [] }));
  const pend = addRow(rows); rows = buildRows(base({ prev: [S(80, 8)], sets: [S(90, 5)], pend }));
  assert.equal(rows.length, 2); assert.deepEqual([rows[1].vals.w, rows[1].vals.r], [90, 5]); assert.equal(rows[1].typed.w, false);
  assert.equal(rows[1].label, '2'); assert.equal(rows[1].prev, null);
});

test('séries pas faites : comptées hors échauffement ; retirées = pas enregistrées, rappelées sur une ligne grise', () => {
  const prev = [S(80, 8), S(85, 8), S(85, 7), S(85, 6)];
  let rows = buildRows(base({ prev, sets: [S(80, 8), S(85, 8)] }));
  assert.equal(missing(rows), 2);
  assert.equal(moreLastTime(rows, prev, fmt), null); // tant qu'elles sont à faire, pas de rappel
  rows = buildRows(base({ prev, sets: [S(80, 8), S(85, 8)], pend: [] })); // « Les retirer »
  assert.equal(missing(rows), 0); assert.equal(rows.length, 2);
  assert.equal(moreLastTime(rows, prev, fmt), 'La dernière fois : 2 séries de plus · 85 × 7 · 85 × 6');
  assert.ok(rows.every(r => r.logged)); // rien d'enregistré pour elles, donc rien de « moins bien »
});

test('série retirée au milieu : les suivantes remontent et se recomparent', () => {
  const prev = [S(80, 8), S(85, 8), S(85, 7)];
  let rows = buildRows(base({ prev, pend: [{ k: 'n' }, { k: 'n', w: 90 }, { k: 'n', w: 95 }] }));
  const pend = removePending(rows, 1); rows = buildRows(base({ prev, pend }));
  assert.deepEqual(rows.map(r => r.vals.w), [80, 95]); assert.deepEqual(prevOf(rows), ['80 × 8', '85 × 8']); assert.deepEqual(tag(rows), ['1', '2']);
  // série validée retirée (act del) : même règle, la suivante prend son rang
  rows = buildRows(base({ prev, sets: [S(80, 8), S(86, 8)], pend: [] }));
  assert.deepEqual(prevOf(rows), ['80 × 8', '85 × 8']);
});

test('autre variante (barre → haltères) : « — », poids de départ du moteur (règles du 10/12) et ligne « 1re fois en haltères »', () => {
  const sib = { name: 'Développé couché barre', eq: 'barre', date: 1, sets: [W(40, 10), S(85, 8), S(85, 8), S(85, 7)] };
  // le moteur donne le poids de départ (85 × 40 % − 10 % → 30) : proposé en gris ; l'ancienne conversion (85 × 0,4 = 34) n'existe plus
  const rows = buildRows(base({ prev: null, sib, start: 30, eq: 'halteres', step: 2, planN: 3 }));
  assert.deepEqual(prevOf(rows), ['—', '—', '—']);
  assert.deepEqual(rows.map(r => r.vals.w), [30, 30, 30]);
  assert.deepEqual(rows.map(r => r.vals.r), [8, 8, 7]);
  // pas de poids de départ (même matériel, d'une poulie vers une machine, ou app web plus ancienne) : aucune charge inventée, il la tape
  const none = buildRows(base({ prev: null, sib: { ...sib, eq: 'poulie' }, eq: 'machine', step: 2, planN: 3 }));
  assert.deepEqual(none.map(r => r.vals.w), [null, null, null]);
  assert.equal(canLog(none[0].vals, 'wr'), false);
  assert.equal(variantLine(sib, 'halteres', null, fmt), '1re fois en haltères · avec la barre, la dernière fois : 85 × 8 · 85 × 8 · 85 × 7');
  assert.equal(variantLine(sib, 'halteres', [S(30, 8)], fmt), null); // déjà fait avec cette variante : PRÉCÉDENT normal
});

test('remplaçant jamais fait pris par « Prendre » : poids de départ « environ » en gris, modifiable (Vuthy, 10/12)', () => {
  // jamais fait, pas de conseil de charge : le poids de départ remplit les séries de travail, en gris (pas tapé)
  const rows = buildRows(base({ start: 8, eq: 'halteres', step: 2, planN: 3, rr: [10, 15] }));
  assert.deepEqual(rows.map(r => r.vals.w), [8, 8, 8]);
  assert.deepEqual(rows.map(r => r.typed.w), [false, false, false]);
  assert.equal(canLog(rows[0].vals, 'wr'), true); // ✓ valide tel quel, ou il tape un autre poids
  // il tape 6 kg : sa valeur remplace le gris de cette case
  assert.equal(buildRows(base({ start: 8, planN: 3, pend: [{ k: 'n', w: 6 }, { k: 'n' }, { k: 'n' }] }))[0].vals.w, 6);
  // une série de travail notée : on suit ce qu'il a fait (la ligne du dessus), plus l'estimation
  assert.deepEqual(buildRows(base({ start: 8, planN: 3, sets: [S(6, 12)] })).map(r => r.vals.w), [6, 6, 6]);
  // échauffement : la rampe part du poids de départ (50 % × 10)
  const wu = buildRows(base({ start: 40, planK: ['w', 'n', 'n'], step: 2.5 }));
  assert.deepEqual(wu.map(r => [r.label, r.vals.w]), [['W', 20], ['1', 40], ['2', 40]]);
  // avec une autre variante déjà faite : une seule règle, celle de la fenêtre Remplacer (pas de conversion à part)
  const sib = { name: 'Développé couché barre', eq: 'barre', date: 1, sets: [S(85, 8), S(85, 8)] };
  assert.deepEqual(buildRows(base({ start: 30, sib, eq: 'halteres', step: 2, planN: 2 })).map(r => r.vals.w), [30, 30]);
  // déjà fait (une dernière fois existe) ou conseil de charge : ils passent avant
  assert.equal(buildRows(base({ start: 8, prev: [S(10, 12)], planN: 1 }))[0].vals.w, 10);
  assert.equal(buildRows(base({ start: 8, sug: { w: 12.5 }, planN: 1 }))[0].vals.w, 12.5);
  // la ligne grise sous l'exercice : « environ », tant qu'aucune série de travail n'est notée
  assert.equal(startLine(8, 'wr', [], null), 'Départ : environ 8 kg · change-le si besoin');
  assert.equal(startLine(12.5, 'wr', [W(5, 10)], null), 'Départ : environ 12,5 kg · change-le si besoin'); // un échauffement noté ne compte pas
  assert.equal(startLine(8, 'wr', [S(6, 12)], null), null);
  assert.equal(startLine(8, 'wr', [], [S(10, 12)]), null);
  assert.equal(startLine(null, 'wr', [], null), null); assert.equal(startLine(8, 'r', [], null), null);
  // pas de poids de départ, ou un exercice sans charge : rien ne change
  assert.equal(buildRows(base({ start: null, planN: 1 }))[0].vals.w, null);
  assert.equal(buildRows(base({ start: 8, mt: 'r', planN: 1 }))[0].vals.w, 0);
});

test('types de série : W / D / F donnent la lettre ; F reste une série de travail (numérotée et comparée comme les autres)', () => {
  const prev = [S(80, 8), S(85, 8), S(85, 6)];
  let rows = buildRows(base({ prev, pend: [{ k: 'n' }, { k: 'n' }, { k: 'n' }] }));
  const pend = setKindPending(rows, 2, 'f'); rows = buildRows(base({ prev, pend }));
  assert.deepEqual(tag(rows), ['1', '2', 'F']); assert.equal(fmt(rows[2].prev!), '85 × 6');
  const r = afterLog(rows, 2); assert.equal(r.set.k, 'f'); assert.equal(r.set.wu, false);
  const w = afterLog(buildRows(base({ pend: [{ k: 'w', w: 40, r: 10 }, { k: 'n', w: 80, r: 8 }] })), 0); assert.equal(w.set.wu, true); assert.equal(w.set.k, undefined);
});

test('✓ sur une série de travail : les échauffements pas faits placés avant sont effacés (sautés), le reste garde sa place', () => {
  const rows = buildRows(base({ pend: [{ k: 'w', w: 40, r: 10 }, { k: 'n', w: 80, r: 8 }, { k: 'n', w: 80, r: 8 }] }));
  const r = afterLog(rows, 1); assert.deepEqual(r.pend.map(p => p.k), ['n']);
});

test('jamais « 0 kg × 8 » inventé : sans charge connue il faut la taper', () => {
  const rows = buildRows(base({ prev: null }));
  assert.equal(rows[0].vals.w, null); assert.equal(canLog(rows[0].vals, 'wr'), false);
  assert.equal(canLog({ w: null, r: 12 }, 'r'), true); assert.equal(canLog({ w: 0, r: 0, sec: 45 }, 'time'), true);
});

test('pas du pavé selon le matériel, sinon 2,5 kg', () => {
  assert.equal(stepFor('halteres', 2.5), 2); assert.equal(stepFor('machine', 2.5), 5); assert.equal(stepFor('barre', 2.5, 1.25), 2.5);
  assert.equal(stepFor('barre', 2.5, 0.5), 1); assert.equal(stepFor(null, 2.5), 2.5); assert.equal(stepFor('poulie', 0), 2.5);
});

test('bandeau : volume et séries sans les échauffements (drop sets comptés)', () => {
  assert.deepEqual(liveTotals([{ sets: [W(40, 10), S(80, 8), S(60, 10, { k: 'd' })] }, { sets: [S(0, 12)], mt: 'r' }]), { vol: 1240, n: 3, raw: 1240 });
});

test('lignes parties après une validation : la ligne validée et les échauffements sautés (places dans pend)', () => {
  const mk = (kinds: Kind[]) => buildRows({ sets: [], pend: kinds.map(k => ({ k })), prev: null, rr: [6, 8], mt: 'time', step: 2.5 });
  assert.deepEqual(goneAfterLog(mk(['w', 'n', 'n']), 1), [0, 1]);
  assert.deepEqual(goneAfterLog(mk(['w', 'n', 'n']), 0), [0]);
  assert.deepEqual(goneAfterLog(mk(['n', 'n', 'w']), 1), [1]);
});

// faute de frappe (décision 7, 18/12) : « C'est bon ? » seulement pour un chiffre énorme (mêmes cas que dev/testfautes.py côté web)
test('« C\'est bon ? » : seulement pour un chiffre énorme par rapport à d\'habitude', () => {
  const P = (o: Partial<{ nR: number; maxW: number; maxR: number; maxSec: number; maxKm: number }>) => ({ nR: 0, maxW: 0, maxR: 0, maxSec: 0, maxKm: 0, ...o });
  assert.equal(bigAsk({ w: 80, r: 8 }, 'wr', P({ nR: 9, maxW: 80, maxR: 10 })), null);
  assert.deepEqual(bigAsk({ w: 800, r: 8 }, 'wr', P({ nR: 9, maxW: 80, maxR: 10 })), { f: 'w', v: 800, h: 80 });
  assert.equal(bigAsk({ w: 85, r: 8 }, 'wr', P({ nR: 9, maxW: 60, maxR: 10 })), null);
  assert.deepEqual(bigAsk({ w: 600, r: 5 }, 'wr', null), { f: 'w', v: 600, h: null });
  assert.equal(bigAsk({ w: 450, r: 5 }, 'wr', null), null);
  assert.deepEqual(bigAsk({ w: 20, r: 150 }, 'wr', null), { f: 'r', v: 150, h: null });
  assert.equal(bigAsk({ sec: 90 }, 'time', P({ maxSec: 60 })), null);
  assert.equal(bigMsg({ f: 'w', v: 102.5, h: 60 }), '102,5 kg : beaucoup plus que d\'habitude (au plus 60 kg).');
  assert.equal(bigMsg({ f: 'r', v: 150, h: null }), '150 reps : c\'est énorme pour une première fois.');
});
// relecture du 20/12 : rest-pause / myo-reps comparés par leur plus longue mini-série (comme maxR), pas par le total
test('« C\'est bon ? » en myo-reps : la plus longue mini-série, pas le total', () => {
  const P = { nR: 3, maxW: 60, maxR: 15, maxSec: 0, maxKm: 0 };
  assert.equal(bigAsk({ w: 60, r: 35, rp: [15, 5, 5, 5, 5] }, 'wr', P), null);
  assert.deepEqual(bigAsk({ w: 60, r: 45, rp: [40, 5] }, 'wr', P), { f: 'r', v: 40, h: 15 });
  assert.deepEqual(bigAsk({ w: 60, r: 35 }, 'wr', P), { f: 'r', v: 35, h: 15 });
});

test('séance légère : mêmes kilos, le bas de la fourchette de reps', () => {
  const rows = buildRows(base({ prev: [S(80, 8), S(80, 8)], planN: 1, sug: { w: 80, up: false, kind: 'light' } }));
  assert.deepEqual(rows.map(r => [r.vals.w, r.vals.r]), [[80, 6]]);
});

test('semaine légère (relecture du 31/12) : reps seules 3 de moins, jamais plus ; en kilos, l’échauffement baisse aussi', () => {
  const r = (light: boolean) => buildRows(base({ prev: [S(0, 15), S(0, 9)], planN: 2, mt: 'r', rr: [8, 12], sug: null, light })).map(x => x.vals.r);
  assert.deepEqual(r(true), [12, 8]); assert.deepEqual(r(false), [16, 10]);
  assert.ok(buildRows(base({ prev: [{ ...S(40, 10), wu: true }, S(80, 8)], planN: 1, light: true, sug: { w: 48, kind: 'light', kg: true } }))[0].vals.w! < 40);
});
