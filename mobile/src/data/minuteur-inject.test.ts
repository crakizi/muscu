/// <reference types="node" />
// Le minuteur de l'iPhone écrit dans les données de l'app web. Lancer depuis mobile/ : node --test src/data/minuteur-inject.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mnInject, type MnBridge } from './minuteur-inject.ts';
import type { Act } from './minuteur.ts';

const A = (at: number): Act => ({ type: 'HIIT', min: 9.5, kcal: 55, at, src: 'minuteur', sec: 570, work: 30, rest: 30, laps: 10 });
const at = new Date(2026, 11, 24, 18, 42).getTime(), K = 'd-2026-12-24';
type Doc = Record<string, unknown> & { acts?: Act[] };
function web(extra: Record<string, unknown> = {}) {
  const db: Record<string, Doc> = {}, win: { __mn?: MnBridge } = {}, pad = (n: number) => String(n).padStart(2, '0');
  const env: Record<string, unknown> = { window: win, clone: (x: unknown) => JSON.parse(JSON.stringify(x)), Store: { get: (k: string, d: unknown) => db[k] ?? d, set: (k: string, v: Doc) => { db[k] = v; } },
    dateKey: (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, day: (k: string) => db['d-' + k] ?? { entries: [] }, saveDay: (k: string, v: Doc) => { db['d-' + k] = v; },
    latestWeight: () => 80, profile: () => ({}), liveWorkout: () => null, ...extra };
  new Function(...Object.keys(env), mnInject)(...Object.values(env));
  return { db, mn: win.__mn! };
}
test('compte qui n’a jamais utilisé le minuteur : rien n’est écrit', () => { const w = web(); assert.deepEqual(w.mn.get(), { doc: {}, kg: 80, awake: true }); assert.deepEqual(w.db, {}); });
test('réglages : seulement le sport utilisé et la voix changent', () => {
  const w = web(); w.mn.put({ sport: 'hiit', cfg: { work: 30, rest: 30, laps: 10, prep: 10, ex: ['Burpees'] } }); w.mn.put({ sport: 'yoga', cfg: { work: 60, rest: 10, laps: 12, prep: 10, ex: [] } }); w.mn.put({ voice: false });
  const d = w.db.minuteur as { last: string; voice: boolean; cfg: Record<string, unknown> }; assert.equal(d.last, 'yoga'); assert.equal(d.voice, false); assert.deepEqual(Object.keys(d.cfg), ['hiit', 'yoga']);
});
test('activité notée au jour du départ, une seule fois, sans toucher aux autres', () => {
  const w = web(); w.db[K] = { entries: [{ n: 1 }], acts: [{ type: 'Foot', min: 60, kcal: 400 } as unknown as Act] };
  w.mn.note(A(at)); w.mn.note(A(at)); assert.equal(w.db[K].acts!.length, 2); assert.equal((w.db[K].entries as unknown[]).length, 1);
  w.mn.drop(at); assert.deepEqual(w.db[K].acts!.map(x => x.type), ['Foot']); w.mn.drop(at); assert.equal(w.db[K].acts!.length, 1);
});
test('pendant une séance de muscu : 0 kcal, déjà comptées dans la séance', () => {
  const w = web({ liveWorkout: () => ({ _id: 'x' }) }); const r = w.mn.note(A(at)); assert.equal(r.inW, true); assert.equal(w.db[K].acts![0].kcal, 0);
});
test('type du jour dit par l’app web ; absent avec une version plus ancienne', () => {
  assert.equal(web({ dayTypeAuto: () => ({ type: 'cardio' }) }).mn.note(A(at)).cardio, true); assert.equal(web().mn.note(A(at)).cardio, false);
});
test('propositions d’exercices : rien si l’app web ne sait pas chercher', () => {
  assert.deepEqual(web().mn.sug('gai', []), []);
  const w = web({ exAddData: () => ({ items: [], stats: {} }), exSearch: () => ['Gainage (planche)', 'Gainage latéral', 'x'.repeat(41)].map(name => ({ name })) });
  assert.deepEqual(w.mn.sug('gai', ['gainage latéral']), ['Gainage (planche)']); assert.deepEqual(w.mn.sug('g', []), []);
});
