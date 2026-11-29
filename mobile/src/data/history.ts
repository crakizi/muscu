// Historique d'un exercice (point 4, décidé avec Vuthy le 29/11), onglet « Historique » de la fiche :
// record (meilleure série au 1RM estimé), courbe du 1RM estimé de chaque séance, chaque séance avec ▲ ＝ ▼ par rapport
// à la fois d'avant (verdict du résumé de la séance fantôme). Mêmes règles que l'app web (dev/src/core.js exHistInfo).
import { ghostSummary } from './ghost.ts';

export type HSet = { w: number; r: number };
export type HRaw = { date: number; sets: HSet[] }; // une séance (séries de travail), plus récente d'abord
export type HRow = HRaw & { g: 1 | 0 | -1 | null };
export type HInfo = { best: { w: number; r: number; rm: number; date: number } | null; rows: HRow[]; pts: { date: number; rm: number }[] };

const e1rm = (s: HSet) => s.w * (1 + s.r / 30); // Epley, comme Progrès

export function exHistory(raw: HRaw[]): HInfo {
  let best: HInfo['best'] = null;
  for (const x of raw) for (const s of x.sets) { const rm = e1rm(s); if (!best || rm > best.rm) best = { w: s.w, r: s.r, rm, date: x.date }; }
  const rows = raw.map((x, k): HRow => {
    const g = raw[k + 1] ? ghostSummary(x.sets, raw[k + 1].sets) : null;
    return { ...x, g: g ? (g.verdict === 'up' ? 1 : g.verdict === 'down' ? -1 : 0) : null };
  });
  const pts = raw.filter(x => x.sets.length).reverse().map(x => ({ date: x.date, rm: Math.max(...x.sets.map(e1rm)) }));
  return { best, rows, pts };
}

// courbe : le temps réel en abscisse (les pauses se voient), un point par séance
export function curve(pts: HInfo['pts'], W: number, H: number, P = 8) {
  if (!pts.length || W <= 0) return null;
  const t0 = pts[0].date, t1 = pts[pts.length - 1].date, lo = Math.min(...pts.map(p => p.rm)), hi = Math.max(...pts.map(p => p.rm));
  const xy = pts.map(p => ({ x: t1 > t0 ? P + (p.date - t0) / (t1 - t0) * (W - 2 * P) : W / 2, y: hi > lo ? H - P - (p.rm - lo) / (hi - lo) * (H - 2 * P) : H / 2 }));
  return { d: xy.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '), last: xy[xy.length - 1], lo, hi, t0, t1 };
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
