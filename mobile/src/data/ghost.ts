// Séance fantôme (idée de départ de Vuthy, V1.5 du 18/11) : chaque série comparée à la même série la dernière fois.
// Même règle que l'app web (dev/src/program.js ghostCmp / ghostSummary) : à poids égal on compare les reps,
// sinon la force estimée (Epley), à ± 1 % près c'est « pareil ». Choix du 29/11 : on garde ce calcul (Vuthy : « comme tu veux »).
// Types de mesure (livraison 3b, 30/11) : la comparaison et le « volume » suivent ce qu'on note (src/data/measure.ts).
import { type Mt, setCmp, volM } from './measure.ts';

type Set = { w: number; r: number; sec?: number; km?: number; wu?: boolean };
export type Ghost = 1 | 0 | -1;
export type GhostSummary = { up: number; eq: number; dn: number; dv: number; verdict: 'up' | 'down' | 'stable' };

export function ghostCmp(cur: Set, prev: Set | undefined | null, mt: Mt = 'wr', bw = 75): Ghost | null {
  return setCmp(cur, prev, mt, bw);
}

// résumé sous les séries : « Tu progresses · 2▲ 1＝ 0▼ · volume +5 % » (séries de travail seulement, autant que la dernière fois)
export function ghostSummary(cur: Set[], prev: Set[], mt: Mt = 'wr', bw = 75): GhostSummary | null {
  const c = cur.filter(s => !s.wu), p = prev.filter(s => !s.wu), n = Math.min(c.length, p.length);
  if (!n) return null;
  let up = 0, eq = 0, dn = 0;
  for (let j = 0; j < n; j++) { const g = ghostCmp(c[j], p[j], mt, bw); if (g === 1) up++; else if (g === -1) dn++; else eq++; }
  const vC = volM(c.slice(0, n), mt, bw), vP = volM(p.slice(0, n), mt, bw), dv = vP ? Math.round((vC - vP) / vP * 100) : 0;
  return { up, eq, dn, dv, verdict: up > dn ? 'up' : dn > up ? 'down' : 'stable' };
}
