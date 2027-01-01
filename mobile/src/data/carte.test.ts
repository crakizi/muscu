/// <reference types="node" />
// Carte de l'écran verrouillé : ce qu'elle montre à chaque moment (planches 1, 2, 4 et 6). Lancer depuis mobile/ : node --test src/data/carte.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { carte, type Carte, carteOf, chargeTxt, courant, duree, type Etat, ETAT0, lireCible, type LiveVm, LIEN_FIN, reposApres, type Vue } from './carte.ts';

const T0 = new Date(2026, 11, 24, 18, 0, 0).getTime();
type Ex = LiveVm['ex'][number];
const ex = (id: string, name: string, o: Partial<Ex> = {}): Ex => ({ id, name, mt: 'wr', rr: [6, 10], rest: 120, sets: [], prev: null, planN: 4, sug: null, bw: 80, done: false, eq: 'machinex', ...o });
const S = (w: number, r: number, t = 0, o = {}) => ({ w, r, t, ...o });
const live = (exs: Ex[], o: Partial<LiveVm> = {}): LiveVm => ({ id: 'w-1', name: 'Push A', start: T0, durBase: T0, paused: null, ex: exs, ...o });
const etat = (exs: Ex[], o: Partial<Etat> = {}, l: Partial<LiveVm> = {}, u: 'kg' | 'lb' = 'kg', R: { auto?: boolean; wu?: number } = {}): Etat => ({ ...ETAT0, live: carteOf(live(exs, l), { inc: 2.5, u, ...R }), ...o });
const now = T0 + 24 * 60000 + 12000;
const voir = (E: Etat): Carte => { const c = carte(E, { now }); assert.ok(c); return c; };
const lib = (v: Vue) => v.b.map(b => (b.s ? `${b.l} ${b.s}` : b.l)).join(' | ');
const couche = (sets: Ex['sets'], o: Partial<Ex> = {}) => ex('bench', 'Développé couché', { sug: { w: 62.5 }, prev: { sets: [S(60, 9), S(60, 9), S(60, 9), S(60, 8)] }, pend: Array.from({ length: 4 - sets.length }, () => ({ k: 'n' as const, r: 8 })), sets, ...o });
const dips = (o: Partial<Ex> = {}) => ex('dips', 'Dips lestés', { mt: 'lest', prev: { sets: [S(10, 7)] }, planN: 3, ...o });

test('série à faire : les textes de la planche 1', () => {
  const c = voir(etat([couche([S(62.5, 8, T0 + 1), S(62.5, 8, T0 + 2)]), dips()])), v = c.v;
  assert.equal(v.m, 'serie'); assert.equal(v.nom, 'Développé couché'); assert.equal(v.sous, 'série 3 / 4 · la dernière fois 60 × 9');
  assert.equal(v.w, '62,5 kg'); assert.equal(v.r, '8'); assert.equal(v.sel, 'r'); assert.equal(lib(v), '−1 rep | Série faite | +1 rep'); assert.equal(v.ile, '3/4');
  assert.equal(v.t0, T0); assert.equal(c.s, undefined);
  const f = lireCible(v.b[1].c); assert.deepEqual({ k: f!.k, s: f!.s, i: f!.i, e: f!.e, n: f!.n, w: f!.v!.w, r: f!.v!.r }, { k: 'f', s: 'w-1', i: 0, e: 'bench', n: 2, w: 62.5, r: 8 });
});
test('toucher la charge : les boutons changent les kilos', () => {
  const v = voir(etat([couche([]), dips()], { sel: 'w' })).v;
  assert.equal(lib(v), '−2,5 kg | Série faite | +2,5 kg'); assert.equal(v.sel, 'w');
});
test('repos : compte à rebours, série suivante écrite, et la carte sait déjà revenir seule à la série', () => {
  const end = now + 107000, c = voir(etat([couche([S(62.5, 8, T0 + 1), S(62.5, 8, T0 + 2)]), dips()], { rest: { id: 9, end, total: 120 } }));
  assert.equal(c.v.m, 'repos'); assert.equal(c.v.sous, 'série 2 faite ✓'); assert.equal(c.v.t0, T0); assert.equal(c.v.ens, 'Série 3 · 62,5 kg × 8'); assert.equal(lib(c.v), '−15 s | Passer | +15 s');
  assert.deepEqual(c.v.gros, { l: 'Repos', a: end - 120000, b: end }); assert.equal(c.fin, end); assert.equal(c.s!.m, 'serie'); assert.equal(c.s!.sous, 'série 3 / 4 · la dernière fois 60 × 9');
  assert.equal(voir(etat([couche([S(62.5, 8, T0 + 1)]), dips()], { rest: { id: 9, end: now - 1, total: 120 } })).v.m, 'serie'); // repos déjà fini
});
test('exercice suivant : fini ✓, avec la coupe si un record est tombé', () => {
  const prior = { nR: 4, maxW: 60, maxR: 9, maxVol: 540, minAid: null, maxSec: 0, maxKm: 0 }, all = [1, 2, 3, 4].map(k => S(62.5, 8, T0 + k));
  const E = etat([couche(all, { prior, pend: [] }), dips()], { rest: { id: 9, end: now + 132000, total: 150 } }), v = voir(E).v;
  assert.equal(v.em, 'Exercice suivant'); assert.equal(v.nom, 'Dips lestés'); assert.equal(v.sous, 'Développé couché fini ✓'); assert.equal(v.rec, 1); assert.equal(v.ens, 'Série 1 · +10 kg × 8');
  assert.equal(voir(etat([couche(all, { pend: [] }), dips()], { rest: { id: 9, end: now + 9000, total: 150 } })).v.rec, undefined); // première fois : pas de record
});
test('durée : le temps à tenir et ✓, sans − ni + ; chrono en marche : « Encore », puis « Tenu »', () => {
  const p = ex('plank', 'Planche', { mt: 'time', planN: 3, prev: { sets: [S(0, 0, 0, { sec: 50 }), S(0, 0, 0, { sec: 50 })] }, sets: [S(0, 0, T0 + 5, { sec: 60 })], pend: [{ k: 'n', sec: 60 }, { k: 'n' }] });
  const v = voir(etat([p])).v; assert.equal(v.m, 'duree'); assert.equal(v.tenir, '60 s'); assert.equal(v.sous, 'série 2 / 3 · la dernière fois 50 s'); assert.equal(lib(v), 'Série faite'); assert.equal(v.w, undefined);
  const t0 = now - 22000, c = voir(etat([p], { chrono: { t0, goal: 60, i: 0, exId: 'plank', idx: 0 } }));
  assert.equal(c.v.m, 'chrono'); assert.equal(c.v.sous, 'série 2 / 3 · vise 60 s'); assert.deepEqual(c.v.gros, { l: 'Encore', a: t0, b: t0 + 60000 }); assert.equal(lib(c.v), 'Fini'); assert.equal(c.fin, t0 + 60000);
  assert.deepEqual(c.s!.gros, { l: 'Tenu', a: t0, b: 0, up: 1 }); assert.equal(lireCible(c.v.b[0].c)!.t0, t0);
  assert.equal(voir(etat([p], { chrono: { t0, goal: 0, i: 0, exId: 'plank', idx: 0 } })).v.gros!.up, 1); // sans objectif
});
test('superset tour par tour : on alterne, un seul repos, quand le tour est fini, quel que soit l’ordre', () => {
  const a = (n: number) => ex('curl', 'Curl haltères', { ss: 'A', planN: 3, rest: 90, sug: { w: 14 }, sets: Array.from({ length: n }, (_, k) => S(14, 10, T0 + k * 10 + 1)) });
  const b = (n: number) => ex('tri', 'Triceps poulie', { ss: 'A', planN: 3, rest: 90, sug: { w: 25 }, sets: Array.from({ length: n }, (_, k) => S(25, 12, T0 + k * 10 + 2)) });
  const v1 = voir(etat([a(1), b(1)])).v; assert.equal(v1.nom, 'Curl haltères'); assert.equal(v1.sous, 'superset 1 / 2 · série 2 / 3'); assert.equal(v1.ens, 'Triceps poulie, sans repos');
  const v2 = voir(etat([a(2), b(1)])).v; assert.equal(v2.nom, 'Triceps poulie'); assert.equal(v2.sous, 'superset 2 / 2 · série 2 / 3'); assert.equal(v2.ens, 'repos 1:30');
  assert.equal(voir(etat([a(3), b(2)])).v.ens, undefined); // dernière du groupe et de la séance : rien ensuite
  const r = voir(etat([a(2), b(2)], { rest: { id: 1, end: now + 5000, total: 90 } })).v; assert.equal(r.nom, 'Curl haltères'); assert.equal(r.sous, 'superset 1 / 2 · série 3 / 3');
  const L = etat([a(1), b(1)]).live!; assert.equal(reposApres(L, 0), 0); assert.equal(reposApres(L, 1), 0); // tour 2 : il reste toujours l'autre
  L.ex[1].done = true; assert.equal(reposApres(L, 0), 90); // un membre « Fini » ne bloque pas le repos
  // commencé par le 2e exercice : la carte propose le 1er, puis le repos part (celui du dernier du groupe)
  const I = etat([a(1), { ...b(2), rest: 75 }]), vi = voir(I).v; assert.equal(vi.nom, 'Curl haltères'); assert.equal(vi.ens, 'repos 1:15'); assert.equal(reposApres(I.live!, 0), 75);
  // trois exercices, le dernier a une série de moins : le 3e tour se finit à deux
  const c3 = ex('abs', 'Crunch', { ss: 'A', planN: 2, rest: 60, sug: { w: 20 }, sets: [S(20, 12, T0 + 3), S(20, 12, T0 + 13)] }), v3 = voir(etat([a(3), b(2), c3])).v; assert.equal(v3.nom, 'Triceps poulie'); assert.equal(v3.sous, 'superset 2 / 3 · série 3 / 3'); assert.equal(reposApres(etat([a(3), b(2), c3]).live!, 1), 60);
});
test('dernière série, puis tout est fait : « Terminer la séance » ouvre l’appli, sans flèche', () => {
  const d = (n: number) => dips({ planN: 1, sets: n ? [S(10, 8, T0 + 9)] : [], pend: n ? [] : [{ k: 'n' }] });
  const v = voir(etat([d(0)])).v; assert.equal(v.sous, 'dernière série de la séance'); assert.equal(v.fort, 1); assert.equal(v.w, '+10 kg');
  const f = voir(etat([d(1)], { rest: { id: 1, end: now + 9000, total: 90 } })).v; // même si un repos tourne
  assert.equal(f.m, 'fini'); assert.equal(f.nom, 'Toutes tes séries sont faites'); assert.equal(f.sous, 'Push A · 1 série'); assert.equal(f.b.length, 1); assert.equal(f.b[0].l, 'Terminer la séance'); assert.equal(f.b[0].u, LIEN_FIN); assert.doesNotMatch(f.b[0].l, /[↗→]/);
});
test('pause : temps figé, une heure (pas des minutes qui vieilliraient), un seul bouton', () => {
  const v = voir(etat([couche([S(62.5, 8, T0 + 60000), S(62.5, 8, T0 + 120000)])], {}, { paused: T0 + 24 * 60000 + 12000 })).v;
  assert.equal(v.m, 'pause'); assert.equal(v.dur, '24:12'); assert.equal(v.t0, undefined); assert.equal(v.sous, 'pas de série depuis 18:02'); assert.equal(v.ens, 'Développé couché · série 3 / 4 t’attend'); assert.equal(lib(v), 'Je continue');
});
test('séance terminée : plus de carte ; séance libre sans exercice : pas de carte vide', () => {
  assert.equal(carte(ETAT0, { now }), null);
  const v = voir(etat([])).v; assert.equal(v.nom, 'Aucune série à faire'); assert.equal(v.b[0].l, 'Ouvrir la séance');
});
test('livres : charge arrondie aux vrais disques, pas de 5 lb', () => {
  const v = voir(etat([couche([], { sug: { w: 61 }, prev: { sets: [S(130 * 0.45359237, 9)] } })], { sel: 'w' }, {}, 'lb')).v;
  assert.equal(v.w, '135 lb'); assert.equal(v.sous, 'série 1 / 4 · la dernière fois 130 × 9'); assert.equal(lib(v), '−5 lb | Série faite | +5 lb');
});
test('charge inconnue : jamais « 0 kg », pas de ✓, on choisit la charge', () => {
  const v = voir(etat([ex('new', 'Presse', { planN: 3 })])).v; assert.equal(v.w, '— kg'); assert.equal(v.sel, 'w'); assert.equal(lib(v), '−2,5 kg | Choisir la charge | +2,5 kg'); assert.equal(v.b[1].c, undefined);
});
test('reps seules, assisté, échauffement, drop set, distance', () => {
  const r = voir(etat([ex('pu', 'Pompes', { mt: 'r', prev: { sets: [S(0, 12)] } }), dips()])).v; assert.equal(r.w, undefined); assert.equal(r.r, '13'); assert.equal(r.sous, 'série 1 / 4 · la dernière fois 12 reps');
  assert.equal(chargeTxt(20, 'assist', 'kg'), 'aide 20 kg');
  const w = voir(etat([couche([], { pend: [{ k: 'w' }, { k: 'n' }] }), dips()])); assert.equal(w.v.sous, 'échauffement'); assert.equal(w.v.ile, 'éch.');
  const d = voir(etat([couche([S(62.5, 8, 1)], { pend: [{ k: 'd' }] }), dips()])).v; assert.equal(d.sous, 'série 2 / 2 · drop set'); assert.equal(d.w, '47,5 kg');
  assert.equal(voir(etat([ex('run', 'Tapis', { mt: 'dist', prev: { sets: [S(0, 0, 0, { km: 5, sec: 1740 })] } })])).v.tenir, '5 km');
});
test('ordre des exercices : retirés et « Finis » jamais proposés, un exercice sauté revient à la fin', () => {
  const L = (exs: Ex[]) => courant(carteOf(live(exs), { inc: 2.5 }));
  assert.equal(L([couche([], { hidden: true }), dips()])!.i, 1); assert.equal(L([couche([], { done: true }), dips()])!.i, 1);
  assert.equal(L([couche([]), dips({ planN: 1, sets: [S(10, 8, 5)], pend: [] })])!.i, 0); // couché sauté, dips finis → on revient au couché
  assert.equal(L([couche([S(60, 8, 1)]), dips({ sets: [S(10, 8, 5)] })])!.i, 1); // on reste là où la dernière série a été faite
});
test('noms très longs : coupés, et la carte tient toujours dans les 4 Ko d’Apple', () => {
  const nom = 'Développé couché incliné avec haltères prise neutre et arrêt en bas, version très longue écrite à la main '.repeat(3), id = 'perso_' + 'x'.repeat(40);
  const c = voir(etat([ex(id, nom, { sug: { w: 62.5 }, prev: { sets: [S(60, 9)] }, ss: 'A', sets: [S(60, 9, 1)] }), ex(id + 'b', nom, { sug: { w: 20 }, ss: 'A', sets: [S(20, 9, 2)] })], { rest: { id: 1, end: now + 90000, total: 90 } }, { name: nom }));
  assert.ok(c.v.nom.length <= 60 && c.v.nom.endsWith('…')); const o = new TextEncoder().encode(JSON.stringify(c)).length; assert.ok(o < 3500, `${o} octets`);
});
test('durée écrite : minutes puis heures', () => { assert.equal(duree(24 * 60000 + 12000), '24:12'); assert.equal(duree(3600000 + 5 * 60000 + 9000), '1:05:09'); assert.equal(duree(-5), '0:00'); });
test('les réglages du repos valent aussi sur la carte : coupé, ou un autre repos après un échauffement', () => {
  const wu = couche([], { prev: null, pend: [{ k: 'w' }, { k: 'n', r: 8 }] });
  assert.equal(reposApres(etat([wu], {}, {}, 'kg', { wu: 45 }).live!, 0, true), 45); assert.equal(reposApres(etat([wu]).live!, 0, true), 60); assert.equal(reposApres(etat([wu], {}, {}, 'kg', { auto: false }).live!, 0, true), 0);
  assert.equal(reposApres(etat([couche([])], {}, {}, 'kg', { auto: false }).live!, 0), 0);
});
test('mêmes charges que l’écran : charge du jour suivie, conseil coupé, reps visées, semaine légère', () => {
  const n3 = (o: Partial<Ex>) => couche([S(57.5, 8, T0 + 1)], { pend: [{ k: 'n' }, { k: 'n' }, { k: 'n' }], sug: { w: 62.5, reps: [9, 8, 7, 7] }, ...o });
  const v = voir(etat([n3({ cd: { fol: true } })])).v; assert.equal(v.w, '57,5 kg'); assert.equal(v.r, '8'); // ma série du jour
  assert.equal(voir(etat([n3({ cd: { fol: false } })])).v.w, '62,5 kg');
  const off = voir(etat([n3({ cd: { off: true }, sug: { w: null, kind: 'off' } })])).v; assert.equal(off.w, '60 kg'); assert.equal(off.r, '9'); // conseil coupé : la dernière séance, sans rien ajouter
  const L = voir(etat([couche([], { pend: [{ k: 'n' }], sug: { w: 50, kind: 'light', kg: true } })], {}, { light: true })).v; assert.equal(L.w, '50 kg'); assert.equal(L.r, '6');
});
test('exercice reporté (« Finir en 10 minutes ») : la carte ne le propose plus', () => {
  assert.equal(voir(etat([couche([], { pd: { put: true } }), dips()])).v.nom, 'Dips lestés');
});
test('dernier exercice remplacé ou reporté après une série : on continue à sa place, pas au début', () => {
  const p = (n: number) => Array.from({ length: n }, () => ({ k: 'n' as const, w: 40, r: 8 })), E = [ex('a', 'A', { pend: p(2) }), ex('b', 'B', { swapped: true, sets: [S(40, 8, T0 + 1)], pend: p(1) }), ex('c', 'C', { pend: p(2) })];
  assert.equal(voir(etat(E)).v.nom, 'C'); assert.equal(voir(etat([E[0], E[2], { ...E[1], id: 'z' }])).v.nom, 'A'); // après le dernier, on revient au premier sauté
});
