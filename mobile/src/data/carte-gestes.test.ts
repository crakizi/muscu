/// <reference types="node" />
// La file des gestes de l'écran verrouillé, avec le vrai code injecté dans le moteur : une série n'est jamais comptée deux fois ni perdue.
// Lancer depuis mobile/ : node --test src/data/carte-gestes.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { carte, carteOf, courant, type LiveVm } from './carte.ts';
import { accuser, aEnvoyer, type Appui, depuisApp, type Fichier, FICHIER0, lireFichier, recevoir, type Reponse } from './carte-gestes.ts';
import { carteInject } from './carte-inject.ts';

const T0 = 1_800_000_000_000, MIN = 60000;
type Set_ = { w: number; r: number; t: number; wu?: boolean; sec?: number; k?: string; rir?: number | null };
type W = { live: boolean; name: string; start: number; ex: { id: string; sets: Set_[]; pend?: unknown; ss?: string; hidden?: boolean }[]; gst?: string[]; gsr?: string[]; paused?: number; pauses?: { a: number; b?: number }[]; end?: number; auto?: number; autoEx?: W['ex']; past?: boolean };

// faux moteur : la mémoire de la page web, avec le code réellement injecté ; « perdre » = l'app est coupée avant que la page ait écrit
function moteur(exs: W['ex'], o: Partial<W> = {}) {
  const st: { docs: Record<string, W>; loaded: boolean } = { docs: { 'w-1': { live: true, name: 'Push A', start: T0, ex: exs, ...o } }, loaded: true };
  const cp = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  const charger = () => {
    const ctx: Record<string, unknown> = { S: { draft: {} } }; ctx.window = ctx;
    const get = (id: string) => st.docs[id];
    ctx.Store = { get, set: (id: string, d: W) => { st.docs[id] = cp(d); }, get loaded() { return st.loaded; } };
    ctx.liveWorkout = () => { const id = Object.keys(st.docs).find(k => st.docs[k].live); return id ? { _id: id, ...st.docs[id] } : undefined; };
    ctx.updW = (f: (w: W) => void) => { const id = Object.keys(st.docs).find(k => st.docs[k].live); if (!id) return; const d = cp(st.docs[id]); f(d); st.docs[id] = d; };
    vm.runInNewContext(carteInject, ctx); return (L: unknown[]) => cp((ctx.carteGestes as (l: unknown) => Reponse[])(cp(L)));
  };
  const lireVm = (): LiveVm | null => { const w = st.docs['w-1']; if (!w?.live) return null; const pause = (w.pauses || []).filter(p => p.b).reduce((t, p) => t + p.b! - p.a, 0);
    return { id: 'w-1', name: w.name, start: w.start, durBase: w.start + pause, paused: w.paused ?? null, ex: w.ex.map(e => ({ id: e.id, name: e.id, mt: e.id === 'plank' ? 'time' as const : 'wr' as const, rr: [6, 10] as [number, number], rest: 120, sets: e.sets, pend: (e.pend as never) ?? null, prev: null, planN: 4, sug: { w: 60 }, bw: 80, eq: null, done: false, ss: e.ss ?? null, hidden: e.hidden })) }; };
  return { st, charger, w: () => st.docs['w-1'], vm: lireVm, copie: () => cp(st.docs), remettre: (d: Record<string, W>) => { st.docs = d; } };
}
const ouvrir = (m: ReturnType<typeof moteur>, f = FICHIER0, o: Partial<Parameters<typeof depuisApp>[1]> = {}) => { const v = m.vm(); return depuisApp(f, { live: v ? carteOf(v, { inc: 2.5 }) : null, rest: null, chrono: null, ...o }); };
let nn = 0;
// un appui sur le bouton n° b de la carte montrée à l'heure « at » (suite : la carte revenue seule à la série)
const appui = (f: Fichier, b: number, at: number): Appui => { const c = carte(f.etat, { now: at })!; return { id: `a${++nn}`, cible: c.v.b[b].c!, at }; };
const envoyer = (f: Fichier, go: (L: unknown[]) => Reponse[], now: number, relance = false) => accuser(f, go(aEnvoyer(f, relance)), now);
const reps = (m: ReturnType<typeof moteur>, i = 0) => m.w().ex[i].sets.map(s => `${s.w}x${s.r}`).join(' ');

test('✓ : la carte passe au repos, le moteur reçoit la série avec l’heure de l’appui', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), go = m.charger(); let f = ouvrir(m);
  f = recevoir(f, [appui(f, 1, T0 + MIN)]); assert.deepEqual(f.etat.rest, { id: T0 + MIN, end: T0 + 3 * MIN, total: 120 }); assert.equal(f.ordres.length, 1);
  f = envoyer(f, go, T0 + MIN); assert.equal(reps(m), '60x10'); assert.equal(m.w().ex[0].sets[0].t, T0 + MIN); assert.equal(f.ordres.length, 0); assert.equal((m.w().ex[0].pend as unknown[]).length, 3);
});
test('double appui sur ✓ avant que la carte se redessine : une seule série', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), go = m.charger(); let f = ouvrir(m); const a = appui(f, 1, T0 + MIN), b = { ...a, id: 'b', at: a.at + 400 };
  f = envoyer(recevoir(f, [a, b]), go, T0 + 2 * MIN); assert.equal(reps(m), '60x10');
  f = envoyer(recevoir(f, [{ ...a, id: 'c', at: a.at + 5 * MIN }]), go, T0 + 9 * MIN); assert.equal(reps(m), '60x10'); // carte restée affichée longtemps
});
test('le même appui relu deux fois (app coupée avant d’effacer la file) : une seule série', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), go = m.charger(); let f = ouvrir(m); const a = appui(f, 1, T0 + MIN);
  f = lireFichier(JSON.stringify(recevoir(f, [a]))); f = envoyer(recevoir(f, [a]), go, T0 + MIN); assert.equal(reps(m), '60x10');
});
test('réponse du moteur perdue : l’ordre repart, la série n’est pas doublée', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), go = m.charger(); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0 + MIN)]);
  go(aEnvoyer(f, false)); f = envoyer(f, m.charger(), T0 + MIN, true); assert.equal(reps(m), '60x10'); assert.equal(f.ordres.length, 0);
});
test('app coupée avant que la page ait écrit : la série revient à la relance', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), avant = m.copie(); let f = ouvrir(m); f = envoyer(recevoir(f, [appui(f, 1, T0 + MIN)]), m.charger(), T0 + MIN); assert.equal(f.ordres.length, 0);
  m.remettre(avant); assert.equal(reps(m), ''); f = envoyer(lireFichier(JSON.stringify(f)), m.charger(), T0 + 5 * MIN, true); assert.equal(reps(m), '60x10');
});
test('série retirée exprès dans l’app : une relance ne la remet pas', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = envoyer(recevoir(f, [appui(f, 1, T0 + MIN)]), m.charger(), T0 + MIN);
  m.w().ex[0].sets = []; f = envoyer(f, m.charger(), T0 + 5 * MIN, true); assert.equal(reps(m), ''); assert.equal(f.ordres.length, 0);
});
test('app fermée pendant 4 séries : la carte avance sans le moteur, tout arrive ensuite dans l’ordre', () => {
  const m = moteur([{ id: 'bench', sets: [] }, { id: 'squat', sets: [] }]); let f = ouvrir(m), t = T0;
  for (let k = 0; k < 4; k++) { t += 3 * MIN; f = lireFichier(JSON.stringify(recevoir(f, [appui(f, 1, t)]))); }
  assert.equal(courant(f.etat.live!)!.i, 1); assert.equal(f.ordres.length, 4); assert.equal(carte(f.etat, { now: t + 1 })!.v.nom, 'squat');
  f = envoyer(f, m.charger(), t, true); assert.equal(m.w().ex[0].sets.length, 4); assert.deepEqual(m.w().ex[0].sets.map(s => s.t), [3, 6, 9, 12].map(k => T0 + k * MIN)); assert.equal(f.ordres.length, 0);
});
test('+1, +1, puis ✓ sur une carte pas encore redessinée : les 2 reps comptent', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); const p = appui(f, 2, T0 + MIN), v = appui(f, 1, T0 + MIN + 900);
  f = recevoir(f, [v, { ...p, id: 'p2', at: p.at + 300 }, p]); assert.equal(f.ordres.length, 1); envoyer(f, m.charger(), T0 + 2 * MIN); assert.equal(reps(m), '60x12');
});
test('toucher la charge : + ajoute 2,5 kg, et après ✓ on revient aux reps', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); const cw = carte(f.etat, { now: T0 })!.v.cw!;
  f = recevoir(f, [{ id: 'w1', cible: cw, at: T0 + 1 }]); assert.equal(f.etat.sel, 'w'); f = recevoir(f, [appui(f, 2, T0 + 2)]); assert.equal(carte(f.etat, { now: T0 })!.v.w, '62,5 kg');
  assert.equal(f.ordres[0].k, 'pend'); f = envoyer(f, m.charger(), T0 + 3); assert.deepEqual((m.w().ex[0].pend as { w?: number }[])[0].w, 62.5);
  f = recevoir(f, [appui(f, 1, T0 + 4)]); assert.equal(f.etat.sel, 'r'); envoyer(f, m.charger(), T0 + 5); assert.equal(reps(m), '62.5x10');
});
test('repos : ± 15 s, passer ; un vieux bouton n’agit pas sur le repos suivant', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0)]); const p = appui(f, 2, T0 + 1000), s = appui(f, 1, T0 + 2000);
  f = recevoir(f, [p, { ...p, id: 'pp' }]); assert.equal(f.etat.rest!.end, T0 + 150000); assert.equal(f.etat.rest!.total, 150);
  const g = recevoir(f, [s]); assert.equal(g.etat.rest, null); assert.equal(g.ordres.length, 1);
  f = recevoir(g, [appui(g, 1, T0 + 5 * MIN)]); assert.ok(f.etat.rest); assert.equal(recevoir(f, [{ ...s, id: 's2', at: T0 + 5 * MIN + 10 }]).etat.rest!.end, f.etat.rest!.end);
});
test('superset : pas de repos après le 1er, repos après le 2e', () => {
  const m = moteur([{ id: 'curl', sets: [], ss: 'A' }, { id: 'tri', sets: [], ss: 'A' }]); let f = ouvrir(m);
  f = recevoir(f, [appui(f, 1, T0 + MIN)]); assert.equal(f.etat.rest, null); assert.equal(carte(f.etat, { now: T0 + MIN })!.v.nom, 'tri'); f = recevoir(f, [appui(f, 1, T0 + 2 * MIN)]); assert.ok(f.etat.rest);
});
test('pause : « Je continue » arrête la pause à l’heure de l’appui, une seule fois', () => {
  const m = moteur([{ id: 'bench', sets: [] }], { paused: T0 + 10 * MIN, pauses: [{ a: T0 + 10 * MIN }] }); let f = ouvrir(m); const a = appui(f, 0, T0 + 25 * MIN);
  f = recevoir(f, [a, { ...a, id: 'z' }]); assert.equal(f.etat.live!.paused, null); assert.equal(f.etat.live!.durBase, T0 + 15 * MIN); envoyer(f, m.charger(), T0 + 40 * MIN);
  assert.equal(m.w().paused, undefined); assert.deepEqual(m.w().pauses, [{ a: T0 + 10 * MIN, b: T0 + 25 * MIN }]);
});
test('séance fermée toute seule entre-temps : la série y est ajoutée, et « Annuler » la garde', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0 + 9 * MIN)]);
  Object.assign(m.w(), { live: false, end: T0 + MIN, auto: T0 + 999 * MIN, ex: [{ id: 'squat', sets: [{ w: 1, r: 1, t: T0 }] }], autoEx: [{ id: 'bench', sets: [] }, { id: 'squat', sets: [{ w: 1, r: 1, t: T0 }] }] });
  f = envoyer(f, m.charger(), T0 + 1000 * MIN); assert.equal(f.ordres.length, 0); assert.equal(m.w().ex[1].id, 'bench'); assert.equal(m.w().ex[1].sets.length, 1); assert.equal(m.w().autoEx![0].sets.length, 1); assert.equal(m.w().end, T0 + 9 * MIN);
});
test('données pas prêtes ou séance pas encore là : la série attend, elle n’est pas jetée', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0)]); m.st.loaded = false;
  f = envoyer(f, m.charger(), T0 + 1); assert.equal(f.ordres.length, 1); m.st.loaded = true; const d = m.copie(); m.remettre({});
  f = envoyer(f, m.charger(), T0 + 2); assert.equal(f.ordres.length, 1); m.remettre(d); f = envoyer(f, m.charger(), T0 + 3); assert.equal(reps(m), '60x10'); assert.equal(f.ordres.length, 0);
});
test('mémoire de la carte effacée : la série part avec les valeurs affichées, une fois', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), a = appui(ouvrir(m), 1, T0 + MIN); let f = recevoir(lireFichier('{abîmé'), [a, { ...a, id: 'dbl', at: a.at + 500 }]);
  assert.equal(f.ordres.length, 1); f = envoyer(f, m.charger(), T0 + 2 * MIN); assert.equal(reps(m), '60x10');
});
test('exercice déplacé dans l’app pendant que l’ordre attendait : la série va au bon exercice', () => {
  const m = moteur([{ id: 'bench', sets: [] }, { id: 'squat', sets: [] }]); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0)]); m.w().ex.reverse(); envoyer(f, m.charger(), T0 + 1); assert.equal(reps(m, 1), '60x10'); assert.equal(reps(m, 0), '');
});
test('l’app relit une séance où l’ordre n’est pas encore joué : la carte ne recule pas', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = recevoir(f, [appui(f, 1, T0 + MIN)]); f = ouvrir(m, f); assert.equal(f.etat.live!.ex[0].sets.length, 1);
  f = envoyer(f, m.charger(), T0 + 2 * MIN); f = ouvrir(m, f); assert.equal(f.etat.live!.ex[0].sets.length, 1);
});
test('chrono : « Fini » note le temps tenu', () => {
  const m = moteur([{ id: 'plank', sets: [] }]); let f = ouvrir(m, FICHIER0, { chrono: { t0: T0, goal: 60, i: 0, exId: 'plank', idx: 0 } }); f = recevoir(f, [appui(f, 0, T0 + 47200)]);
  assert.equal(f.etat.chrono, null); envoyer(f, m.charger(), T0 + MIN); assert.equal(m.w().ex[0].sets[0].sec, 47);
});
test('séries reçues : gardées 24 h puis oubliées ; appuis illisibles ignorés', () => {
  const m = moteur([{ id: 'bench', sets: [] }]); let f = ouvrir(m); f = envoyer(recevoir(f, [appui(f, 1, T0), { id: 'x', cible: 'bidon', at: T0 }, { id: 'y', cible: '{"k":"zz","s":"w-1"}', at: T0 }]), m.charger(), T0 + 1);
  assert.equal(aEnvoyer(f, true).length, 1); f = accuser(f, [], T0 + 25 * 3600000); assert.equal(aEnvoyer(f, true).length, 0);
});
test('superset avec un échauffement pas fait : ✓ note la ligne affichée, échauffement ou série', () => {
  const P = [{ k: 'w', w: 20, r: 10 }, { k: 'n', w: 60, r: 10 }, { k: 'n', w: 60, r: 10 }], R = [{ k: 'n', w: 40, r: 12 }, { k: 'n', w: 40, r: 12 }];
  const m = moteur([{ id: 'bench', sets: [], pend: P, ss: 'A' }, { id: 'row', sets: [], pend: R, ss: 'A' }]), go = m.charger(); let f = ouvrir(m);
  assert.match(carte(f.etat, { now: T0 })!.v.sous, /échauffement/); f = envoyer(recevoir(f, [appui(f, 1, T0 + MIN)]), go, T0 + MIN); assert.deepEqual(m.w().ex[0].sets.map(s => [s.w, s.wu]), [[20, true]]);
  // carte d'avant, qui montrait déjà la série de travail : l'échauffement sauté n'est pas noté à sa place
  const m2 = moteur([{ id: 'bench', sets: [], pend: P, ss: 'A' }, { id: 'row', sets: [], pend: R, ss: 'A' }]); let g = ouvrir(m2);
  g = envoyer(recevoir(g, [{ id: 'vieux', cible: JSON.stringify({ k: 'f', s: 'w-1', i: 0, e: 'bench', n: 0, v: { w: 60, r: 10 } }), at: T0 + MIN }]), m2.charger(), T0 + MIN);
  assert.deepEqual(m2.w().ex[0].sets.map(s => [s.w, s.r, !!s.wu]), [[60, 10, false]]);
});
test('cent réglages plus tard : une série retirée ne revient pas, une pause n’est pas levée', () => {
  const m = moteur([{ id: 'bench', sets: [] }]), go = m.charger(); let f = ouvrir(m); f = envoyer(recevoir(f, [appui(f, 1, T0 + MIN)]), go, T0 + MIN); const log = f.recus[0]; assert.ok(log);
  const regl = (k: number) => ({ g: `p${k}`, s: 'w-1', at: T0 + 2 * MIN, k: 'pend', i: 0, e: 'bench', n: 1, pend: [{ k: 'n', w: 60, r: 5 + (k % 5) }] }); for (let k = 0; k < 100; k++) assert.equal(go([regl(k)])[0].r, 'ok');
  m.w().paused = T0 + 3 * MIN; m.w().pauses = [{ a: T0 + 3 * MIN }]; assert.equal(m.charger()([log])[0].r, 'deja'); assert.equal(m.w().paused, T0 + 3 * MIN); assert.equal(m.w().ex[0].sets.length, 1);
  m.w().ex[0].sets = []; assert.equal(m.charger()([log])[0].r, 'deja'); assert.equal(m.w().ex[0].sets.length, 0); assert.ok(m.w().gsr!.length <= 40);
});
