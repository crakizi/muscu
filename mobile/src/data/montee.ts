// ===================== MONTÉE EN CHARGE (séance, lot 6, 31/12) : règles pures =====================
// Quelques séries légères avant le gros exercice, jamais comptées. Environ la moitié, puis les trois quarts, puis 85 % quand c'est
// lourd ; toujours une charge qui existe, jamais sous le poids de la barre. Exemples du cahier (barre de 20 kg) :
// 82,5 kg → 40 × 10, 60 × 6, 70 × 3 ; 40 kg → barre vide × 10, 30 × 5 ; 25 kg → rien ; haltères de 28 kg → 14 × 10, 20 × 5.
// Copie web : dev/src/montee.js, comparée par montee.test.ts. Ne pas changer un seul côté.
export type RampIn = { top: number | null | undefined; eq?: string | null; bar?: number | null; step?: number | null; n?: number; empty?: boolean; lb?: boolean };
export type RampSet = { w: number; r: number };
const nz = (v: number | null | undefined) => Number(v) || 0;
const K: Record<number, [number, number][]> = { 1: [[0.5, 10]], 2: [[0.5, 10], [0.75, 5]], 3: [[0.5, 10], [0.75, 6], [0.85, 3]] };
const r2 = (v: number) => Math.round(v * 100) / 100;
// x : { top, eq, bar, step, n (0 = auto), empty (commencer barre vide), lb } ; charges dans l'unité affichée (kg, ou livres si lb)
// → [{ w, r }], vide = pas besoin de montée
export function ramp(x: RampIn): RampSet[] {
  const top = nz(x.top), lb = !!x.lb, onBar = x.eq === 'barre' || nz(x.bar) > 0, db = !onBar && x.eq === 'halteres', B = onBar ? nz(x.bar) : 0;
  if (!(top > 0) || x.eq === 'corps') return [];
  if (onBar && B > 0 ? top - B < (lb ? 20 : 10) : top < (db ? (lb ? 20 : 10) : (lb ? 45 : 20))) return [];
  const heavy = top >= (db ? (lb ? 80 : 36) : (lb ? 135 : 60)), n = [1, 2, 3].includes(nz(x.n)) ? nz(x.n) : heavy ? 3 : 2;
  const g = onBar || x.eq === 'machine' ? (lb ? 10 : 5) : lb ? 5 : db ? 2 : nz(x.step) > 0 ? nz(x.step) : 2.5;
  const out: RampSet[] = [], put = (w: number, r: number) => { if (w > 0 && w < top && (!out.length || w > out[out.length - 1].w)) out.push({ w, r }); };
  if (x.empty && B > 0) put(B, 10);
  K[n].forEach(([k, r]) => put(r2(B + Math.max(0, Math.floor((top * k - B) / g + 1e-6)) * g), r));
  return out;
}
// une série mise en échauffement (W) à la main : la n° « rank » sur « n » ; même calcul, et toujours une réponse
export function wSet(x: RampIn, rank: number): RampSet {
  const L = ramp(x), top = nz(x.top), k = Math.min(rank, 2), R = [10, 6, 3][k]; if (L[rank]) return L[rank];
  if (L.length) { const z = L[L.length - 1]; return { w: z.w, r: Math.min(z.r, R) }; } // plus de W que de paliers : même charge, moins de reps
  const s = nz(x.step) > 0 ? nz(x.step) : 2.5; return { w: Math.min(top, Math.max(nz(x.bar), r2(Math.round(top * [0.5, 0.7, 0.85][k] / s) * s))), r: R }; // charge légère : pas de montée, mais les W montent quand même
}
