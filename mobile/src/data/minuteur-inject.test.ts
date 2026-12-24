/// <reference types="node" />
// La séance avec minuteur de l'iPhone passe par l'app web. Lancer depuis mobile/ : node --test src/data/minuteur-inject.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mnInject, type MnBridge, type MnTm, type Ses } from './minuteur-inject.ts';
import type { Act } from './minuteur.ts';

const A: Act = { sport: 'hiit', kcal: 55, at: 1800000000000, end: 1800000570000, sec: 570, work: 30, rest: 30, laps: 10, done: [1, 2] }, SES: Ses = { name: 'HIIT du jeudi', ids: ['squat'], prog: 'p-1' };
function web(extra: Record<string, unknown> = {}) {
  const db: Record<string, unknown> = {}, win: { __mn?: MnBridge } = {};
  const env: Record<string, unknown> = { window: win, clone: (x: unknown) => JSON.parse(JSON.stringify(x)), Store: { get: (k: string, d: unknown) => db[k] ?? d, set: (k: string, v: unknown) => { db[k] = v; } }, latestWeight: () => 80, profile: () => ({}), ...extra };
  new Function(...Object.keys(env), mnInject)(...Object.values(env));
  return { db, mn: win.__mn! };
}
test('compte sans séance avec minuteur : rien n’est écrit', () => { const w = web(); assert.deepEqual(w.mn.get(), { voice: null, kg: 80, awake: true }); assert.deepEqual(w.db, {}); });
test('haut-parleur : le choix est gardé, sans toucher au reste', () => {
  const w = web(); w.db.minuteur = { autre: 1 }; w.mn.voice(false); assert.deepEqual(w.db.minuteur, { autre: 1, voice: false }); assert.equal(w.mn.get().voice, false);
});
test('séance, réglage, fin : c’est l’app web qui lit et écrit', () => {
  const log: unknown[] = [], f = (n: string, r: unknown) => (...a: unknown[]) => { log.push([n, ...a]); return r; }, TM: MnTm = { sport: 'hiit', work: 45, rest: 15, laps: 8, prep: 10 };
  const w = web({ mnSesOf: f('ses', { cfg: {}, ses: SES }), mnSetTm: f('tm', true), mnNote: f('note', { cardio: true }), mnUnnote: f('drop', true) });
  assert.deepEqual(w.mn.ses('HIIT du jeudi')!.ses, SES); assert.equal(w.mn.save('HIIT du jeudi', TM), true); assert.equal(w.mn.note(A, SES).cardio, true); assert.equal(w.mn.drop(A.at), true);
  assert.deepEqual(log, [['ses', 'HIIT du jeudi'], ['tm', 'HIIT du jeudi', TM], ['note', A, SES], ['drop', A.at]]);
});
test('app web plus ancienne : aucune séance avec minuteur ; une séance à noter n’est pas perdue (erreur, donc réessayée)', () => {
  const w = web(); assert.equal(w.mn.ses('x'), null); assert.equal(w.mn.save('x', {} as MnTm), false); assert.throws(() => w.mn.note(A, SES)); assert.throws(() => w.mn.drop(1));
});
