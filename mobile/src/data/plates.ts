// Calculateur de disques (décidé avec Vuthy le 29/11) : la charge notée compte la barre ; disques par côté.
// Même calcul que l'app web (dev/src/extras.js platesFor) ; le type et le poids de la barre viennent du moteur (vm : ex.bar).
import { isLb, plates as platesLb } from './unites.ts';
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
// plus petit disque (Profil › Réglages muscu, bloc 2) : 0,5 / 1 / 1,25 / 2,5 kg ; 1,25 par défaut (comme avant)
export const PLATES_ALL = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5];
// taille dessinée de chaque disque [épaisseur, hauteur] : tous les disques possibles (0,5 et 1 kg compris, sinon l'écran plante)
export const PLATE_DIM: Record<number, [number, number]> = { 25: [14, 56], 20: [13, 52], 15: [11, 46], 10: [9, 40], 5: [8, 32], 2.5: [6, 24], 1.25: [5, 20], 1: [4, 17], 0.5: [3, 14] };
let MIN = 1.25;
export function setPlateMin(m: number | null | undefined) { MIN = m && m > 0 ? m : 1.25; }
const c2 = (n: number) => Math.round(n * 100) / 100;

export function platesFor(total: number, bar: number): { per: number; out: number[]; rest: number } | null {
  const per = c2((total - bar) / 2);
  if (per < 0) return null;
  let r = per; const out: number[] = [];
  for (const p of PLATES_ALL) { if (p < MIN - 1e-9) continue; while (r >= p - 1e-9) { out.push(p); r = c2(r - p); } }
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
  const x = (isLb() ? platesLb(total, bar) : platesFor(total, bar))!; // livres : 45, 35, 25, 10, 5, 2,5 lb (unites.ts)
  return { type: 'plates', out: x.out, rest: x.rest, bar };
}
