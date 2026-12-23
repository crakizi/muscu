// Historique d'un exercice (point 4, décidé avec Vuthy le 29/11), onglet « Historique » de la fiche :
// record (meilleure série au 1RM estimé), courbe du 1RM estimé de chaque séance, chaque séance avec ▲ ＝ ▼ par rapport
// à la fois d'avant (verdict du résumé de la séance fantôme). Mêmes règles que l'app web (dev/src/core.js exHistInfo).
import { ghostSummary } from './ghost.ts';
import { isLb, LB, wNum, wTxt } from './unites.ts';
import { curveLabel, fmtSec, type Mt, recView, scoreUnit, setScore } from './measure.ts';

export type HSet = { w: number; r: number; sec?: number; km?: number; wu?: boolean }; // wu : échauffement (« Échauffement dans les stats »)
export type HRaw = { date: number; wid?: string; imp?: boolean; sets: HSet[] }; // une séance (séries de travail, ou stats), plus récente d'abord ; imp : importée d'une autre appli (23/12)
export type HRow = HRaw & { g: 1 | 0 | -1 | null };
export type HInfo = { best: (HSet & { rm: number; date: number }) | null; rows: HRow[]; pts: { date: number; rm: number }[] };


// types de mesure (livraison 3b, 30/11) : record et courbe au « score » de la série (1RM estimé, force avec le poids du corps,
// reps, temps, km) ; poids × reps inchangé
export function exHistory(raw: HRaw[], mt: Mt = 'wr', bw = 75): HInfo {
  const sc = (s: HSet) => setScore(s, mt, bw);
  let best: HInfo['best'] = null;
  // à score égal (exercice noté à 0 kg) : la série avec le plus de reps, comme l'app web (relecture du bloc 3, 03/12)
  for (const x of raw) for (const s of x.sets) { const rm = sc(s); if (!best || rm > best.rm || (rm === best.rm && (s.r || 0) > (best.r || 0))) best = { ...s, rm, date: x.date }; }
  const rows = raw.map((x, k): HRow => {
    const g = raw[k + 1] ? ghostSummary(x.sets, raw[k + 1].sets, mt, bw) : null;
    return { ...x, g: g ? (g.verdict === 'up' ? 1 : g.verdict === 'down' ? -1 : 0) : null };
  });
  const pts = raw.filter(x => x.sets.length).reverse().map(x => ({ date: x.date, rm: Math.max(...x.sets.map(sc)) }));
  return { best, rows, pts };
}

// courbe : le temps réel en abscisse (les pauses se voient), un point par séance
export function curve(pts: HInfo['pts'], W: number, H: number, P = 8) {
  if (!pts.length || W <= 0) return null;
  const t0 = pts[0].date, t1 = pts[pts.length - 1].date, lo = Math.min(...pts.map(p => p.rm)), hi = Math.max(...pts.map(p => p.rm));
  const xy = pts.map(p => ({ x: t1 > t0 ? P + (p.date - t0) / (t1 - t0) * (W - 2 * P) : W / 2, y: hi > lo ? H - P - (p.rm - lo) / (hi - lo) * (H - 2 * P) : H / 2 }));
  return { d: xy.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '), xy, last: xy[xy.length - 1], lo, hi, t0, t1 };
}

export const fmtKg = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
const J = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const M = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
// « Ven. 28 nov. » (l'année seulement si ce n'est pas cette année)
export function fmtHistDay(t: number, now = Date.now()) {
  const d = new Date(t), s = `${J[d.getDay()]} ${d.getDate()} ${M[d.getMonth()]}`;
  return s[0].toUpperCase() + s.slice(1) + (d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : '');
}
// bas de la courbe : début et fin ; en jours si tout tient dans le même mois (« 2 nov. … 29 nov. »), sinon en mois (« mai 2026 »)
export function axisLabels(t0: number, t1: number): [string, string] {
  const a = new Date(t0), b = new Date(t1), same = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  const f = (d: Date) => same ? `${d.getDate()} ${M[d.getMonth()]}` : `${M[d.getMonth()]} ${d.getFullYear()}`;
  return [f(a), t1 > t0 ? f(b) : ''];
}

// ---------- Fiche › Historique réorganisée (bloc 3, livraison C, maquette corrigée du 03/12, réponses de Vuthy du 03/12) ----------
// 1. courbe par période (1M · 3M · 1A · Tout) et par mesure (1RM estimé · Charge max · Volume ; une seule courbe hors poids × reps),
//    avec la valeur de la dernière séance et l'évolution sur la période ;
// 2. records personnels de tous les temps (charge max, reps max, volume max série et séance, comme Liftoff et Caliber) ;
// 3. meilleure charge par nombre de reps (idée de StrengthLog) : « 6 reps » = la charge la plus lourde pour 6 reps OU PLUS (choix de Vuthy).
// Mêmes règles et mêmes cas que l'app web (dev/src/exhist.js ; cas communs : history.cases.json).
export type HcMet = 'rm' | 'load' | 'vol';
export type HcPer = '1M' | '3M' | '1A' | 'Tout';
export type HcPR = { k: string; label: string; val: string; note: string };
export type HcRep = { n: number; w: number; val: string; one: boolean; isNew: boolean };
export const HC_PERS: HcPer[] = ['1M', '3M', '1A', 'Tout'];
const HC_PER: Partial<Record<HcPer, number>> = { '1M': 30, '3M': 91, '1A': 365 }; // jours ; « Tout » = tout l'historique
const n0 = (v: unknown) => +(v as number) || 0;
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const num = (v: number) => String(r2(v)).replace('.', ',');
const kg = (v: number) => (isLb() ? wTxt(v) : `${num(v)} kg`); // livres : Profil › Unités (20/12)
const volU = (v: number) => (isLb() ? `${hcBig(v / LB)} lb` : `${hcBig(v)} kg`);
const reps = (r: number) => `${r} rep${r > 1 ? 's' : ''}`;
// « 2 040 » (espace fine insécable des milliers), « 787,5 »
export const hcBig = (v: number) => { const x = Math.round(n0(v)); return x >= 1000 ? String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') : num(v); };
// « 2 déc. », « 29 oct. 2025 » (l'année seulement si ce n'est pas celle d'aujourd'hui)
export const hcDay = (t: number, now: number) => { const d = new Date(t); return `${d.getDate()} ${M[d.getMonth()]}${d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : ''}`; };

export const hcMetrics = (mt: Mt): HcMet[] => (mt === 'wr' ? ['rm', 'load', 'vol'] : ['rm']);
export const hcMetLabel = (met: HcMet, mt: Mt) => (met === 'load' ? 'Charge max' : met === 'vol' ? 'Volume' : curveLabel(mt));
export function hcInfoText(met: HcMet, mt: Mt) {
  if (met === 'load') return 'Charge max : la charge la plus lourde soulevée à chaque séance.';
  if (met === 'vol') return 'Volume : charge × reps de toutes tes séries, à chaque séance.';
  if (mt === 'wr') return '1RM estimé : la charge que tu pourrais soulever une seule fois, calculée avec ta meilleure série de chaque séance (charge × (1 + reps ÷ 30)). Ton vrai 1RM, c’est une série d’une seule rep : il est marqué « (vrai 1RM) » dans « Meilleure charge par nombre de reps » quand tu en as fait une.';
  if (mt === 'lest' || mt === 'assist') return 'Force estimée : comme un 1RM estimé (charge × (1 + reps ÷ 30)), en comptant ton poids du corps, plus le lest ou moins l’aide.';
  if (mt === 'r') return 'Meilleure série : le plus de reps en une série, à chaque séance.';
  if (mt === 'time') return 'Meilleur temps : ta série la plus longue, à chaque séance.';
  return 'Plus longue distance : ta plus longue série, à chaque séance.';
}
// une ligne par séance (relecture de la livraison C) : si l'exercice revient dans la même séance (variante reprise, exercice
// ajouté deux fois), ses séries sont mises bout à bout, dans l'ordre de la séance ; même séance = même wid (sinon même date)
export function hcMerge<T extends HRaw>(rows: T[]): T[] {
  const out: T[] = [], at = new Map<string | number, T>();
  for (const x of rows) {
    const key = x.wid ?? x.date, o = at.get(key);
    if (o) o.sets = o.sets.concat(x.sets); else { const n = { ...x, sets: x.sets.slice() }; at.set(key, n); out.push(n); }
  }
  return out;
}
// une courbe à montrer ? (non pour un exercice noté à 0 kg : la carte de la courbe est cachée, les records restent)
export const hcHasCurve = (rows: HRaw[], mt: Mt, bw: number) => hcMetrics(mt).some(m => hcCurve(rows, mt, bw, m, 'Tout', 0).pts.length > 0);
// valeur d'une séance pour la courbe (arrondie comme elle s'affiche)
function hcPoint(sets: HSet[], mt: Mt, bw: number, met: HcMet) {
  if (met === 'load') return Math.max(0, ...sets.map(s => n0(s.w)));
  if (met === 'vol') return r1(sets.reduce((t, s) => t + n0(s.w) * n0(s.r), 0));
  const v = Math.max(0, ...sets.map(s => setScore(s, mt, bw)));
  return mt === 'wr' || mt === 'lest' || mt === 'assist' ? r1(v) : v;
}
// une valeur par séance de la période, plus ancienne d'abord ; une séance sans valeur (0 kg, ancienne série sans durée) n'est pas un point
export function hcCurve(rows: HRaw[], mt: Mt, bw: number, met: HcMet, per: HcPer, now: number) {
  const span = HC_PER[per], from = span ? now - span * 864e5 : -Infinity;
  const pts = rows.filter(x => x.date >= from && x.sets.length).map(x => ({ date: x.date, v: hcPoint(x.sets, mt, bw, met) })).filter(p => p.v > 0).reverse();
  const k = pts.length;
  return { pts, cur: k ? pts[k - 1].v : null, delta: k > 1 ? r2(pts[k - 1].v - pts[0].v) : null };
}
// 3 mois s'il y a au moins 2 séances dedans, sinon tout l'historique (pour ne pas ouvrir sur une courbe vide)
export const hcDefaultPer = (rows: { date: number }[], now: number): HcPer => (rows.filter(x => x.date >= now - 91 * 864e5).length >= 2 ? '3M' : 'Tout');
export function hcValText(v: number | null, mt: Mt, met: HcMet) {
  if (v == null) return '';
  if (met === 'vol') return volU(v);
  if (met === 'load') return kg(v);
  return scoreUnit(v, mt);
}
// « ↑ 12 kg », « ↓ 3 kg », « ＝ » ; rien avec une seule séance
export function hcDeltaText(d: number | null, mt: Mt, met: HcMet) {
  if (d == null) return '';
  if (!d) return '＝';
  const a = Math.abs(d);
  const t = met === 'vol' ? volU(a) : met === 'load' ? kg(a) : mt === 'r' ? reps(Math.round(a)) : mt === 'time' ? fmtSec(a) : mt === 'dist' ? `${num(a)} km` : kg(r1(a));
  return `${d > 0 ? '↑' : '↓'} ${t}`;
}
type PS = { w: number; r: number; sec: number; km: number; date: number };
function bestOf<T>(arr: T[], better: (s: T, o: T) => boolean): T | null { return arr.reduce<T | null>((b, s) => (!b || better(s, b) ? s : b), null); }
// records personnels de tous les temps ; à égalité, la série la plus récente
export function hcPRs(rows: HRaw[], mt: Mt, bw: number, now: number): HcPR[] {
  const all: PS[] = [], out: HcPR[] = [], add = (k: string, label: string, val: string, note: string) => { out.push({ k, label, val, note }); };
  rows.forEach(x => x.sets.forEach(s0 => { const s = recView(s0); if (s) all.push({ w: n0(s.w), r: n0(s.r), sec: n0(s.sec), km: n0(s.km), date: x.date }); })); // types de série (18/12) : comme dev/src/exhist.js
  const rs = all.filter(s => s.r > 0);
  if (mt === 'time') { const b = bestOf(all.filter(s => s.sec > 0), (s, o) => s.sec > o.sec); if (b) add('time', 'Durée max', fmtSec(b.sec), hcDay(b.date, now)); return out; }
  if (mt === 'dist') {
    const b = bestOf(all.filter(s => s.km > 0), (s, o) => s.km > o.km || (s.km === o.km && s.sec > 0 && !(o.sec > 0 && o.sec <= s.sec)));
    if (b) add('dist', 'Distance max', `${num(b.km)} km`, b.sec > 0 ? `en ${fmtSec(b.sec)}` : hcDay(b.date, now));
    return out;
  }
  if (mt === 'wr' || mt === 'lest') {
    const b = bestOf(rs.filter(s => s.w > 0), (s, o) => s.w > o.w || (s.w === o.w && s.r > o.r));
    if (b) add('charge', 'Charge max', (mt === 'lest' ? '+' : '') + kg(b.w), `× ${b.r}`);
  }
  if (mt === 'assist') {
    const b = bestOf(rs, (s, o) => s.w < o.w || (s.w === o.w && s.r > o.r));
    if (b) add('aid', b.w > 0 ? "Moins d'aide" : 'Sans aide', b.w > 0 ? `Aide ${kg(b.w)}` : reps(b.r), b.w > 0 ? `× ${b.r}` : '');
  }
  const rb = bestOf(rs, (s, o) => s.r > o.r || (s.r === o.r && (mt === 'assist' ? s.w < o.w : s.w > o.w)));
  if (rb) {
    const note = mt === 'r' ? hcDay(rb.date, now) : mt === 'assist' ? (rb.w > 0 ? `aide ${kg(rb.w)}` : 'sans aide')
      : mt === 'lest' ? (rb.w > 0 ? `à +${kg(rb.w)}` : 'sans lest') : rb.w > 0 ? `à ${kg(rb.w)}` : '';
    add('reps', 'Reps max (série)', reps(rb.r), note);
  }
  if (mt === 'r') {
    const j = bestOf(rows.map(x => ({ v: x.sets.reduce((t, s) => t + n0(s.r), 0), date: x.date })).filter(x => x.v > 0), (s, o) => s.v > o.v);
    if (j) add('repsJ', 'Reps max (séance)', reps(j.v), hcDay(j.date, now));
  }
  if (mt === 'wr') {
    const v = bestOf(rs.filter(s => s.w > 0), (s, o) => s.w * s.r > o.w * o.r);
    if (v) add('volS', 'Volume max (série)', volU(v.w * v.r), `${isLb() ? wNum(v.w) : num(v.w)} × ${v.r}`);
    const j = bestOf(rows.map(x => ({ v: r1(x.sets.reduce((t, s) => t + n0(s.w) * n0(s.r), 0)), date: x.date })).filter(x => x.v > 0), (s, o) => s.v > o.v);
    if (j) add('volJ', 'Volume max (séance)', volU(j.v), hcDay(j.date, now));
  }
  return out;
}
// meilleure charge par nombre de reps (poids × reps et lesté) : une ligne par nombre de reps déjà fait, la charge la plus lourde
// pour N reps ou plus ; « one » = cette charge a vraiment été faite en 1 rep (« vrai 1RM ») ; « isNew » = battue à la dernière séance
// (il fallait déjà une charge pour N reps ou plus avant : jamais la 1re fois) ; les lignes à 0 kg ne s'affichent pas ;
// « vrai 1RM » seulement en poids × reps (en lesté, la charge soulevée comprend le poids du corps)
export function hcRepBest(rows: HRaw[], mt: Mt): HcRep[] {
  if (mt !== 'wr' && mt !== 'lest') return [];
  const sets: { w: number; r: number; k: number }[] = [], E = 1e-9;
  rows.forEach((x, k) => x.sets.forEach(s0 => { const s = recView(s0); if (s && n0(s.r) > 0) sets.push({ w: n0(s.w), r: n0(s.r), k }); }));
  const ns = [...new Set(sets.map(s => s.r))].sort((a, b) => a - b);
  return ns.map(n => {
    const ok = sets.filter(s => s.r >= n), w = Math.max(...ok.map(s => s.w)), prev = Math.max(0, ...ok.filter(s => s.k > 0).map(s => s.w));
    return { n, w, val: (mt === 'lest' ? '+' : '') + kg(w), one: mt === 'wr' && n === 1 && sets.some(s => s.r === 1 && s.w === w), isNew: prev > 0 && w > prev + E };
  }).filter(x => x.w > 0);
}
