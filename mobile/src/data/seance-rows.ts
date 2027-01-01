// Écran de séance inspiré d'une autre appli (maquette S1 validée par Vuthy, 06/12) : règles du tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓.
// Règles pures (testées : seance-rows.test.ts), utilisées par l'écran natif (src/screens/seance/) et par le pont (bridge.ts).
//
// Données (format additif, rien de renommé ni supprimé : les anciennes séances se lisent pareil) :
//  · série notée (moteur web, w.ex[i].sets) : { w, r, rir, wu, t, sec?, km? } + NOUVEAU « k » facultatif : 'd' (drop set) | 'f' (à l'échec) ;
//    depuis le 19/12 (décision Séance 8 du 18/12) aussi les techniques avancées (TECH) et « rp » = les mini-séries d'un rest-pause /
//    myo-reps (« 6+3+2 » : rp [6, 3, 2], r = 11 le total) ; une ancienne app les lit comme des séries normales ;
//    sans « k » : série normale (ou échauffement si wu) — exactement comme avant ;
//  · lignes pas encore validées (NOUVEAU, w.ex[i].pend, seulement pendant la séance, retiré à la fin) : [{ k, w?, r?, sec?, km?, cp? }]
//    (valeurs tapées seulement ; sans pend : lignes de départ calculées = programme sinon la dernière fois).
//
// Règles PRÉCÉDENT (06/12, maquettes Prec0-6) : comparer par TYPE et par RANG avec la dernière séance du même exercice
// (même variante) : W avec W, 1re série de travail avec la 1re, D avec D ; un échauffement en plus ne décale jamais rien ;
// séries en plus = « — » ; séries pas faites retirées = pas enregistrées (pas « moins bien »), rappelées sur une ligne grise ;
// série retirée au milieu = les suivantes remontent et se recomparent ; autre variante = « — » + charge proposée convertie.
import { wSet } from './montee.ts';
import { type MSet, type Mt, recView, setCmp } from './measure.ts';
import { snap } from './unites.ts';

export type Kind = 'w' | 'n' | 'd' | 'f' | 'rp' | 'my' | 'pa' | 'tp' | 'pt' | 'am' | 'ng'; // échauffement, normale, drop set, à l'échec + techniques avancées
export type Cls = 'w' | 'work' | 'd';      // classes comparées entre elles (F = une série de travail poussée à l'échec)
export type LSet = MSet & { k?: string | null; rir?: number | null; t?: number; w?: number; r?: number; rp?: number[] };
export type Pend = { k: Kind; w?: number; r?: number; rp?: number[]; sec?: number; km?: number; rir?: number | null; cp?: boolean }; // cp : « + Ajouter une série » (reprend la ligne du dessus)
export type Vals = { w: number | null; r: number | null; sec?: number | null; km?: number | null; rp?: number[] }; // rp : « 6+3+2 »
export type Row = {
  logged: boolean; idx: number;        // place dans sets (validée) ou dans pend (pas validée)
  kind: Kind; cls: Cls; rank: number;  // rang dans sa classe (0 = la 1re)
  label: string;                       // '1', '2'… ; 'W', 'D', 'F'
  prev: LSet | null;                   // la même série la dernière fois (même classe, même rang)
  vals: Vals; rir: number | null;      // valeurs affichées (notées, tapées ou grises) ; RIR noté ou choisi
  typed: { w: boolean; r: boolean; sec: boolean; km: boolean }; // pas validée : tapé (noir) ou proposé (gris)
  fol?: boolean;                       // « Suivre ma série du jour » : cette charge grise vient de la série faite juste avant
  up: boolean;                         // validée et mieux que la même série la dernière fois (▲ verte ; pareil ou moins bien : rien)
};
export type Sib = { name: string; eq: string | null; date: number; sets: LSet[] }; // la dernière fois avec une AUTRE variante
export type RowsIn = {
  sets: LSet[]; pend?: Pend[] | null; prev: LSet[] | null; // prev = la dernière séance, toutes ses séries (échauffements compris)
  planK?: string[] | null; planN?: number;                // plan série par série du programme / séries prévues (décharge, rattrapage)
  sug?: { w: number | null; up?: boolean; kind?: string; kg?: boolean; reps?: number[] } | null; /* reps : visées, série par série (conseil de charge, 31/12) */ light?: boolean; rr: [number, number]; mt: Mt; step: number;
  eq?: string | null; sib?: Sib | null; bw?: number; // poids du corps (lesté / assisté)
  bar?: number | null; // poids de la barre réglé : l'échauffement proposé ne descend jamais dessous (17/12)
  barSup?: boolean; // barre supposée, pas nommée par le catalogue : ignorée si la charge du jour ne la dépasse pas (curl à 15 kg)
  fol?: boolean; off?: boolean; // conseil de charge (31/12) : suivre ma série du jour ; conseil coupé = la dernière séance, sans rien ajouter
  lb?: boolean; // appli en livres : le calcul se fait en livres rondes, rendu en kg
  start?: number | null; // remplaçant jamais fait pris par « Prendre » : son poids de départ « environ » (app web, conseil.js liveStart)
};

// Types de série (décision Séance 8 du 18/12) : [code, lettre de la colonne SÉRIE, nom en entier, phrase d'explication].
// Copie web : SVR.TYPES / SVR.TECH (dev/src/seancerows.js), mêmes textes (dev/testtypesserie.py compare les deux).
export type TypeDef = [Kind, string, string, string];
export const TYPES: TypeDef[] = [['n', '1', 'Normale', 'Une série de travail classique.'],
  ['w', 'W', 'Échauffement', 'Une série légère pour préparer le muscle. Pas comptée dans le volume ni les records.'],
  ['d', 'D', 'Drop set', 'Juste après une série, tu baisses la charge et tu repars sans repos.'],
  ['f', 'F', "À l'échec", "Tu vas jusqu'à ne plus pouvoir faire une seule rep de plus."]];
export const TECH: TypeDef[] = [['rp', 'RP', 'Rest-pause', 'Une série, 10 à 20 s de pause, puis encore quelques reps. Note les reps comme ça : 6+3+2.'],
  ['my', 'M', 'Myo-reps', 'Une grosse série, puis de petites séries avec 3 à 5 respirations de pause. Note les reps comme ça : 12+4+4.'],
  ['pa', 'P', 'Pause', 'Tu marques un arrêt de 1 à 2 s au point le plus dur de chaque rep.'],
  ['tp', 'T', 'Tempo', 'Chaque rep à une vitesse fixée, souvent une descente lente de 3 à 4 s.'],
  ['pt', '½', 'Partielles', 'Des reps sur une partie du mouvement seulement. Pas comptées dans les records.'],
  ['am', 'A', 'AMRAP', 'Le plus de reps possible à cette charge, en gardant une bonne technique.'],
  ['ng', 'N', 'Négatives', "Seulement la descente, lente ; on t'aide à remonter. Pas comptées dans les records."]];
const KNOWN = [...TYPES, ...TECH].map(x => x[0]).filter(k => k !== 'n' && k !== 'w') as string[], MULTI: string[] = ['rp', 'my'];
export const typeOf = (k: string): TypeDef => [...TYPES, ...TECH].find(x => x[0] === k) ?? TYPES[0];
export const isMulti = (k: string) => MULTI.includes(k);
export const isTech = (k: string) => TECH.some(x => x[0] === k);
export const kindOf = (s: { wu?: boolean; k?: string | null }): Kind => (s.wu ? 'w' : s.k && KNOWN.includes(s.k) ? s.k as Kind : 'n');
export const clsOf = (k: Kind): Cls => (k === 'w' ? 'w' : k === 'd' ? 'd' : 'work');
const asKind = (t: unknown): Kind => (t === 'w' || (typeof t === 'string' && KNOWN.includes(t)) ? t as Kind : 'n');
type KRow = { kind: Kind; label: string; rank: number };
// « série 2 », « échauffement », « série 2 · Rest-pause » (haut du pavé, feuille) ; « Série 2 en Rest-pause » (lecteur d'écran, « … retirée »)
export const kindName = (r: KRow) => (r.kind === 'w' ? 'échauffement' : r.kind === 'd' ? 'drop set' : r.kind === 'n' ? `série ${r.label}` : r.kind === 'f' ? `série ${r.rank + 1}` : `série ${r.rank + 1} · ${typeOf(r.kind)[2]}`);
export const kindSay = (r: KRow) => (r.kind === 'w' ? 'Échauffement' : r.kind === 'd' ? 'Drop set' : r.kind === 'n' ? `Série ${r.label}` : r.kind === 'f' ? `Série ${r.rank + 1} à l'échec` : `Série ${r.rank + 1} en ${typeOf(r.kind)[2]}`);
// « 6+3+2 » → { r: 11, rp: [6, 3, 2] } ; « 8 » → { r: 8, rp: null } ; vide → null
export function parseReps(text: string | null | undefined): { r: number; rp: number[] | null } | null {
  const parts = String(text == null ? '' : text).split('+').filter(x => x !== '').map(x => parseInt(x, 10)).filter(x => isFinite(x) && x >= 0);
  if (!parts.length) return null; if (parts.length === 1) return { r: parts[0], rp: null };
  return { r: parts.reduce((a, b) => a + b, 0), rp: parts };
}
export const repsTxt = (r: number | null | undefined, rp?: number[] | null) => (Array.isArray(rp) && rp.length > 1 ? rp.join('+') : r == null ? '' : String(Math.round(r * 100) / 100).replace('.', ','));
const nz = (v: unknown) => { const x = +(v as number); return isFinite(x) ? x : 0; };
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
export const roundTo = (v: number, step: number) => { const s = step > 0 ? step : 2.5; return Math.max(0, Math.round(Math.round(v / s) * s * 100) / 100); };

// Lignes de départ : le programme (plan série par série, sinon le nombre de séries) sinon la dernière fois, sinon 3 normales
export function defaultKinds(planK: string[] | null | undefined, planN: number | undefined, last: LSet[] | null | undefined): Kind[] {
  const lastK = (last || []).map(kindOf), n = planN && planN > 0 ? Math.round(planN) : 0;
  if (planK && planK.length) {
    const K = planK.map(asKind), W = K.filter(k => k === 'w'), body = K.filter(k => k !== 'w');
    const want = n || body.length, out = body.slice(0, want); while (out.length < want) out.push('n');
    return [...W, ...out];
  }
  if (n) return [...lastK.filter(k => k === 'w'), ...Array<Kind>(n).fill('n')];
  return lastK.length ? lastK : ['n', 'n', 'n'];
}

// Lignes pas encore validées : celles enregistrées (pend), sinon les lignes de départ moins les séries déjà notées (par classe) ;
// un échauffement pas fait disparaît dès qu'une série de travail est notée (on l'a sauté, ce n'est pas une série « pas faite »)
export function pendingOf(pend: Pend[] | null | undefined, kinds: Kind[], logged: LSet[]): Pend[] {
  if (Array.isArray(pend)) return pend.map(p => ({ ...p, k: asKind(p.k) }));
  const used: Record<Cls, number> = { w: 0, work: 0, d: 0 }; logged.forEach(s => { used[clsOf(kindOf(s))]++; });
  const anyWork = logged.some(s => !s.wu), out: Pend[] = [];
  kinds.forEach(k => { const c = clsOf(k); if (used[c] > 0) { used[c]--; return; } if (k === 'w' && anyWork) return; out.push({ k }); });
  return out;
}

// séries de la dernière fois rangées par classe, dans l'ordre
export function byCls(sets: LSet[] | null | undefined): Record<Cls, LSet[]> {
  const o: Record<Cls, LSet[]> = { w: [], work: [], d: [] }; (sets || []).forEach(s => o[clsOf(kindOf(s))].push(s)); return o;
}

// Mot du matériel (« 1re fois en haltères · avec la barre, la dernière fois : … »). La charge d'une variante jamais faite n'est plus
// convertie ici (ancien calcul du 06/12, retiré le 10/12, choix de Vuthy « Oui, mêmes règles ») : elle vient du moteur (`start`, conseil.js).
export const EQ_IN: Record<string, string> = { barre: 'avec la barre', halteres: 'en haltères', machine: 'à la machine', poulie: 'à la poulie', corps: 'au poids du corps' };
// pas de −/+ du pavé : selon le matériel (barre : 2 × le plus petit disque s'il est réglé), sinon le réglage « incrément » (2,5 kg)
export function stepFor(eq: string | null | undefined, inc: number, plateMin?: number | null): number {
  if (eq === 'barre' && plateMin && plateMin > 0) return Math.round(2 * plateMin * 100) / 100;
  if (eq === 'halteres') return 2; if (eq === 'machine') return 5;
  return inc > 0 ? inc : 2.5;
}

const valsOf = (s: LSet): Vals => { const v: Vals = { w: nz(s.w), r: nz(s.r), sec: s.sec != null ? nz(s.sec) : null, km: s.km != null ? nz(s.km) : null };
  if (Array.isArray(s.rp) && s.rp.length > 1) v.rp = s.rp.map(nz); return v; };

// Le tableau complet : séries validées d'abord (dans l'ordre noté), puis les lignes à faire.
const LB_KG = 0.45359237;
export function buildRows(x: RowsIn): Row[] {
  const sh = (v: number | null | undefined) => (x.lb && v != null ? Math.round(v / LB_KG * 100) / 100 : v); // charge dans l'unité affichée
  const { sets, mt, rr, step } = x, [lo, hi] = rr;
  const pend = pendingOf(x.pend, defaultKinds(x.planK, x.planN, x.prev), sets);
  const P = byCls(x.prev), cnt: Record<Cls, number> = { w: 0, work: 0, d: 0 };
  const sibW = x.prev ? [] : byCls(x.sib?.sets).work; // l'autre variante : seulement pour les reps proposées
  // poids de départ « environ » (règles du 10/12, calculé par le moteur) : proposé en gris tant qu'aucune série de travail n'est notée (ensuite : la ligne du dessus)
  const hasStart = mt === 'wr' && x.start != null && x.start > 0, st = hasStart && !sets.some(z => clsOf(kindOf(z)) === 'work') ? x.start! : null;
  const rows: Row[] = [];
  const head = (kind: Kind) => { const cls = clsOf(kind), rank = cnt[cls]++; return { kind, cls, rank, prev: P[cls][rank] ?? null,
    label: kind === 'n' ? String(rank + 1) : typeOf(kind)[1] }; };
  sets.forEach((s, idx) => { const h = head(kindOf(s)); const g = h.cls !== 'w' && h.prev ? setCmp(s, h.prev, mt, x.bw || 75) : null;
    rows.push({ ...h, logged: true, idx, vals: valsOf(s), rir: s.rir ?? null, typed: { w: true, r: true, sec: true, km: true }, up: g === 1 }); });
  pend.forEach((p, idx) => {
    const h = head(p.k), above = rows[rows.length - 1]?.vals ?? null;
    const g = grey(h, p, above), typed = { w: p.w != null, r: p.r != null, sec: p.sec != null, km: p.km != null };
    rows.push({ ...h, logged: false, idx, typed, up: false, rir: p.rir ?? null,
      fol: !typed.w && h.cls === 'work' && folW(h.rank) != null, vals: { w: typed.w ? nz(p.w) : g.w, r: typed.r ? nz(p.r) : g.r, sec: typed.sec ? nz(p.sec) : g.sec ?? null, km: typed.km ? nz(p.km) : g.km ?? null } });
    const rp = !isMulti(h.kind) ? null : typed.r ? (Array.isArray(p.rp) && p.rp.length > 1 ? p.rp.map(nz) : null) : g.rp || null; if (rp) rows[rows.length - 1].vals.rp = rp; // « 6+3+2 »
  });
  return rows;

  // « Suivre ma série du jour » (réglage, 31/12) : la dernière série de travail validée avec une autre charge que la proposée → les suivantes la
  // reprennent en gris. Seule la charge suit, jamais les reps ; une valeur tapée n'est jamais remplacée. Copie web : seancerows.js.
  function folW(rank: number): number | null {
    if (!x.fol || mt === 'time' || mt === 'dist') return null; const l = rows.filter(r => r.logged && r.cls === 'work').pop(); if (!l || rank <= l.rank || l.kind === 'pt' || l.kind === 'ng') return null;
    const pr = (mt === 'wr' && x.sug?.w != null ? x.sug.w : null) ?? (l.prev ? nz(l.prev.w) : null); return l.vals.w != null && (pr == null || Math.abs(l.vals.w - pr) > 0.3) ? l.vals.w : null;
  }
  // valeurs grises d'une ligne à faire : charge conseillée, sinon la dernière fois, sinon le poids de départ « environ »
  // (« Prendre », ou variante jamais faite du programme), sinon la ligne du dessus
  function grey(h: { kind: Kind; cls: Cls; rank: number; prev: LSet | null }, p: Pend, above: Vals | null): Vals {
    if (p.cp && above) return { ...above };
    const pv = h.prev ? valsOf(h.prev) : null;
    if (mt === 'time') return { w: 0, r: 0, sec: pv?.sec || above?.sec || 30, km: null };
    if (mt === 'dist') return { w: 0, r: 0, km: pv?.km || above?.km || 1, sec: pv?.sec || above?.sec || 600 };
    const kgL = (x.sug?.kind === 'light' && !!x.sug.kg) || x.sug?.kind === 'back' || x.sug?.kind === 'old' || x.sug?.kind === 'less'; // semaine légère en kilos, reprise, − 10 % choisi : échauffement et dégressives baissent aussi
    const repsNext = (r0: number | null | undefined) => (r0 ? (x.off && !x.light ? r0 : x.light ? Math.min(r0, Math.max(r0 - 3, lo)) : mt === 'r' ? Math.max(r0 + 1, lo) : clamp(r0 + 1, lo, hi)) : null);
    if (h.cls === 'w') {
      if (pv && !kgL) return { w: pv.w, r: pv.r };
      const top = x.sug?.w ?? byCls(x.prev).work[0]?.w ?? st ?? null, nW = Math.min(3, sets.filter(z => clsOf(kindOf(z)) === 'w').length + pend.filter(z => clsOf(z.k) === 'w').length), M = wSet({ top: mt === 'r' ? 0 : sh(top), eq: x.eq, bar: x.barSup && nz(top) <= nz(x.bar) ? 0 : sh(x.bar), step: sh(step), n: nW, lb: !!x.lb }, h.rank); // même calcul que la montée en charge (montee.ts), en livres si l'appli est en livres
      return { w: mt === 'r' ? 0 : top ? (x.lb ? M.w * LB_KG : M.w) : null, r: top && mt !== 'r' ? M.r : [10, 6, 3][Math.min(h.rank, 2)] };
    }
    if (h.cls === 'd') {
      if (pv && !(kgL && above)) return { w: pv.w, r: pv.r };
      return above ? { w: mt === 'r' ? 0 : above.w != null ? roundTo(above.w * 0.75, step) : null, r: above.r } : { w: null, r: null };
    }
    // série de travail
    const sw = sibW[h.rank] ?? sibW[sibW.length - 1];
    const w = mt === 'r' ? 0 : folW(h.rank) ?? (mt === 'wr' && x.sug?.w != null ? x.sug.w : null) ?? pv?.w ?? st ?? above?.w ?? null;
    if (isMulti(h.kind) && pv?.rp) return { w, r: pv.r, rp: pv.rp }; // rest-pause, myo-reps : les mêmes mini-séries que la dernière fois
    const R = mt !== 'r' ? x.sug?.reps : null, r = mt !== 'r' && (x.sug?.up || x.sug?.kind === 'light') ? lo : R?.length ? R[Math.min(h.rank, R.length - 1)] : pv ? repsNext(pv.r) : sw ? clamp(nz(sw.r), lo, hi) : above?.r ?? hi;
    return { w, r };
  }
}

// Une ligne peut-elle être validée telle quelle ? (jamais « 0 kg × 8 » inventé : sans charge connue, il faut la taper)
export function canLog(v: Vals, mt: Mt): boolean {
  if (mt === 'time') return nz(v.sec) > 0;
  if (mt === 'dist') return nz(v.km) > 0;
  if (!(nz(v.r) > 0)) return false;
  return mt === 'r' || mt === 'lest' || mt === 'assist' ? true : v.w != null;
}

// Faute de frappe (décision 7 du 18/12) : « C'est bon ? » seulement si un chiffre est énorme par rapport à d'habitude pour cet
// exercice (maxima des séances d'avant + séries du jour, comme les records), ou impossible la 1re fois. Choix à valider (V301) :
// charge > 1,5 × l'habitude et au moins 10 kg de plus ; reps > 2 × et au moins 10 de plus ; durée > 3 × et au moins 1 min de plus ;
// distance > 3 × et au moins 5 km de plus. Sans habitude : plus de 500 kg, 100 reps, 1 h ou 100 km. Copie web : SVR.bigAsk (seancerows.js).
export type Big = { f: 'w' | 'r' | 'sec' | 'km'; v: number; h: number | null };
type PriorLike = { nR: number; maxW: number; maxR: number; maxSec: number; maxKm: number } | null | undefined;
const BIG: Record<Big['f'], [number, number, number]> = { w: [1.5, 10, 500], r: [2, 10, 100], sec: [3, 60, 3600], km: [3, 5, 100] }; // [fois l'habitude, écart minimum, plafond sans habitude]
export function bigAsk(v: { w?: number | null; r?: number | null; sec?: number | null; km?: number | null; rp?: number[] | null }, mt: Mt, p: PriorLike): Big | null {
  const reps = !!p && p.nR > 0, L: [Big['f'], number, number][] = [];
  const rv = recView({ r: nz(v.r), rp: v.rp ?? undefined }); // rest-pause / myo-reps : la plus longue mini-série, comme maxR (relecture du 20/12)
  if (mt === 'wr' || mt === 'lest' || mt === 'assist') L.push(['w', nz(v.w), reps ? p!.maxW : 0]);
  if (mt !== 'time' && mt !== 'dist') L.push(['r', nz(rv?.r), reps ? p!.maxR : 0]);
  if (mt === 'dist') L.push(['km', nz(v.km), p ? nz(p.maxKm) : 0]);
  if (mt === 'time' || mt === 'dist') L.push(['sec', nz(v.sec), p ? nz(p.maxSec) : 0]);
  for (const [f, x, h] of L) {
    const [k, gap, cap] = BIG[f];
    if (x > 0 && (h > 0 ? x > h * k && x - h >= gap : x > cap)) return { f, v: x, h: h > 0 ? h : null };
  }
  return null;
}
// fw : écriture d'une charge (livres : Profil › Unités, 20/12) ; sans fw, en kg comme avant
const bigTxt = (f: Big['f'], x: number, fw?: (kg: number) => string) => {
  if (f === 'sec') { const s = Math.round(x); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  const n = String(Math.round(x * 100) / 100).replace('.', ',');
  return f === 'w' ? (fw ? fw(x) : `${n} kg`) : f === 'km' ? `${n} km` : `${n} reps`;
};
export const bigMsg = (a: Big, fw?: (kg: number) => string) => (a.h != null ? `${bigTxt(a.f, a.v, fw)} : beaucoup plus que d'habitude (au plus ${bigTxt(a.f, a.h, fw)}).` : `${bigTxt(a.f, a.v, fw)} : c'est énorme pour une première fois.`);

// ✓ sur une ligne à faire : la série à noter et les lignes qui restent. Une série de travail notée efface les échauffements
// pas faits placés AVANT elle (sautés) ; les autres lignes restent à leur place.
export function afterLog(rows: Row[], at: number): { set: LSet; pend: Pend[] } {
  const row = rows[at], todo = rows.filter(r => !r.logged), pos = todo.indexOf(row);
  const set: LSet = { w: nz(row.vals.w), r: nz(row.vals.r), wu: row.kind === 'w' };
  if (row.vals.sec != null && row.vals.sec > 0) set.sec = row.vals.sec; if (row.vals.km != null && row.vals.km > 0) set.km = row.vals.km;
  if (row.kind !== 'n' && row.kind !== 'w') set.k = row.kind;
  if (isMulti(row.kind) && row.vals.rp) set.rp = row.vals.rp.slice();
  if (row.kind !== 'w' && row.rir != null) set.rir = row.rir;
  const keep = todo.filter((r, k) => k !== pos && !(row.kind !== 'w' && r.kind === 'w' && k < pos));
  return { set, pend: keep.map(toPend) };
}
// places (dans pend) des lignes qui partent avec ce ✓ : la ligne validée et les échauffements sautés (même règle qu'afterLog ; suivi du chrono)
export function goneAfterLog(rows: Row[], at: number): number[] {
  const row = rows[at], todo = rows.filter(r => !r.logged), pos = todo.indexOf(row);
  return todo.map((r, k) => (k === pos || (row.kind !== 'w' && r.kind === 'w' && k < pos) ? k : -1)).filter(k => k >= 0);
}
// une ligne à faire telle qu'enregistrée (seulement ce qui a été tapé ; le gris est recalculé)
export function toPend(r: Row): Pend {
  const p: Pend = { k: r.kind };
  if (r.typed.w && r.vals.w != null) p.w = r.vals.w; if (r.typed.r && r.vals.r != null) p.r = r.vals.r;
  if (r.typed.sec && r.vals.sec != null) p.sec = r.vals.sec; if (r.typed.km && r.vals.km != null) p.km = r.vals.km;
  if (r.typed.r && isMulti(r.kind) && r.vals.rp) p.rp = r.vals.rp.slice();
  if (r.rir != null) p.rir = r.rir;
  return p;
}
export const pendOf = (rows: Row[]) => rows.filter(r => !r.logged).map(toPend);
// « + Ajouter une série » : une ligne normale (drop set après un drop set) qui reprend en gris la ligne du dessus
export function addRow(rows: Row[]): Pend[] {
  const last = rows[rows.length - 1]; return [...pendOf(rows), { k: last && last.kind === 'd' ? 'd' : 'n', cp: true }];
}
// retirer une ligne à faire (glisser à gauche) : les suivantes remontent et se recomparent
export function removePending(rows: Row[], at: number): Pend[] { return rows.filter((r, k) => !r.logged && k !== at).map(toPend); }
// changer le type d'une ligne à faire (rangée du pavé) ; une ligne validée change par act('edit')
export function setKindPending(rows: Row[], at: number, k: Kind): Pend[] {
  return rows.filter(r => !r.logged).map(r => { if (r !== rows[at]) return toPend(r); const p: Pend = { ...toPend(r), k }; if (!isMulti(k)) delete p.rp; return p; });
}
// reps tapées « 6+3+2 » (rest-pause, myo-reps) : r = le total, rp = les mini-séries ; un seul nombre efface rp
export function typeReps(rows: Row[], at: number, v: { r: number; rp: number[] | null } | null): Pend[] {
  return rows.filter(r => !r.logged).map(r => { if (r !== rows[at]) return toPend(r); const p = toPend(r); delete p.rp;
    if (v == null) delete p.r; else { p.r = v.r; if (v.rp && isMulti(r.kind)) p.rp = v.rp.slice(); } return p; });
}
// type d'une série déjà notée : { wu, k, rp } à écrire (rp gardé seulement en rest-pause / myo-reps)
export function kindPatch<T extends LSet>(s: T, k: Kind): T {
  const o: T = { ...s }; if (k === 'w') { o.wu = true; o.rir = null; delete o.k; } else { o.wu = false; if (k === 'n') delete o.k; else o.k = k; }
  if (!isMulti(k)) delete o.rp; return o;
}
// taper une valeur dans une ligne à faire : elle devient noire (les autres cases restent grises)
export function typePending(rows: Row[], at: number, field: 'w' | 'r' | 'sec' | 'km' | 'rir', v: number | null): Pend[] {
  return rows.filter(r => !r.logged).map(r => { if (r !== rows[at]) return toPend(r); const p = toPend(r); if (v == null) delete p[field]; else p[field] = v; return p; });
}

// but d'une série en reps en réserve (mode expert, 31/12) : 2, et 1 pour la dernière ; 0 à l'échec et en AMRAP ; 3 pendant une séance légère (copie : SVR.rirGoal)
export function rirGoal(rows: Pick<Row, 'kind'>[], k: number, light?: boolean): number | null {
  const r = rows[k]; if (!r || r.kind === 'w') return null; if (r.kind === 'f' || r.kind === 'am') return 0; if (light) return 3;
  return rows.slice(k + 1).some(x => x.kind !== 'w') ? 2 : 1;
}
// Les lignes d'un exercice de la séance en cours : une seule écriture pour l'écran (screens/seance) et la carte de l'écran verrouillé (carte.ts).
// Livres : les charges proposées tombent sur de vraies charges en lb (unites.ts).
export type ExLive = Omit<RowsIn, 'light' | 'step' | 'lb'>;
export function rowsLive(e: ExLive, o: { light: boolean; step: number; lb: boolean }): Row[] {
  const rows = buildRows({ sets: e.sets, pend: e.pend, prev: e.prev, planK: e.planK, planN: e.planN, sug: e.mt === 'wr' ? e.sug : null, light: o.light, fol: e.fol, off: e.off,
    rr: e.rr, mt: e.mt, step: o.step, eq: e.eq, sib: e.sib, bw: e.bw, start: e.start, bar: e.bar, barSup: e.barSup, lb: o.lb });
  if (o.lb) rows.forEach(r => { if (!r.logged && !r.typed.w && r.vals.w != null && r.vals.w > 0) r.vals.w = snap(r.vals.w, 'lb'); });
  return rows;
}
// séries pas faites (« 2 séries pas faites : Les faire / Les retirer ») : lignes à faire hors échauffement
export const missing = (rows: Row[]) => rows.filter(r => !r.logged && r.kind !== 'w').length;

// Ligne grise sous le tableau quand on fait moins de séries que la dernière fois :
// « La dernière fois : 2 séries de plus · 85 × 7 · 85 × 6 » (séries de travail et drop sets sans ligne aujourd'hui)
export function moreLastTime(rows: Row[], prev: LSet[] | null | undefined, fmt: (s: LSet) => string): string | null {
  if (!prev || !prev.length) return null;
  const P = byCls(prev), have: Record<Cls, number> = { w: 0, work: 0, d: 0 }; rows.forEach(r => { have[r.cls]++; });
  const extra = [...P.work.slice(have.work).map(s => fmt(s)), ...P.d.slice(have.d).map(s => `D ${fmt(s)}`)];
  if (!extra.length) return null;
  return `La dernière fois : ${extra.length} série${extra.length > 1 ? 's' : ''} de plus · ${extra.join(' · ')}`;
}
// Remplaçant jamais fait pris par « Prendre » : « Départ : environ 8 kg · change-le si besoin », tant qu'aucune série de travail
// n'est notée (Vuthy, 10/12 : « environ » devant le chiffre, et il peut le changer)
export function startLine(start: number | null | undefined, mt: Mt, sets: LSet[] | null | undefined, prev: LSet[] | null | undefined, fw?: (kg: number) => string): string | null {
  if (mt !== 'wr' || !start || !(start > 0) || (prev && prev.length) || (sets || []).some(z => clsOf(kindOf(z)) === 'work')) return null;
  return `Départ : environ ${fw ? fw(start) : `${String(Math.round(start * 100) / 100).replace('.', ',')} kg`} · change-le si besoin`;
}
// Autre variante : « 1re fois en haltères · avec la barre, la dernière fois : 85 × 8 · 85 × 8 · 85 × 7 »
export function variantLine(sib: Sib | null | undefined, eq: string | null | undefined, prev: LSet[] | null | undefined, fmt: (s: LSet) => string): string | null {
  if (!sib || (prev && prev.length)) return null;
  const sets = byCls(sib.sets).work; if (!sets.length) return null;
  const now = eq && EQ_IN[eq] ? `1re fois ${EQ_IN[eq]}` : '1re fois avec cette variante';
  const was = sib.eq && EQ_IN[sib.eq] && sib.eq !== eq ? EQ_IN[sib.eq] : `en ${sib.name}`;
  return `${now} · ${was}, la dernière fois : ${sets.map(fmt).join(' · ')}`;
}

// Bandeau Durée · Volume · Séries : séries de travail notées (échauffements hors volume), drop sets compris
export function liveTotals(exs: { sets: LSet[]; mt?: Mt; hidden?: boolean }[]): { vol: number; n: number; raw: number } {
  let vol = 0, n = 0;
  exs.forEach(e => (e.sets || []).forEach(s => { if (s.wu) return; if (!(nz(s.r) > 0 || nz(s.sec) > 0 || nz(s.km) > 0)) return; n++;
    if ((e.mt ?? 'wr') === 'wr') vol += nz(s.w) * nz(s.r); }));
  return { vol: Math.round(vol), n, raw: vol }; // raw : volume exact, pour l'afficher en lb sans double arrondi
}
