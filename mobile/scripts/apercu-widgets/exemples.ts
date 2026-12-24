// Tous les moments de la carte de séance, avec des données inventées : servent aux tests (src/data/carte-dessin.test.ts) et aux images
// d'aperçu (images.mjs).
import { type Carte, carte, type CarteSet, carteOf, type Etat, ETAT0, type LiveVm } from '../../src/data/carte.ts';

type Ex = LiveVm['ex'][number];
const ex = (id: string, name: string, o: Partial<Ex> = {}): Ex => ({ id, name, mt: 'wr', rr: [6, 10], rest: 120, sets: [], prev: null, planN: 4, sug: null, bw: 80, done: false, eq: 'machinex', ...o });
export function cartes(now: number): Record<string, Carte> {
  const T0 = now - 24 * 60000 - 12000, S = (w: number, r: number, k = 0, o = {}): CarteSet => ({ w, r, t: T0 + k, ...o });
  const etat = (exs: Ex[], o: Partial<Etat> = {}, l: Partial<LiveVm> = {}, u: 'kg' | 'lb' = 'kg'): Etat => ({ ...ETAT0, live: carteOf({ id: 'w-1', name: 'Push A', start: T0, durBase: T0, paused: null, ex: exs, ...l }, { inc: 2.5, u }), ...o });
  const couche = (sets: CarteSet[], o: Partial<Ex> = {}) => ex('bench', 'Développé couché', { sug: { w: 62.5 }, prev: { sets: [S(60, 9), S(60, 9), S(60, 9), S(60, 8)] }, pend: Array.from({ length: 4 - sets.length }, () => ({ k: 'n' as const, r: 8 })), sets, ...o });
  const dips = (o: Partial<Ex> = {}) => ex('dips', 'Dips lestés', { mt: 'lest', prev: { sets: [S(10, 7)] }, planN: 3, ...o });
  const planche = ex('plank', 'Gainage planche', { mt: 'time', planN: 3, prev: { sets: [S(0, 0, 0, { sec: 50 })] }, sets: [S(0, 0, 5, { sec: 60 })], pend: [{ k: 'n', sec: 60 }, { k: 'n' }] });
  const curl = (n: number) => ex('curl', 'Curl haltères', { ss: 'A', planN: 3, rest: 90, sug: { w: 14 }, sets: Array.from({ length: n }, (_, k) => S(14, 10, k * 10 + 1)) });
  const tri = (n: number) => ex('tri', 'Triceps poulie', { ss: 'A', planN: 3, rest: 90, sug: { w: 25 }, sets: Array.from({ length: n }, (_, k) => S(25, 12, k * 10 + 2)) });
  const prior = { nR: 4, maxW: 60, maxR: 9, maxVol: 540, minAid: null, maxSec: 0, maxKm: 0 }, deux = [S(62.5, 8, 1), S(62.5, 8, 2)];
  const long = 'Développé couché incliné avec haltères prise neutre et arrêt en bas, version très longue écrite à la main', rest = (s: number, total: number) => ({ id: 9, end: now + s * 1000, total });
  const E: Record<string, Etat> = {
    serie: etat([couche(deux), dips()]), 'serie-charge': etat([couche(deux), dips()], { sel: 'w' }), repos: etat([couche(deux), dips()], { rest: rest(107, 120) }),
    'repos-exercice-suivant': etat([couche([1, 2, 3, 4].map(k => S(62.5, 8, k)), { prior, pend: [] }), dips()], { rest: rest(132, 150) }), 'repos-long': etat([couche(deux), dips()], { rest: rest(700, 900) }),
    superset: etat([curl(1), tri(1)]), 'superset-repos': etat([curl(2), tri(2)], { rest: rest(60, 90) }), duree: etat([planche]), chrono: etat([planche], { chrono: { t0: now - 22000, goal: 60, i: 0, exId: 'plank', idx: 0 } }),
    'chrono-objectif': etat([planche], { chrono: { t0: now - 71000, goal: 60, i: 0, exId: 'plank', idx: 0 } }), pause: etat([couche(deux), dips()], {}, { paused: now }), fini: etat([couche([1, 2, 3, 4].map(k => S(62.5, 8, k)), { pend: [] })]),
    'charge-inconnue': etat([ex('new', 'Presse à cuisses', { planN: 3 })]), pompes: etat([ex('pu', 'Pompes', { mt: 'r', prev: { sets: [S(0, 12)] } }), dips()]), livres: etat([couche(deux), dips()], { sel: 'w' }, {}, 'lb'),
    'nom-long': etat([ex('l', long, { sug: { w: 142.5 }, prev: { sets: [S(140, 12), S(140, 12), S(140, 12)] }, sets: deux }), dips()]), 'nom-long-superset': etat([ex('l', long, { ss: 'A', sug: { w: 142.5 } }), ex('m', long, { ss: 'A', sug: { w: 22 } })]),
    'nom-long-repos': etat([couche([1, 2, 3, 4].map(k => S(62.5, 8, k)), { name: long, pend: [] }), ex('l', long, { sug: { w: 142.5 } })], { rest: rest(132, 150) }),
  };
  return Object.fromEntries(Object.entries(E).map(([k, e]) => [k, carte(e, { now })!]));
}
