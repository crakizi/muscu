// Types de mesure en séance (livraison 3b du bloc Exercices, option B choisie par Vuthy le 30/11) : la carte, les ▲ ＝ ▼,
// le record, la courbe et la charge conseillée suivent ce qu'on note pour l'exercice.
// Mêmes règles et mêmes cas que l'app web : dev/src/measure.js (cas communs : measure.cases.json).
//   wr Poids × reps · r Reps seules · lest Lesté (+kg) · assist Assisté (−kg) · time Durée · dist Distance
// Série : { w, r } (w = charge, 0, lest ou aide) ; durée { w: 0, r: 0, sec } ; distance { w: 0, r: 0, km, sec }.
export type Mt = 'wr' | 'r' | 'lest' | 'assist' | 'time' | 'dist';
export type MSet = { w?: number; r?: number; sec?: number; km?: number; wu?: boolean };
export type MSug = { kind: 'first' | 'up' | 'under' | 'keep'; w: number | null; sec: number | null; km: number | null; top: number; lo: number; hi: number };
export type MPill = { up: boolean; goal: string; why: string };

const n = (v: unknown) => +(v as number) || 0;
const r1 = (v: number) => Math.round(v * 10) / 10;
const num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
const kg = (v: number) => `${num(v)} kg`;
const e1rm = (w: number, r: number) => w * (1 + r / 30); // Epley, comme le reste de l'app
const reps = (r: number) => `${r} rep${r > 1 ? 's' : ''}`;

export const MT_LABEL: Record<Mt, string> = { wr: 'Poids × reps', r: 'Reps seules', lest: 'Lesté (+kg)', assist: 'Assisté (−kg)', time: 'Durée', dist: 'Distance' };
export const asMt = (v: unknown): Mt => (typeof v === 'string' && v in MT_LABEL ? v as Mt : 'wr');

// « 45 s », « 1:30 », « 1:02:05 »
export function fmtSec(sec: number) {
  const s = Math.max(0, Math.round(n(sec)));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (v: number) => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}

export const isWorkSet = (s: MSet) => !s.wu && (n(s.r) > 0 || n(s.sec) > 0 || n(s.km) > 0);

export function fmtSet(s: MSet, mt: Mt) {
  const w = n(s.w), r = n(s.r);
  if (mt === 'r') return reps(r);
  if (mt === 'lest') return w > 0 ? `+${kg(w)} × ${r}` : reps(r);
  if (mt === 'assist') return w > 0 ? `Aide ${kg(w)} × ${r}` : reps(r);
  // série notée avant la 3b avec la carte poids × reps (pas de durée / distance) : on l'affiche telle quelle
  if ((mt === 'time' && !(n(s.sec) > 0)) || (mt === 'dist' && !(n(s.km) > 0))) return w > 0 ? `${kg(w)} × ${r}` : reps(r);
  if (mt === 'time') return fmtSec(n(s.sec));
  if (mt === 'dist') return n(s.sec) > 0 ? `${num(n(s.km))} km · ${fmtSec(n(s.sec))}` : `${num(n(s.km))} km`;
  return `${kg(w)} × ${r}`;
}
export function fmtShort(s: MSet, mt: Mt) {
  const w = n(s.w), r = n(s.r);
  if (mt === 'r') return reps(r);
  if (mt === 'lest') return w > 0 ? `+${num(w)}×${r}` : reps(r);
  if (mt === 'assist') return w > 0 ? `−${num(w)}×${r}` : reps(r);
  if ((mt === 'time' && !(n(s.sec) > 0)) || (mt === 'dist' && !(n(s.km) > 0))) return w > 0 ? `${num(w)}×${r}` : reps(r);
  if (mt === 'time') return fmtSec(n(s.sec));
  if (mt === 'dist') return `${num(n(s.km))} km`;
  return `${num(w)}×${r}`;
}

// score d'une série (record, courbe) : lesté / assisté comptent le poids du corps, pour que moins d'aide = mieux
export function setScore(s: MSet, mt: Mt, bw: number) {
  const w = n(s.w), r = n(s.r), b = n(bw) || 75;
  if (mt === 'r') return r;
  if (mt === 'time') return n(s.sec);
  if (mt === 'dist') return n(s.km);
  if (mt === 'lest') return e1rm(b + w, r);
  if (mt === 'assist') return e1rm(Math.max(0, b - w), r);
  return e1rm(w, r);
}
// « Nouveau record » pendant la séance : même règle que les records de Progrès et de l'Accueil (relecture du bloc 3, 03/12) :
// strictement mieux que les séances d'avant ET que les séries déjà notées dans cette séance (un seul message par record ;
// une égalité, même à un arrondi près, ne compte pas), jamais la 1re fois (best = null : aucune séance d'avant),
// échauffement compté seulement avec le réglage « Échauffement dans les stats » (wuStats).
export function isNewRecord(v: MSet, wu: boolean, ex: { best: number | null; sets: MSet[]; wuStats?: boolean }, mt: Mt, bw: number) {
  if (ex.best == null || (wu && !ex.wuStats)) return false;
  const prior = Math.max(ex.best, ...ex.sets.filter(s => ex.wuStats || !s.wu).map(s => setScore(s, mt, bw)));
  return setScore(v, mt, bw) > prior + 1e-9;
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
