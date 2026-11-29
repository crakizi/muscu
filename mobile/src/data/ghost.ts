// Séance fantôme (idée de départ de Vuthy, V1.5 du 18/11) : chaque série comparée à la même série la dernière fois.
// Même règle que l'app web (dev/src/program.js ghostCmp / ghostSummary) : à poids égal on compare les reps,
// sinon la force estimée (Epley), à ± 1 % près c'est « pareil ». Choix du 29/11 : on garde ce calcul (Vuthy : « comme tu veux »).
import type { SetRow } from './bridge';

type Set = Pick<SetRow, 'w' | 'r'> & { wu?: boolean };
export type Ghost = 1 | 0 | -1;
export type GhostSummary = { up: number; eq: number; dn: number; dv: number; verdict: 'up' | 'down' | 'stable' };

const e1rm = (s: Set) => s.w * (1 + s.r / 30);

export function ghostCmp(cur: Set, prev: Set | undefined | null): Ghost | null {
  if (!prev) return null;
  if (+cur.w === +prev.w) return Math.sign(cur.r - prev.r) as Ghost;
  const a = e1rm(cur), b = e1rm(prev);
  if (!(b > 0)) return a > 0 ? 1 : 0; // la dernière fois au poids du corps (0 kg)
  if (Math.abs(a - b) / b < 0.01) return 0;
  return a > b ? 1 : -1;
}

// résumé sous les séries : « Tu progresses · 2▲ 1＝ 0▼ · volume +5 % » (séries de travail seulement, autant que la dernière fois)
export function ghostSummary(cur: Set[], prev: Set[]): GhostSummary | null {
  const c = cur.filter(s => !s.wu), p = prev.filter(s => !s.wu), n = Math.min(c.length, p.length);
  if (!n) return null;
  let up = 0, eq = 0, dn = 0;
  for (let j = 0; j < n; j++) { const g = ghostCmp(c[j], p[j]); if (g === 1) up++; else if (g === -1) dn++; else eq++; }
  const vol = (l: Set[]) => l.slice(0, n).reduce((t, s) => t + s.w * s.r, 0);
  const vC = vol(c), vP = vol(p), dv = vP ? Math.round((vC - vP) / vP * 100) : 0;
  return { up, eq, dn, dv, verdict: up > dn ? 'up' : dn > up ? 'down' : 'stable' };
}
