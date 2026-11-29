// Calculateur de disques (décidé avec Vuthy le 29/11) : la charge notée compte la barre ; disques par côté.
// Même calcul que l'app web (dev/src/extras.js platesFor) ; le type et le poids de la barre viennent du moteur (vm : ex.bar).
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
const c2 = (n: number) => Math.round(n * 100) / 100;

export function platesFor(total: number, bar: number): { per: number; out: number[]; rest: number } | null {
  const per = c2((total - bar) / 2);
  if (per < 0) return null;
  let r = per; const out: number[] = [];
  for (const p of PLATES) while (r >= p - 1e-9) { out.push(p); r = c2(r - p); }
  return { per, out, rest: r };
}

export type PlateView =
  | { type: 'none' } // pas de charge
  | { type: 'unset' } // poids de la barre pas encore réglé (Smith)
  | { type: 'below' | 'bare'; bar: number } // plus léger que la barre / barre seule
  | { type: 'plates'; out: number[]; rest: number; bar: number };

export function plateView(total: number, bar: number | null): PlateView {
  if (!(total > 0)) return { type: 'none' };
  if (bar == null) return { type: 'unset' };
  if (total < bar) return { type: 'below', bar };
  if (total === bar) return { type: 'bare', bar };
  const x = platesFor(total, bar)!;
  return { type: 'plates', out: x.out, rest: x.rest, bar };
}
