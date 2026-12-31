/// <reference types="node" />
// Charge conseillée (pastille) : mêmes textes que l'app web (dev/src/core.js sugPill, vérifiés par dev/testcharge.py).
// Lancer depuis mobile/ : node --test src/data/sug.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sugPill } from './sug.ts';

test('charge qui monte : ▲ Objectif 12,5 kg × 6+', () => {
  assert.deepEqual(sugPill({ kind: 'up', w: 12.5, top: 10, lo: 6, hi: 8 }), {
    up: true, goal: '▲ Objectif 12,5 kg × 6+',
    why: "Toutes tes séries à 10 kg ont atteint 8 reps : on monte d'un cran et on repart à 6.",
  });
});

test('la fourchette de l’exercice (Reps visées 8-12), pas 6-8 en dur', () => {
  assert.deepEqual(sugPill({ kind: 'up', w: 12.5, top: 10, lo: 8, hi: 12 }), {
    up: true, goal: '▲ Objectif 12,5 kg × 8+',
    why: "Toutes tes séries à 10 kg ont atteint 12 reps : on monte d'un cran et on repart à 8.",
  });
  assert.equal(sugPill({ kind: 'keep', w: 20, top: 20, lo: 10, hi: 15 }).goal, 'Objectif 20 kg × 15');
  assert.equal(sugPill({ kind: 'first', w: null, lo: 12, hi: 20 }).goal, 'Trouve une charge pour 12-20 reps');
});

test('on garde la charge : Objectif 10 kg × 8 (+1 rep par série dans la raison)', () => {
  assert.deepEqual(sugPill({ kind: 'keep', w: 10, top: 10, lo: 6, hi: 8 }), {
    up: false, goal: 'Objectif 10 kg × 8', why: "On garde 10 kg et on fait +1 rep par série, jusqu'à 8 reps partout.",
  });
});

test('en dessous de la fourchette : Objectif 10 kg × 6-8', () => {
  assert.deepEqual(sugPill({ kind: 'under', w: 10, top: 10, lo: 6, hi: 8 }), {
    up: false, goal: 'Objectif 10 kg × 6-8', why: 'En dessous de 6 reps la dernière fois : on garde 10 kg et on vise 6 à 8 reps.',
  });
});

test('première fois : Trouve une charge pour 6-8 reps', () => {
  assert.deepEqual(sugPill({ kind: 'first', w: null, lo: 6, hi: 8 }), {
    up: false, goal: 'Trouve une charge pour 6-8 reps', why: 'Première fois : choisis une charge qui te laisse 1 à 2 reps en réserve (RIR 1-2).',
  });
});

test('remplaçant jamais fait avec un poids de départ : Départ : environ 8 kg × 10-15 (sinon la pastille habituelle)', () => {
  assert.deepEqual(sugPill({ kind: 'first', w: null, lo: 10, hi: 15, start: 8 }), {
    up: false, goal: 'Départ : environ 8 kg × 10-15', why: "Première fois : poids estimé d'après l'exercice remplacé. Change-le pour garder 1 à 2 reps en réserve (RIR 1-2).",
  });
  assert.equal(sugPill({ kind: 'first', w: null, lo: 6, hi: 8, start: 12.5 }).goal, 'Départ : environ 12,5 kg × 6-8');
  assert.equal(sugPill({ kind: 'first', w: null, lo: 6, hi: 8, start: null }).goal, 'Trouve une charge pour 6-8 reps');
  assert.equal(sugPill({ kind: 'keep', w: 10, top: 10, lo: 6, hi: 8, start: 8 }).goal, 'Objectif 10 kg × 8'); // déjà fait : le poids de départ ne sert plus
});

test('poids du corps (0 kg) et charges à virgule', () => {
  assert.equal(sugPill({ kind: 'keep', w: 0, top: 0, lo: 8, hi: 12 }).goal, 'Objectif 12 reps');
  assert.equal(sugPill({ kind: 'up', w: 2.5, top: 0, lo: 8, hi: 12 }).why, "Toutes tes séries au poids du corps ont atteint 12 reps : on monte d'un cran et on repart à 8.");
  assert.equal(sugPill({ kind: 'up', w: 102.5, top: 100, lo: 6, hi: 8 }).goal, '▲ Objectif 102,5 kg × 6+');
});

test('séance légère : mêmes kilos ou 40 % en moins, bas de la fourchette', () => {
  assert.deepEqual(sugPill({ kind: 'light', w: 60, top: 60, lo: 6, hi: 8 }), { up: false, goal: 'Léger : 60 kg × 6', why: 'Séance légère : les mêmes kilos, moins de séries. Garde 3 reps en réserve.' });
  assert.equal(sugPill({ kind: 'light', w: 36, top: 60, lo: 6, hi: 8, kg: true }).why, 'Séance légère : 40 % de kilos en moins, pour récupérer. Garde 3 reps en réserve.');
});
