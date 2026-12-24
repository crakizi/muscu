// Cartes à partager et écran « Bien joué ! » (24/12/2026) : les règles. Mêmes règles que l'app web (dev/src/cartes.js), mêmes cas
// (cartes.cases.json ; tests : cartes.test.ts et dev/testcartes.py, qui compare aussi les deux dessins). Que des calculs : le dessin est dans
// carte-dessin.ts, les écrans dans src/screens/fin-seance et src/screens/partager. Rien n'est écrit dans les séances.
//  · Record : une vraie série (jamais le 1RM estimé), comparée aux séances d'AVANT ; tous les temps d'abord, sinon « meilleur de l'année » ;
//    puis charge, moins d'aide, reps, durée, distance, volume ;
//  · Étape : 1re, 5e, 10e, 25e, 50e, 100e séance, puis toutes les 50 ;
//  · Séance : toujours (dès qu'il y a une série). Jamais « 0 record », jamais « moins bien », jamais le poids du corps, la salle, les
//    calories, les notes ni les douleurs sur une carte.
import { fmtSec, type MSet, type Mt, type RecKind, recordKinds, recordLabel, recView } from './measure.ts';
import { type Bests, type BestSet, type DayRec, priorOf } from './records-live.ts';
import { show, vol } from './unites.ts';

export type CrEx = { id: string; name: string; mt: Mt; sets: MSet[]; all: Bests | null; year: Bests | null }; // all / year : meilleures séries d'avant (depuis toujours, sur 12 mois)
export type CrData = { id?: string; name: string; day?: string; now: number; lb?: boolean; durMs: number | null; n: number; first?: number | null; max?: number | null; week?: number; next?: { name: string; rest: number | null } | null; ex: CrEx[]; who?: string };
export type CrOpt = { hide?: boolean; sur?: boolean };
export type CrRec = DayRec & { i: number; pos: number };
// segs = un trait par série ('r' record, 'o' autre) ou par séance ; null = disque plein
export type Card = { k: 'record' | 'etape' | 'surprise' | 'seance'; top: string; star: boolean; gold: boolean; big: string; unit: string; segs: string | null; name: string; l1: string; l2: string; old: string; obj?: string; day?: string; figs?: { v: string; u: string }[] };
export type Fin = { sup: string; empty: boolean; hero: { card: Card; t: string; name: string; sub: string } | null; figs: { v: string; u: string }[]; more: string; next: string; recs: CrRec[] };
type Tot = { sets: number; ex: number; vol: number; reps: number; sec: number; km: number };

const crN = (v: unknown) => { const x = +(v as number); return isFinite(x) ? x : 0; };
const crNum = (v: unknown) => String(Math.round((v as number) * 100) / 100).replace('.', ',');
const crBig = (v: number) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
const crOrd = (n: number) => (n === 1 ? '1re' : `${n}e`);
const crPl = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;
const crShow = (kg: number, lb?: boolean) => { if (!lb) return Math.round(kg * 100) / 100; return show(kg, 'lb'); };
const crVol = (kg: number, lb?: boolean) => vol(kg, lb ? 'lb' : 'kg');

// total d'une séance. L'aide d'un exercice assisté n'est PAS du poids soulevé (corrigé le 24/12) ; lesté : seulement le poids ajouté.
export const crSetVol = (s: MSet, mt?: Mt) => (mt === 'assist' ? 0 : crN(s.w) * crN(s.r));
export function crTotals(ex: CrEx[]): Tot {
  const o = { sets: 0, ex: 0, vol: 0, reps: 0, sec: 0, km: 0 }, seen: Record<string, number> = {};
  (ex || []).forEach(e => { const L = e.sets || []; if (!L.length) return; if (!seen[e.id]) { seen[e.id] = 1; o.ex++; }
    L.forEach(s => { o.sets++; o.vol += crSetVol(s, e.mt); o.reps += crN(s.r); o.sec += crN(s.sec); o.km += crN(s.km); }); });
  return o;
}

// ---------- records ----------
const CR_ORDER: string[] = ['charge', 'aid', 'reps', 'time', 'dist', 'volume']; // ordre d'importance sur la carte
type Cand = { w: number; r: number; sec: number; km: number; i: number };
const crCmp: Record<string, (a: Cand, b: Cand, mt: Mt) => number> = { charge: (a, b) => a.w - b.w || a.r - b.r, aid: (a, b) => b.w - a.w || a.r - b.r, reps: (a, b, mt) => a.r - b.r || (mt === 'assist' ? b.w - a.w : a.w - b.w),
  volume: (a, b) => a.w * a.r - b.w * b.r || a.w - b.w, time: (a, b) => crN(a.sec) - crN(b.sec), dist: (a, b) => crN(a.km) - crN(b.km) };
// records de la séance : par exercice, la meilleure série de chaque type ; une même série n'a qu'une ligne (comme Progrès)
export function crRecords(d: CrData): CrRec[] {
  const by: Record<string, { e: CrEx; L: { s: MSet; i: number }[] }> = {}, ids: string[] = [], out: CrRec[] = []; let at = 0;
  (d.ex || []).forEach(e => { let g = by[e.id]; if (!g) { g = by[e.id] = { e, L: [] }; ids.push(e.id); } (e.sets || []).forEach(s => { g.L.push({ s, i: at++ }); }); });
  ids.forEach((id, pos) => {
    const { e, L } = by[id], mt = e.mt || 'wr', took: number[] = [], types: string[] = [];
    ([['gold', e.all], ['silver', e.year]] as ['gold' | 'silver', Bests | null][]).forEach(([medal, B]) => {
      const P = priorOf(B); if (!P || !B) return;
      (['charge', 'aid', 'reps', 'volume', 'time', 'dist'] as const).forEach(T => {
        if (types.includes(T)) return; let pick: Cand | null = null, kind: RecKind | null = null;
        for (const x of L) { const v = recView(x.s), k = recordKinds(x.s, P, mt).find(q => (q === 'one' ? 'charge' : q) === T); if (!k || !v) continue;
          const c = { w: crN(v.w), r: crN(v.r), sec: crN(v.sec), km: crN(v.km), i: x.i }; if (!pick || crCmp[T](c, pick, mt) > 0) { pick = c; kind = k; } }
        if (!pick || !kind) return; types.push(T); if (took.includes(pick.i)) return; took.push(pick.i);
        const after: BestSet = { w: pick.w, r: pick.r, d: null }; if (pick.sec > 0) after.sec = pick.sec; if (pick.km > 0) after.km = pick.km;
        out.push({ ex: id, name: e.name, kind, label: recordLabel(kind, after), medal, before: B[T] || null, after, mt, i: pick.i, pos });
      });
    });
  });
  const rk = (r: CrRec) => (r.medal === 'gold' ? 0 : 100) + CR_ORDER.indexOf(r.kind === 'one' ? 'charge' : r.kind);
  return out.sort((a, b) => rk(a) - rk(b) || a.pos - b.pos);
}

// ---------- textes d'un record ----------
const crTime = (sec: unknown) => { const s = Math.round(crN(sec)), t = fmtSec(s); return s < 60 ? { big: String(s), unit: s > 1 ? 'secondes' : 'seconde' } : { big: t, unit: s < 3600 ? 'minutes' : 'heures' }; };
// la vraie série, en deux morceaux : le grand chiffre et ce qui va dessous
function crSerie(s: MSet | BestSet, mt: Mt, lb?: boolean): { big: string; unit: string } {
  const U = lb ? 'lb' : 'kg', w = crN(s.w), r = crN(s.r), W = crNum(crShow(w, lb));
  if (mt === 'time' && crN(s.sec) > 0) return crTime(s.sec);
  if (mt === 'dist' && crN(s.km) > 0) return { big: crNum(s.km), unit: 'km' };
  if (mt === 'assist') return w > 0 ? { big: W, unit: `${U} d’aide × ${r}` } : { big: String(r), unit: `rep${r > 1 ? 's' : ''} sans aide` };
  if (mt === 'r' || !(w > 0)) return { big: String(r), unit: r > 1 ? 'reps' : 'rep' };
  return { big: (mt === 'lest' ? '+' : '') + W, unit: `${U} × ${r}` };
}
// la même série sur une ligne : « 30 kg × 8 », « 2:00 », « aide 25 kg × 8 »
export function crSerieTxt(s: MSet | BestSet, mt: Mt, lb?: boolean): string {
  if (mt === 'time' && crN(s.sec) > 0) return fmtSec(crN(s.sec));
  if (mt === 'assist' && crN(s.w) > 0) return `aide ${crNum(crShow(crN(s.w), lb))} ${lb ? 'lb' : 'kg'} × ${crN(s.r)}`;
  const x = crSerie(s, mt, lb); return `${x.big} ${x.unit}`;
}
// l'écart, calculé sur les nombres affichés (195 lb − 190 lb = 5 lb)
function crGap(r: CrRec, lb?: boolean): { v: string; u: string; s: string } | null {
  const a = r.after, b = r.before, U = lb ? 'lb' : 'kg'; if (!b) return null; const k = r.kind === 'one' ? 'charge' : r.kind;
  if (k === 'charge') return { v: crNum(crShow(a.w, lb) - crShow(b.w, lb)), u: U, s: '+' };
  if (k === 'aid') return { v: crNum(crShow(b.w, lb) - crShow(a.w, lb)), u: `${U} d’aide en moins`, s: '' };
  if (k === 'reps') return { v: String(a.r - b.r), u: a.r - b.r > 1 ? 'reps' : 'rep', s: '+' };
  if (k === 'volume') return { v: crBig(crVol(a.w * a.r, lb) - crVol(b.w * b.r, lb)), u: `${U} de volume`, s: '+' };
  if (k === 'time') { const x = crN(a.sec) - crN(b.sec); return { v: x < 60 ? String(Math.round(x)) : fmtSec(x), u: x < 60 ? 's' : x < 3600 ? 'min' : 'h', s: '+' }; }
  return { v: crNum(crN(a.km) - crN(b.km)), u: 'km', s: '+' };
}
export const crGapTxt = (r: CrRec, lb?: boolean) => { const g = crGap(r, lb); return g ? `${g.s}${g.v} ${g.u}` : ''; };
const CR_LAB: Record<RecKind, string> = { charge: 'Charge max', one: 'Charge max', aid: 'Moins d’aide', reps: 'Reps max', volume: 'Volume max', time: 'Durée max', dist: 'Distance max' };
const crTop = (r: CrRec) => (r.medal === 'gold' ? 'Nouveau record' : 'Meilleur de l’année');

// ---------- cartes ----------
// { k, top, star, gold, big, unit, segs, name, l1, l2, old } : segs = un trait par série ('r' record, 'o' autre) ou par séance ; null = disque plein
function crRecCard(r: CrRec, o: CrOpt, lb?: boolean): Card {
  const c = { k: 'record' as const, top: crTop(r), star: true, gold: r.medal === 'gold', segs: null, name: r.name, l1: '', l2: '', old: '' }, g = crGap(r, lb), lab = r.kind === 'aid' && !(r.after.w > 0) ? 'Sans aide' : CR_LAB[r.kind];
  const load = r.mt !== 'time' && r.mt !== 'dist' && r.mt !== 'r' && (r.after.w > 0 || (r.before && r.before.w > 0));
  if (o.hide && load && g) { // charges cachées : on garde le progrès, rien d'autre
    const u = r.kind === 'aid' ? `${lb ? 'lb' : 'kg'} d’aide` : r.kind === 'volume' ? g.u : `${g.u} de mieux`;
    return Object.assign(c, { big: (r.kind === 'aid' ? '−' : '+') + g.v, unit: u, l1: lab });
  }
  const S0 = crSerie(r.after, r.mt, lb);
  return Object.assign(c, S0, { l1: r.kind === 'aid' ? `${r.after.w > 0 ? '' : 'Sans aide · '}${crGapTxt(r, lb)}` : [lab, crGapTxt(r, lb)].filter(Boolean).join(' · '), old: r.before ? `Avant : ${crSerieTxt(r.before, r.mt, lb)}` : '' });
}
// durée écrite seulement si elle est plausible (5 min à 4 h) : une séance oubliée n'imprime pas « 309 h »
const crDur = (ms: unknown) => { const m = Math.round(crN(ms) / 60000); return m < 5 || m > 240 ? '' : m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
// le total : kilos (ou livres) ; sans charge, les répétitions ; tout en durée, le temps d'effort ; sinon la distance
function crTotal(T: Tot, lb?: boolean): { v: string; u: string; load?: boolean } | null {
  if (T.vol > 0) return { v: crBig(crVol(T.vol, lb)), u: lb ? 'lb soulevées' : 'kg soulevés', load: true };
  if (T.reps > 0) return { v: crBig(T.reps), u: T.reps > 1 ? 'répétitions' : 'répétition' };
  if (T.sec > 0) return T.sec < 60 ? { v: `${Math.round(T.sec)} s`, u: 'd’effort' } : { v: T.sec < 3600 ? `${Math.round(T.sec / 60)} min` : `${Math.floor(T.sec / 3600)} h ${String(Math.floor(T.sec % 3600 / 60)).padStart(2, '0')}`, u: 'd’effort' };
  return T.km > 0 ? { v: crNum(T.km), u: 'km' } : null;
}
const crStep = (n: number) => [1, 5, 10, 25].includes(n) || (n > 0 && n % 50 === 0);
const CR_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function crStepCard(d: CrData, T: Tot): Card {
  const n = d.n, c = { k: 'etape' as const, top: '', star: false, gold: false, big: crOrd(n), unit: 'séance', segs: n > 200 ? 'o' : 'o'.repeat(n), l2: '', old: '' };
  if (n === 1) return Object.assign(c, { name: 'C’est parti !', l1: [crDur(d.durMs), crPl(T.sets, 'série')].filter(Boolean).join(' · ') });
  const f = new Date(d.first || d.now), y = f.getFullYear() !== new Date(d.now).getFullYear() ? ` ${f.getFullYear()}` : '';
  return Object.assign(c, { name: `Déjà ${n} séances`, l1: d.first ? `depuis ${CR_MOIS[f.getMonth()]}${y}` : '' });
}
function crSesCard(d: CrData, T: Tot, recs: CrRec[], o: CrOpt): Card {
  const gold = recs.filter(r => r.medal === 'gold').map(r => r.i), tot = crTotal(T, d.lb);
  return { k: 'seance', top: 'Séance terminée', star: false, gold: false, big: String(T.sets), unit: T.sets > 1 ? 'séries' : 'série', segs: Array.from({ length: T.sets }, (_, i) => (gold.includes(i) ? 'r' : 'o')).join(''),
    name: d.name || 'Séance', l1: [crDur(d.durMs), crPl(T.ex, 'exercice')].filter(Boolean).join(' · '), l2: tot && !(o.hide && tot.load) ? `${tot.v} ${tot.u}` : '', old: '' };
}
// Surprise : la 1re séance qui dépasse le poids d'un nouvel objet (jamais deux fois le même). Éteinte (o.sur) tant que Vuthy n'a pas dit oui.
// Poids moyens d'adultes, relevés le 24/12/2026 : piano à queue de concert 480 kg (fiche du fabricant), vache Holstein 680, girafe mâle 1 190,
// hippopotame mâle 1 480 à 1 550, éléphant d'Afrique mâle 6 000, tyrannosaure environ 7 000 (estimation).
const CR_OBJ: [string, number, string][] = [['piano', 480, 'un piano à queue'], ['vache', 680, 'une vache'], ['girafe', 1190, 'une girafe'], ['hippo', 1500, 'un hippopotame'], ['elephant', 6000, 'un éléphant'], ['trex', 7000, 'un tyrannosaure']];
function crSurCard(d: CrData, T: ReturnType<typeof crTotals>): Card | null {
  if (!(d.n > 1) || d.max == null) return null; const x = CR_OBJ.filter(o => T.vol >= o[1] && crN(d.max) < o[1]).pop(); if (!x) return null;
  return { k: 'surprise', top: 'Aujourd’hui, j’ai soulevé', star: false, gold: false, big: crBig(crVol(T.vol, d.lb)), unit: d.lb ? 'lb' : 'kg', segs: null, name: `le poids d’${x[2]}`, l1: '', l2: '', old: '', obj: x[0] };
}
// chiffres de la séance sur toutes les cartes, pour n'importe quel modèle ; déjà sans charge si la personne les cache
function crFigs(d: CrData, T: ReturnType<typeof crTotals>, o: CrOpt) {
  const dur = crDur(d.durMs), tot = crTotal(T, d.lb), L = [{ v: String(T.sets), u: T.sets > 1 ? 'séries' : 'série' }, { v: String(T.ex), u: T.ex > 1 ? 'exercices' : 'exercice' }];
  if (dur) L.unshift({ v: dur, u: 'durée' }); if (tot && !(o.hide && tot.load)) L.push({ v: tot.v, u: tot.u }); return L;
}
// les cartes proposées, la plus belle devant ; aucune série = aucune carte
export function crCards(d: CrData, o: CrOpt = {}): Card[] {
  const T = crTotals(d.ex); if (!T.sets) return []; const R = crRecords(d), out: Card[] = [];
  if (R.length) out.push(crRecCard(R[0], o, d.lb));
  const su = o.sur && !o.hide ? crSurCard(d, T) : null; // son total est une charge : jamais si les charges sont cachées
  if (su) out.push(su); else if (crStep(d.n)) out.push(crStepCard(d, T));
  out.push(crSesCard(d, T, R, o));
  const figs = crFigs(d, T, o), day = d.day || ''; return out.map(c => ({ ...c, day, figs }));
}

// ---------- écran « Bien joué ! » ----------
const CR_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function crNext(d: CrData): string {
  const x = d.next; if (!x || !x.name) return ''; const k = +(x.rest ?? 0);
  if (x.rest == null || !(k > 0)) return `Prochaine séance : ${x.name}`;
  const t = new Date(d.now); t.setDate(t.getDate() + k); return `Prochaine séance : ${x.name}, ${k === 1 ? 'demain' : k > 6 ? `dans ${k} jours` : CR_JOURS[t.getDay()]}`;
}
export function crFin(d: CrData): Fin {
  const T = crTotals(d.ex), R = crRecords(d), r = R[0] as CrRec | undefined, out: Fin = { sup: [d.name || 'Séance', d.day].filter(Boolean).join(' · '), empty: !T.sets, hero: null, figs: [], more: '', next: crNext(d), recs: R };
  if (!T.sets) return out;
  if (r) { const c = crRecCard(r, {}, d.lb); out.hero = { card: c, t: c.top, name: c.name, sub: r.kind === 'aid' ? c.l1 : [crGapTxt(r, d.lb), CR_LAB[r.kind].toLowerCase()].filter(Boolean).join(' · ') }; }
  else { const c = crSesCard(d, T, R, {}); out.hero = { card: c, t: c.top, name: c.name, sub: crStep(d.n) ? (d.n === 1 ? 'Ta 1re séance. C’est parti !' : `Déjà ${d.n} séances`) : crN(d.week) > 0 ? `${crOrd(crN(d.week))} séance cette semaine` : '' }; }
  const dur = crDur(d.durMs), tot = crTotal(T, d.lb), ser = { v: String(T.sets), u: T.sets > 1 ? 'séries' : 'série' }, exo = { v: String(T.ex), u: T.ex > 1 ? 'exercices' : 'exercice' };
  if (dur) out.figs.push({ v: dur, u: 'durée' }); // sans durée plausible : séries (avec un record) et exercices
  if (r) out.figs.push(ser); if (!r || !dur) out.figs.push(exo);
  if (tot) out.figs.push({ v: tot.v, u: tot.u });
  const rest = R.slice(1), g = rest.filter(x => x.medal === 'gold').length, s = rest.length - g;
  out.more = [g ? (r && r.medal === 'gold' ? `${g} autre${g > 1 ? 's' : ''} record${g > 1 ? 's' : ''}` : crPl(g, 'record')) : '', s ? `${s} meilleur${s > 1 ? 's' : ''} de l’année` : ''].filter(Boolean).join(' · ');
  return out;
}
