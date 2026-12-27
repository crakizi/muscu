// Huile de cuisson (Nutrition, nuit du 19/12, décision de Vuthy Q50 C · Q51 B · Q52 A) : écrans natifs.
// Le moteur web décide de tout (huile.js : quand la ligne est proposée, départ, habitude par famille, écriture dans le journal) ;
// il envoie ses tables (oilInfo) et ici on refait seulement le petit calcul d'affichage pendant qu'on bouge le curseur,
// avec les mêmes règles que le web (oilCalc) — testé dans huile.test.ts avec les mêmes chiffres que dev/testhuile.py.
// Une seule information par cran (remarque de Vuthy) : le mot ; les cuillères seulement dans « Autre quantité ».

export type OilT = 'huile' | 'beurre' | 'spray';
export type OilU = 'cc' | 'cs' | 'g';
export type OilSet = { t: OilT; l: number | null; c: 'poele' | 'friture' | 'four'; q: { n: number; u: OilU } | null };
export type OilType = { l: string; nom: string; ico: string; kc: number[]; kcal100: number; f100?: number };
export type OilInfo = {
  set: OilSet; ask?: boolean; fritF: number | null; four: number; words: string[]; cuissons: [string, string][]; units: [string, string][];
  types: Record<OilT, OilType>; kcal: number; g?: number; parent?: string;
};

const clamp = (l: number | null | undefined) => Math.max(0, Math.min(4, Math.round(+(l ?? 0) || 0)));
const unitKcal = (I: OilInfo, t: OilT, u: OilU) => { const T = I.types[t === 'spray' ? 'huile' : t] || I.types.huile; return u === 'cc' ? T.kc[1] : u === 'cs' ? T.kc[2] : T.kcal100 / 100; };

// kcal de la ligne d'huile (mêmes règles que oilCalc du web)
export function oilKcal(I: OilInfo, set: OilSet, g: number) {
  let k: number;
  if (set.c === 'friture') k = I.fritF != null ? I.fritF * (+g || 0) / 100 * I.types.huile.kcal100 / 100 : I.types.huile.kc[3];
  else {
    const T = I.types[set.t] || I.types.huile;
    k = set.q ? (+set.q.n || 0) * unitKcal(I, set.t, set.q.u) : T.kc[clamp(set.l)];
    if (set.c === 'four') k *= I.four;
  }
  return Math.round(Math.max(0, k));
}
// lipides de l'huile (g) pour le total de la fiche
export function oilFat(I: OilInfo, set: OilSet, g: number) {
  const T = set.c === 'friture' ? I.types.huile : I.types[set.t] || I.types.huile;
  const k = oilKcal(I, set, g); return T.f100 == null ? 0 : k / (T.kcal100 / 100) * T.f100 / 100;
}
const n1 = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const unitLabel = (I: OilInfo, u: OilU) => (I.units.find(x => x[0] === u) || ['g', 'g'])[1];
// « Autre quantité » ouvert sans quantité : on part du cran (Moyen = 1 c. à soupe…) ; spray en grammes
const LQ: { n: number; u: OilU }[] = [{ n: 0, u: 'cs' }, { n: 1, u: 'cc' }, { n: 1, u: 'cs' }, { n: 2, u: 'cs' }, { n: 3, u: 'cs' }];
export function oilQFrom(I: OilInfo, set: OilSet) {
  if (set.q) return set.q;
  return set.t === 'spray' ? { n: Math.round(I.types.spray.kc[clamp(set.l)] / 9 * 10) / 10, u: 'g' as OilU } : { ...LQ[clamp(set.l)] };
}
export const oilQText = (I: OilInfo, set: OilSet) => { const q = oilQFrom(I, set); return `${n1(q.n)} ${unitLabel(I, q.u)}`; };
// la seule information du cran
export function oilWord(I: OilInfo, set: OilSet) {
  if (set.c === 'friture') return 'friture';
  const w = set.q ? oilQText(I, set) : I.words[clamp(set.l)];
  return set.c === 'four' ? w + ' · four' : w;
}
export const oilLine = (I: OilInfo, set: OilSet) => `${(I.types[set.t] || I.types.huile).l} · ${oilWord(I, set)}`;
export const oilIco = (I: OilInfo, set: OilSet) => (set.c === 'friture' ? I.types.huile : I.types[set.t] || I.types.huile).ico;

// changements (mêmes pas que le web : ½ cuillère, 1 g)
export function oilStep(I: OilInfo, set: OilSet, dir: 1 | -1): OilSet {
  const q = { ...oilQFrom(I, set) }, st = q.u === 'g' ? 1 : 0.5;
  q.n = Math.max(0, Math.min(q.u === 'g' ? 200 : 20, Math.round((q.n + st * dir) * 10) / 10));
  return { ...set, l: null, q };
}
export function oilUnit(I: OilInfo, set: OilSet, u: OilU): OilSet {
  const q = oilQFrom(I, set); if (q.u === u) return { ...set, l: null, q: { ...q } };
  const k = q.n * unitKcal(I, set.t, q.u), m = u === 'g' ? 1 : 2;
  return { ...set, l: null, q: { n: Math.round(k / unitKcal(I, set.t, u) * m) / m, u } };
}
export const oilLevel = (set: OilSet, l: number): OilSet => ({ ...set, l: clamp(l), q: null });
export const oilType = (set: OilSet, t: OilT): OilSet => ({ ...set, t, q: set.q && t === 'spray' && set.q.u !== 'g' ? { ...set.q, u: 'g' } : set.q });
export const oilCook = (set: OilSet, c: OilSet['c']): OilSet => ({ ...set, c, q: c === 'friture' ? null : set.q });

// journal : chaque huile juste sous son aliment (« under » donné par le moteur web)
export type OilRow<E> = { e: E; oil: boolean };
export function nestOil<E extends { id: string; under?: string }>(list: E[]): OilRow<E>[] {
  const ids = new Set(list.map(e => e.id)), kids: Record<string, E[]> = {};
  list.forEach(e => { if (e.under && ids.has(e.under)) (kids[e.under] = kids[e.under] || []).push(e); });
  const out: OilRow<E>[] = [];
  list.forEach(e => { if (e.under && ids.has(e.under)) return; out.push({ e, oil: false }); (kids[e.id] || []).forEach(o => out.push({ e: o, oil: true })); });
  return out;
}
