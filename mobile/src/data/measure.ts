// Types de mesure en séance (livraison 3b du bloc Exercices, option B choisie par Vuthy le 30/11) : la carte, les ▲ ＝ ▼,
// le record, la courbe et la charge conseillée suivent ce qu'on note pour l'exercice.
// Mêmes règles et mêmes cas que l'app web : dev/src/measure.js (cas communs : measure.cases.json).
//   wr Poids × reps · r Reps seules · lest Lesté (+kg) · assist Assisté (−kg) · time Durée · dist Distance
// Série : { w, r } (w = charge, 0, lest ou aide) ; durée { w: 0, r: 0, sec } ; distance { w: 0, r: 0, km, sec }.
import { isLb, wNum, wTxt } from './unites.ts';
export type Mt = 'wr' | 'r' | 'lest' | 'assist' | 'time' | 'dist';
export type MSet = { w?: number; r?: number; sec?: number; km?: number; wu?: boolean; k?: string | null; rp?: number[] }; // k, rp : types de série (18/12)
export type MSug = { kind: 'first' | 'up' | 'under' | 'keep'; w: number | null; sec: number | null; km: number | null; top: number; lo: number; hi: number };
export type MPill = { up: boolean; goal: string; why: string };

const n = (v: unknown) => +(v as number) || 0;
const r1 = (v: number) => Math.round(v * 10) / 10;
const num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
// charges en livres (Profil › Unités, 20/12) : seulement l'affichage ; en kg, exactement comme avant
const kg = (v: number) => (isLb() ? wTxt(v) : `${num(v)} kg`);
const wn = (v: number) => (isLb() ? wNum(v) : num(v));
const e1rm = (w: number, r: number) => w * (1 + r / 30); // Epley, comme le reste de l'app
const reps = (r: number) => `${r} rep${r > 1 ? 's' : ''}`;
// Types de série (décision Séance 8 du 18/12) : rest-pause et myo-reps s'écrivent « 6+3+2 » (rp = [6, 3, 2], r = 11 le total, compté
// dans le volume). Pour les records, le 1RM estimé et la charge conseillée, une série « 6+3+2 » compte comme sa plus longue mini-série,
// et les partielles / négatives ne comptent pas (choix prudents V311, V312). Copie web : mRecView (dev/src/measure.js).
const NOREC = ['pt', 'ng'];
const rpOf = (s: MSet | null | undefined) => (s && Array.isArray(s.rp) && s.rp.length > 1 ? s.rp.map(n) : null);
export function recView<T extends MSet>(s: T | null | undefined): T | null {
  if (!s) return null; if (!s.wu && s.k && NOREC.includes(s.k)) return null;
  const rp = rpOf(s); return rp ? { ...s, r: Math.max(...rp) } : s;
}
export const repsText = (s: MSet) => { const rp = rpOf(s); return rp ? rp.join('+') : String(n(s.r)); };
const repsS = (s: MSet) => (rpOf(s) ? `${repsText(s)} reps` : reps(n(s.r)));

export const MT_LABEL: Record<Mt, string> = { wr: 'Poids × reps', r: 'Reps seules', lest: 'Lesté (+kg)', assist: 'Assisté (−kg)', time: 'Durée', dist: 'Distance' };
export const asMt = (v: unknown): Mt => (typeof v === 'string' && v in MT_LABEL ? v as Mt : 'wr');

// « 45 s », « 1:30 », « 1:02:05 »
export function fmtSec(sec: number) {
  const s = Math.max(0, Math.round(n(sec)));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (v: number) => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}

// allure d'une course : « 5:00 /km » (null sans distance ou sans temps)
const paceMin = (km: unknown, sec: unknown) => { if (!(n(km) > 0 && n(sec) > 0)) return null; const p = Math.round(n(sec) / n(km)); return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}`; };
export const fmtPace = (km: unknown, sec: unknown) => { const p = paceMin(km, sec); return p && `${p} /km`; };
// allures des séries notées : « Allure 5:00 · 4:50 /km »
export const paceLine = (sets: MSet[]) => { const L = sets.filter(s => !s.wu).map(s => paceMin(s.km, s.sec)).filter(Boolean); return L.length ? `Allure ${L.join(' · ')} /km` : null; };

export const isWorkSet = (s: MSet) => !s.wu && (n(s.r) > 0 || n(s.sec) > 0 || n(s.km) > 0);

export function fmtSet(s: MSet, mt: Mt) {
  const w = n(s.w), r = repsText(s);
  if (mt === 'r') return repsS(s);
  if (mt === 'lest') return w > 0 ? `+${kg(w)} × ${r}` : repsS(s);
  if (mt === 'assist') return w > 0 ? `Aide ${kg(w)} × ${r}` : repsS(s);
  // série notée avant la 3b avec la carte poids × reps (pas de durée / distance) : on l'affiche telle quelle
  if ((mt === 'time' && !(n(s.sec) > 0)) || (mt === 'dist' && !(n(s.km) > 0))) return w > 0 ? `${kg(w)} × ${r}` : repsS(s);
  if (mt === 'time') return fmtSec(n(s.sec));
  if (mt === 'dist') return n(s.sec) > 0 ? `${num(n(s.km))} km · ${fmtSec(n(s.sec))}` : `${num(n(s.km))} km`;
  return `${kg(w)} × ${r}`;
}
export function fmtShort(s: MSet, mt: Mt) {
  const w = n(s.w), r = repsText(s);
  if (mt === 'r') return repsS(s);
  if (mt === 'lest') return w > 0 ? `+${wn(w)}×${r}` : repsS(s);
  if (mt === 'assist') return w > 0 ? `−${wn(w)}×${r}` : repsS(s);
  if ((mt === 'time' && !(n(s.sec) > 0)) || (mt === 'dist' && !(n(s.km) > 0))) return w > 0 ? `${wn(w)}×${r}` : repsS(s);
  if (mt === 'time') return fmtSec(n(s.sec));
  if (mt === 'dist') return `${num(n(s.km))} km`;
  return `${wn(w)}×${r}`;
}

// score d'une série (record, courbe) : lesté / assisté comptent le poids du corps, pour que moins d'aide = mieux
export function setScore(s0: MSet, mt: Mt, bw: number) {
  const s = recView(s0); if (!s) return 0; // partielles, négatives : pas de score ; « 6+3+2 » : sa plus longue mini-série
  const w = n(s.w), r = n(s.r), b = n(bw) || 75;
  if (mt === 'r') return r;
  if (mt === 'time') return n(s.sec);
  if (mt === 'dist') return n(s.km);
  if (mt === 'lest') return e1rm(b + w, r);
  if (mt === 'assist') return e1rm(Math.max(0, b - w), r);
  return e1rm(w, r);
}
// Records (bloc 3, maquette corrigée du 03/12 au soir, choix de Vuthy) : un record = une vraie série qui bat TOUTES les séries
// d'avant, avec son type écrit en clair (plus de « 1RM » trompeur : le 1RM estimé reste pour les courbes) :
//  · charge max : plus lourd (poids × reps, lesté ; > 0 kg) ; fait en 1 rep : « 1 rep (vrai 1RM) » ;
//  · moins d'aide (assisté ; « sans aide » à 0) ;
//  · reps max : le plus de reps en une série, toutes charges confondues (comme Liftoff et Caliber) ;
//  · volume max (série) : le plus de kg × reps en une série (poids × reps) ;
//  · durée max, distance max (il faut une durée / une distance avant : pas d'anciennes séries poids × reps).
// Jamais la 1re fois (prior = null), égalité exclue. Une série qui bat plusieurs records : le 1er de la liste ci-dessus.
// prior = les maxima des séries d'avant (recordPrior), passe tel quel par le pont iPhone (JSON : « aucune aide » = null).
export type RecKind = 'charge' | 'one' | 'aid' | 'reps' | 'volume' | 'time' | 'dist';
export type Prior = { nR: number; maxW: number; maxR: number; maxVol: number; minAid: number | null; maxSec: number; maxKm: number };
export const REC_LABELS: Record<RecKind, string> = { charge: 'charge max', one: '1 rep (vrai 1RM)', aid: "moins d'aide", reps: 'reps max', volume: 'volume max (série)', time: 'durée max', dist: 'distance max' };
export function recordPrior(sets: MSet[], base?: Prior | null): Prior {
  const p: Prior = base ? { ...base } : { nR: 0, maxW: 0, maxR: 0, maxVol: 0, minAid: null, maxSec: 0, maxKm: 0 };
  (sets || []).forEach(s0 => {
    const s = recView(s0); if (!s) return;
    const w = n(s.w), r = n(s.r);
    if (r > 0) { p.nR++; p.maxW = Math.max(p.maxW, w); p.maxR = Math.max(p.maxR, r); p.maxVol = Math.max(p.maxVol, w * r); p.minAid = p.minAid == null ? w : Math.min(p.minAid, w); }
    p.maxSec = Math.max(p.maxSec, n(s.sec)); p.maxKm = Math.max(p.maxKm, n(s.km));
  });
  return p;
}
// tous les records battus par une série, dans l'ordre de la liste
export function recordKinds(s0: MSet, p: Prior | null | undefined, mt: Mt): RecKind[] {
  const out: RecKind[] = [], s = recView(s0); if (!s) return out;
  const E = 1e-9, w = n(s.w), r = n(s.r);
  if (!p) return out;
  if (mt === 'time') return n(s.sec) > 0 && p.maxSec > 0 && n(s.sec) > p.maxSec + E ? ['time'] : out;
  if (mt === 'dist') return n(s.km) > 0 && p.maxKm > 0 && n(s.km) > p.maxKm + E ? ['dist'] : out;
  if (!(r > 0) || !(p.nR > 0)) return out;
  if ((mt === 'wr' || mt === 'lest') && w > 0 && w > p.maxW + E) out.push(mt === 'wr' && r === 1 ? 'one' : 'charge');
  if (mt === 'assist' && p.minAid != null && w < p.minAid - E) out.push('aid');
  if (r > p.maxR) out.push('reps');
  if (mt === 'wr' && w > 0 && w * r > p.maxVol + E) out.push('volume');
  return out;
}
export const recordKind = (s: MSet, p: Prior | null | undefined, mt: Mt): RecKind | null => recordKinds(s, p, mt)[0] || null;
export const recordLabel = (k: RecKind, s?: MSet): string => (k === 'aid' && !(n(s && s.w) > 0) ? 'sans aide' : REC_LABELS[k] || 'record');
// message « Nouveau record » pendant la séance (même code que l'app web, dev/src/measure.js) : les maxima comptent les séances
// d'avant (base) ET les séries déjà notées aujourd'hui (un seul message par record) ; « jamais la 1re fois » se lit sur les
// séances d'avant seulement, comme l'écran Records (relecture du 03/12 au soir : changement de type de mesure)
export function recordKindLive(s: MSet, base: Prior | null | undefined, today: MSet[], mt: Mt): RecKind | null {
  if (!base) return null;
  const ok = (k: RecKind) => (k === 'time' ? base.maxSec > 0 : k === 'dist' ? base.maxKm > 0 : k === 'aid' ? base.minAid != null : base.nR > 0);
  return recordKinds(s, recordPrior(today, base), mt).find(ok) || null;
}
// message « 🏆 Nouveau record : … ! » de la séance : séries d'avant (prior du pont ; null = 1re fois) + séries déjà notées dans
// la carte (un seul message par record), échauffement seulement avec « Échauffement dans les stats » (comme Progrès)
export function liveRecordKind(v: MSet, wu: boolean, ex: { prior?: Prior | null; dayOther?: MSet[]; sets: MSet[]; wuStats?: boolean }, mt: Mt): RecKind | null {
  if (!ex.prior || (wu && !ex.wuStats)) return null;
  // prior = séances d'avant seulement ; dayOther = séries du même exercice dans les autres cartes de la séance ; sets = cette carte
  return recordKindLive(v, ex.prior, (ex.dayOther || []).concat(ex.sets.filter(s => ex.wuStats || !s.wu)), mt);
}
// ▲ ＝ ▼ d'une série par rapport à la même série la dernière fois
export function setCmp(cur: MSet, prev: MSet | null | undefined, mt: Mt, bw: number): 1 | 0 | -1 | null {
  if (!prev) return null;
  const sg = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0) as 1 | 0 | -1;
  if (mt === 'r') return sg(n(cur.r) - n(prev.r));
  // durée / distance : une série sans durée (ou sans km), notée avant la 3b, ne se compare pas ; même distance sans temps = ＝
  if (mt === 'time') return n(cur.sec) > 0 && n(prev.sec) > 0 ? sg(n(cur.sec) - n(prev.sec)) : null;
  if (mt === 'dist') {
    if (!(n(cur.km) > 0 && n(prev.km) > 0)) return null;
    if (n(cur.km) !== n(prev.km)) return sg(n(cur.km) - n(prev.km));
    return n(cur.sec) > 0 && n(prev.sec) > 0 ? sg(n(prev.sec) - n(cur.sec)) : 0;
  }
  if (n(cur.w) === n(prev.w)) return sg(n(cur.r) - n(prev.r));
  const a = setScore(cur, mt, bw), b = setScore(prev, mt, bw);
  if (!(b > 0)) return a > 0 ? 1 : 0;
  if (Math.abs(a - b) / b < 0.01) return 0;
  return a > b ? 1 : -1;
}
// « volume » du résumé de la séance fantôme : kg soulevés, reps, secondes ou km
export function volM(sets: MSet[], mt: Mt, bw: number) {
  const b = n(bw) || 75;
  return sets.reduce((t, s) => t + (mt === 'r' ? n(s.r) : mt === 'time' ? n(s.sec) : mt === 'dist' ? n(s.km)
    : (mt === 'lest' ? b + n(s.w) : mt === 'assist' ? Math.max(0, b - n(s.w)) : n(s.w)) * n(s.r)), 0);
}
export const volLabel = (mt: Mt) => (mt === 'r' ? 'reps' : mt === 'time' ? 'durée' : mt === 'dist' ? 'distance' : 'volume');
export const curveLabel = (mt: Mt) => ({ wr: '1RM estimé', lest: 'Force estimée', assist: 'Force estimée', r: 'Meilleure série', time: 'Meilleur temps', dist: 'Plus longue distance' })[mt];
export function scoreUnit(v: number, mt: Mt) {
  if (mt === 'r') return reps(Math.round(v));
  if (mt === 'time') return fmtSec(v);
  if (mt === 'dist') return `${num(v)} km`;
  return kg(r1(v));
}
export function recordNote(v: number, mt: Mt) {
  if (mt === 'wr') return `1RM estimé ${kg(r1(v))}`;
  if (mt === 'lest' || mt === 'assist') return `Force estimée ${kg(r1(v))} (avec ton poids)`;
  return '';
}

// Charge conseillée hors poids × reps (poids × reps : suggestion() du moteur, inchangée).
// last = séries de travail de la dernière fois (plus récente), null la première fois ; rr = fourchette de reps.
export function sugM(mt: Mt, last: MSet[] | null, rr: [number, number], inc: number): MSug {
  const [lo, hi] = rr, base: MSug = { kind: 'first', w: null, sec: null, km: null, top: 0, lo, hi };
  // durée / distance : seulement les séries qui ont une durée / des km (pas celles notées en reps avant la 3b)
  const L = (last || []).filter(s => isWorkSet(s) && (mt === 'time' ? n(s.sec) > 0 : mt === 'dist' ? n(s.km) > 0 : true));
  if (!L.length) return base;
  if (mt === 'time') { const b = Math.max(...L.map(s => n(s.sec))); return { ...base, kind: 'keep', sec: Math.round(b) + 5, top: b }; }
  if (mt === 'dist') {
    const b = L.reduce((x, s) => (n(s.km) > n(x.km) || (n(s.km) === n(x.km) && n(s.sec) > 0 && (n(x.sec) === 0 || n(s.sec) < n(x.sec))) ? s : x));
    return { ...base, kind: 'keep', km: n(b.km), sec: n(b.sec) || null, top: n(b.km) };
  }
  if (mt === 'r') {
    const kind = L.every(s => n(s.r) >= hi) ? 'up' : L.some(s => n(s.r) < lo) ? 'under' : 'keep';
    return { ...base, kind };
  }
  // lesté : même double progression que la charge ; assisté : on part de la plus petite aide et on l'enlève cran par cran
  const top = mt === 'assist' ? Math.min(...L.map(s => n(s.w))) : Math.max(...L.map(s => n(s.w)));
  const at = L.filter(s => n(s.w) === top);
  if (at.every(s => n(s.r) >= hi)) return { ...base, kind: 'up', top, w: mt === 'assist' ? Math.max(0, r1(top - inc)) : r1(top + inc) };
  if (at.some(s => n(s.r) < lo)) return { ...base, kind: 'under', top, w: top };
  return { ...base, kind: 'keep', top, w: top };
}

export function sugPillM(s: MSug, mt: Mt): MPill {
  const { lo, hi, top } = s;
  if (mt === 'time') return s.kind === 'first'
    ? { up: false, goal: 'Tiens le plus longtemps possible', why: 'Première fois : tiens en gardant une bonne position, le chrono note ton temps.' }
    : { up: false, goal: `Objectif ${fmtSec(s.sec ?? 0)}`, why: `Ton meilleur temps la dernière fois : ${fmtSec(top)}. On vise 5 s de plus.` };
  if (mt === 'dist') return s.kind === 'first'
    ? { up: false, goal: 'Note ta distance et ton temps', why: 'Première fois : note la distance et le temps, on te proposera de faire mieux la prochaine fois.' }
    : s.sec ? { up: false, goal: `Objectif ${num(s.km ?? 0)} km en moins de ${fmtSec(s.sec)}`, why: `La dernière fois : ${num(s.km ?? 0)} km en ${fmtSec(s.sec)}. Même distance, un peu plus vite.` }
      : { up: false, goal: `Objectif ${num(s.km ?? 0)} km`, why: `La dernière fois : ${num(s.km ?? 0)} km. Même distance, en notant ton temps.` };
  if (mt === 'r') {
    if (s.kind === 'up') return { up: true, goal: `▲ Objectif ${hi}+ reps`, why: `Tu as atteint ${hi} reps sur toutes tes séries : continue à monter, ou passe à une version plus dure.` };
    if (s.kind === 'under') return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `En dessous de ${lo} reps la dernière fois : vise ${lo} à ${hi} reps.` };
    if (s.kind === 'keep') return { up: false, goal: `Objectif ${hi} reps`, why: `+1 rep par série, jusqu'à ${hi} reps partout.` };
    return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `Première fois : fais ${lo} à ${hi} reps propres, en gardant 1 à 2 reps en réserve.` };
  }
  if (mt === 'assist') {
    if (s.kind === 'up') return { up: true, goal: (s.w ?? 0) > 0 ? `▲ Objectif aide ${kg(s.w ?? 0)} × ${lo}+` : `▲ Objectif sans aide × ${lo}+`, why: `Toutes tes séries avec ${kg(top)} d'aide ont atteint ${hi} reps : on enlève un cran d'aide et on repart à ${lo}.` };
    if (s.kind === 'under') return top > 0
      ? { up: false, goal: `Objectif aide ${kg(top)} × ${lo}-${hi}`, why: `En dessous de ${lo} reps la dernière fois : on garde ${kg(top)} d'aide et on vise ${lo} à ${hi} reps.` }
      : { up: false, goal: `Objectif sans aide × ${lo}-${hi}`, why: `En dessous de ${lo} reps la dernière fois : on reste sans aide et on vise ${lo} à ${hi} reps.` };
    if (s.kind === 'keep') return top > 0
      ? { up: false, goal: `Objectif aide ${kg(top)} × ${hi}`, why: `On garde ${kg(top)} d'aide et on fait +1 rep par série, jusqu'à ${hi} reps partout.` }
      : { up: false, goal: `Objectif sans aide × ${hi}`, why: `On reste sans aide et on fait +1 rep par série, jusqu'à ${hi} reps partout.` };
    return { up: false, goal: `Trouve l'aide pour ${lo}-${hi} reps`, why: 'Première fois : choisis l’aide qui te laisse 1 à 2 reps en réserve. Moins d’aide = plus dur.' };
  }
  // lesté (et poids × reps passé ici par erreur : mêmes phrases, avec « + »)
  const same = top > 0 ? `+${kg(top)}` : 'le poids du corps', at = top > 0 ? `à +${kg(top)}` : 'au poids du corps';
  if (s.kind === 'up') return { up: true, goal: `▲ Objectif +${kg(s.w ?? 0)} × ${lo}+`, why: `Toutes tes séries ${at} ont atteint ${hi} reps : on ajoute un peu de lest et on repart à ${lo}.` };
  if (s.kind === 'under') return { up: false, goal: top > 0 ? `Objectif +${kg(top)} × ${lo}-${hi}` : `Objectif ${lo}-${hi} reps`, why: `En dessous de ${lo} reps la dernière fois : on garde ${same} et on vise ${lo} à ${hi} reps.` };
  if (s.kind === 'keep') return { up: false, goal: top > 0 ? `Objectif +${kg(top)} × ${hi}` : `Objectif ${hi} reps`, why: `On garde ${same} et on fait +1 rep par série, jusqu'à ${hi} reps partout.` };
  return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `Première fois : commence au poids du corps ; ajoute du lest quand tu dépasses ${hi} reps.` };
}

// Pré-remplissage de la carte iPhone hors poids × reps (même ordre que exDraft du web) : la série d'avant de cette séance,
// sinon le conseil, sinon la même série la dernière fois ; durée 30 s, distance 1 km en 10 min par défaut.
export function draftM(mt: Mt, cur: MSet[], last: MSet[] | null, rr: [number, number], inc: number) {
  const ws = cur.filter(isWorkSet), lastW = ws[ws.length - 1], gs = (last || []).filter(s => !s.wu)[ws.length], sg = sugM(mt, last, rr, inc), [lo, hi] = rr;
  if (mt === 'time') return { w: 0, r: 0, sec: n(lastW?.sec) || sg.sec || n(gs?.sec) || 30, km: 0 };
  if (mt === 'dist') return { w: 0, r: 0, km: n(lastW?.km) || n(gs?.km) || 1, sec: n(lastW?.sec) || n(gs?.sec) || 600 };
  // reps seules : la charge ne monte pas, donc au-dessus de la fourchette on continue à +1 rep (pas de retour au bas)
  if (mt === 'r') return { w: 0, r: lastW ? n(lastW.r) : gs ? Math.max(n(gs.r) + 1, lo) : hi, sec: 0, km: 0 };
  const w = lastW ? n(lastW.w) : sg.w ?? (gs ? n(gs.w) : 0);
  const r = lastW ? n(lastW.r) : sg.kind === 'up' ? lo : gs ? Math.min(Math.max(n(gs.r) + 1, lo), hi) : hi;
  return { w, r, sec: 0, km: 0 };
}
