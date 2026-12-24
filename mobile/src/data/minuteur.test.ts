/// <reference types="node" />
// Règles du minuteur effort / repos. Mêmes cas que l'app web : minuteur.cases.json (dev/testminuteur.py).
// Lancer : node --test src/data/minuteur.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as M from './minuteur.ts';

const C = JSON.parse(readFileSync(new URL('./minuteur.cases.json', import.meta.url), 'utf8'));
type Op = [string, number];
const T0 = 1_800_000_000_000, ms = (s: number) => T0 + Math.round(s * 1000);
const cfg = (k: string) => M.clean(C.cfg[k]);
function play(c: string, ops: Op[]): { run: M.Run; t: number } {
  let run = M.start(cfg(c), T0), t = 0;
  for (const [op, at] of ops) { t = at;
    if (op === 'many') for (let x = 0; x <= at; x += 0.2) run = M.advance(run, ms(x)).run;
    run = op === 'pause' ? M.pause(run, ms(at)) : op === 'go' ? M.resume(run, ms(at)) : op === 'skip' ? M.skip(run, ms(at)) : op === 'end' ? M.finish(run, ms(at)) : M.advance(run, ms(at)).run; }
  return { run, t };
}
const pick = (o: Record<string, unknown>, k: string[]) => Object.fromEntries(k.map(x => [x, x === 'frac' ? Math.round((o[x] as number) * 1e4) / 1e4 : o[x]]));

test('réglage : bornes et valeurs de départ', () => { for (const c of C.clean) assert.deepEqual(M.clean(c.in), c.got, c.why); });
test('durée et calories des 6 réglages tout prêts (70 kg)', () => {
  for (const c of C.total) { const k = M.clean({ sport: c.sport }), s = M.totalSec(k); assert.equal(s, c.sec, c.sport); assert.equal(M.durTxt(s), c.txt); assert.equal(M.kcalTxt(M.kcalOf(c.sport, 70, s)), `≈ ${c.kcal} kcal`, c.sport); } });
for (const c of C.runs) test(c.why, () => {
  const { run, t } = play(c.cfg, c.ops);
  if (c.view) { assert.equal(run.over, null); assert.deepEqual(pick(M.view(run, ms(t)), Object.keys(c.view)), c.view); }
  if ('over' in c) assert.equal(run.over, ms(c.over));
  if ('act' in c) { const a = M.actOf(run, 70); assert.deepEqual(a && c.act ? pick(a, Object.keys(c.act)) : a, c.act); }
});
test("l'état d'avant ne change jamais", () => { const a = M.start(cfg('hiit'), T0), s = JSON.stringify(a); M.advance(a, ms(400)); M.pause(a, ms(5)); M.skip(a, ms(5)); M.finish(a, ms(50)); assert.equal(JSON.stringify(a), s); });
test('ce qui est noté à la fin', () => {
  const a = M.actOf(play('hiit', [['adv', 600]]).run, 70); assert.deepEqual(a, { sport: 'hiit', kcal: 57, at: T0, end: ms(580), sec: 570, work: 30, rest: 30, laps: 10, done: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }); });
test('étapes passées depuis la dernière fois', () => { for (const c of C.passed) assert.deepEqual(M.advance(play(c.cfg, c.ops).run, ms(c.at)).passed, c.got, c.why); });
test('revenir où on était : une copie mise en pause au départ, reprise au retour', () => {
  const seen = M.pause(play('hiit', [['adv', 200]]).run, ms(200)), back = M.resume(seen, ms(400)), v = M.view(back, ms(400));
  assert.deepEqual([v.k, v.lap, v.left], ['work', 4, 20]); });
test('ce qui est écrit sous le chiffre', () => { for (const c of C.next) { const k = cfg(c.cfg); assert.deepEqual(M.nextOf(k, c.i), c.got, c.why); assert.equal(M.stepsOf(k)[c.i].k === 'work' ? M.exAt(k, M.stepsOf(k)[c.i].lap) : '', c.ex, c.why); } });
test('phrases de la voix', () => { for (const c of C.say) assert.equal(M.sayOf(cfg(c.cfg), c.i), c.got); });
test('quand la voix parle', () => { for (const c of C.voice) { const [own, alert, voice, n, off] = c.a; assert.equal(M.voiceOn(off, alert, voice, n, own), c.got, c.why); } });
test('bips', () => { for (const c of C.beep) assert.equal(M.beepAt(c.a[0], c.a[1], c.a[2]), c.got, c.why); });
test('calories prudentes', () => { for (const c of C.kcal) assert.equal(M.kcalOf(c.a[0], c.a[1], c.a[2]), c.got, c.why); });
test('− et + ; temps tapé ; textes', () => {
  for (const [k, v, d, r] of C.nudge) assert.equal(M.nudge(k, v, d), r, `${k} ${v} ${d}`);
  for (const [t, r] of C.parse) assert.equal(M.parse(t), r, t);
  for (const [s, r] of C.val) assert.equal(M.valTxt(s), r);
  for (const [s, r] of C.clock) assert.equal(M.clock(s), r); });
test('notifications : une par changement, jamais plus de 64, aucune en pause', () => {
  const r = M.start(cfg('hiit'), T0), P = M.planOf(r); assert.equal(P.length, 20);
  assert.deepEqual(P[0], { at: ms(10), k: 'work', title: 'EFFORT, 30 s', body: 'Tour 1 sur 10' });
  assert.deepEqual(P[1], { at: ms(40), k: 'rest', title: 'REPOS, 30 s', body: 'Tour 1 sur 10 fini. Ensuite : effort, tour 2.' });
  assert.deepEqual(P[19], { at: ms(580), k: 'end', title: 'Séance terminée', body: 'HIIT · 10 tours · 9 min 30' });
  assert.equal(M.planOf(M.start(cfg('exos'), T0))[1].body, 'Tour 1 sur 10 fini. Ensuite : squats sautés.');
  assert.equal(M.planOf(M.start(M.clean({ sport: 'yoga', laps: 99, prep: 60 }), T0)).length, 60);
  assert.deepEqual(M.planOf(M.pause(r, ms(20))), []); });
test('notifications : jamais plus que la place libre, la fin toujours gardée', () => {
  const p = M.planOf(M.start(M.clean({ sport: 'circuit', laps: 30 }), 0)); assert.equal(p.length, 60);
  assert.equal(M.fitPlan(p, 62).length, 60); const q = M.fitPlan(p, 55); assert.equal(q.length, 55); assert.equal(q[54].k, 'end'); assert.equal(q[53], p[53]); assert.deepEqual(M.fitPlan(p, 0), []);
});
