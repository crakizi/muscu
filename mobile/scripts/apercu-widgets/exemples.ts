// Tous les moments de la carte de séance, avec des données inventées : servent aux tests (src/data/carte-dessin.test.ts) et aux images
// d'aperçu (images.mjs).
import { type Brut, cleJour, type Props, vue, type W } from '../../src/data/widgets-donnees.ts';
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

// ---------- widgets : des données d'exemple (inventées) et leurs cas vides ----------
export function donnees(now: number): Brut {
  const k = cleJour(now), j = (n: number) => { const [a, m, d] = k.split('-').map(Number); return cleJour(new Date(a, m - 1, d + n, 12).getTime()); };
  return {
    jour: k, u: 'kg', mode: 'both', live: null, fait: null, jours: Array.from({ length: 40 }, (_, i) => j(-2 * i - 1)),
    prog: { days: 4, rest: 0, seances: [
      { n: 'Push A', nb: 6, min: 55, ex: [{ n: 'Développé couché', mt: 'wr', w: 62.5 }, { n: 'Dips lestés', mt: 'lest', w: 10 }, { n: 'Élévations latérales', mt: 'wr', w: 9 }] },
      { n: 'Pull A', nb: 6, min: 50, ex: [{ n: 'Tractions', mt: 'lest', w: 0 }, { n: 'Rowing barre', mt: 'wr', w: 60 }, { n: 'Curl incliné', mt: 'wr', w: 12 }] },
      { n: 'Jambes et abdos, version longue du dimanche', nb: 3, min: 0, ex: [{ n: 'Squat', mt: 'wr', w: 100 }, { n: 'Soulevé de terre roumain avec haltères', mt: 'wr', w: 32.5 }, { n: 'Gainage', mt: 'time', w: 0 }] }] },
    course: [{ j: k, km: 5.2, sec: 1810 }, { j: j(-20), km: 7.2, sec: 0 }],
    nutri: { n: 5, kcal: 1840, p: 112, c: 190, f: 58, T: [0, 1, 2].map(i => ({ j: j(i), kcal: i ? 2400 : 2600, p: 160, c: 280, f: 78, type: i ? 'repos' : 'muscu' })) },
    frigo: { n: 9, l: [{ n: 'Poulet', e: j(1) }, { n: 'Épinards', e: j(2) }, { n: 'Yaourts', e: j(3) }, { n: 'Riz', e: j(6) }] },
    recettes: [{ n: 'Bowl poulet, riz, avocat', kcal: 640, p: 48, have: 4, tot: 5, fit: 0.9 }, { n: 'Omelette aux épinards et pommes de terre rissolées', kcal: 820, p: 36, have: 3, tot: 5, fit: 0.7 }],
    amis: { n: 5, l: [{ n: 'Mina', s: 'Jambes' }, { n: 'Joël', s: 'Course, 6 km' }, { n: 'Sacha', s: 'Pull' }] },
  };
}
export function widgets(now: number): Record<string, [W, Props]> {
  const B = donnees(now), v = (w: W, x: Partial<Brut> = {}, at = now, eau: Record<string, number> = {}): [W, Props] => [w, vue(w, { ...B, ...x }, at, eau)], P = B.prog!, N = B.nutri!, k = cleJour(now);
  return {
    A: v('A'), 'A-long': ['A', { ...v('A')[1], i: 2 }], 'A-aucun': v('A', { prog: null }), 'A-repos': v('A', { prog: { ...P, rest: 1 } }), 'A-fait': v('A', { fait: { n: 'Push A', min: 58 }, prog: { ...P, rest: 2 } }), 'A-encours': v('A', { live: { n: 'Push A', t0: now - 14e5 } }),
    B: v('B'), 'B-zero': v('B', { jours: [] }), 'B-libre': v('B', { prog: null }), C: v('C'), 'C-vide': v('C', { course: [] }),
    D: v('D'), 'D-rien': v('D', { nutri: { ...N, n: 0, kcal: 0, p: 0, c: 0, f: 0 } }), 'D-dessus': v('D', { nutri: { ...N, kcal: 2720, p: 158, c: 305, f: 84 } }), 'D-eteinte': v('D', { nutri: null }),
    E: v('E'), 'E-eau': v('E', {}, now, { [k]: 1250 }), 'E-eteinte': v('E', { nutri: null }), F: v('F'), 'F-long': ['F', { ...v('F')[1], i: 1 }], 'F-notes': v('F', { nutri: { ...N, kcal: 2550 } }), 'F-vide': v('F', { recettes: [] }),
    G: v('G'), 'G-un': v('G', { amis: { n: 5, l: [{ n: 'Mina', s: 'Jambes' }] } }), 'G-aucun': v('G', { amis: null }), 'G-personne': v('G', { amis: { n: 2, l: [] } }), H: v('H'), 'H-rien': v('H', { frigo: { n: 3, l: [{ n: 'riz', e: B.frigo!.l[3].e }] } }), 'H-vide': v('H', { frigo: { n: 0, l: [] } }),
  };
}
export const TAILLES: Record<W, string[]> = { A: ['systemSmall', 'systemMedium', 'accessoryRectangular'], B: ['systemSmall', 'accessoryCircular'], C: ['systemSmall'], D: ['systemSmall', 'systemMedium', 'accessoryCircular'], E: ['systemSmall', 'systemMedium', 'accessoryCircular'], F: ['systemMedium'], G: ['systemSmall', 'systemMedium'], H: ['systemSmall'] };
