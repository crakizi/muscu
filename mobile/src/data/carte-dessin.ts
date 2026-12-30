// DESSINER UNE CARTE À PARTAGER : TYPES ET OUTILS COMMUNS (24/12/2026). Mêmes outils que l'app web, dev/src/cartedessin.js (tout y est expliqué).
// Un modèle = un fichier à part (exemple : carte-disque.ts), ajouté à la liste de carte-modeles.ts. Affichage et image : components/carte-image.tsx.
import type { Card } from './cartes.ts';

export type Col = string | { g: [number, number, number, number]; c: [number, string, number?][] }; // couleur ou dégradé (x1, y1, x2, y2 ; étapes : place, couleur, opacité)
type Any = { o?: number; rot?: [number, number, number] }; // opacité ; rotation (degrés, x, y)
export type Txt = Any & { t: 't'; x: number; y: number; fs: number; fw: number; fill: Col; s: string; a?: 'start' | 'middle' | 'end'; halo?: number; ff?: 'serif' };
export type Item = Txt | (Any & { t: 'c'; x: number; y: number; r: number; fill: Col; stroke?: Col; sw?: number; so?: number })
  | Img | (Any & { t: 'p'; d: string; fill?: Col; stroke?: Col; sw?: number; cap?: 'round' | 'butt' });
  // image : toujours le premier élément. bw = noir et blanc
export type Img = Any & { t: 'i'; src: string; bw: boolean; x: number; y: number; w: number; h: number; ill?: boolean }; // ill : un dessin posé sur le fond (le personnage), pas une photo qui le remplace
export type Draw = { w: number; h: number; bg: Col | null; items: Item[] };
export type DrawOpt = { sq?: boolean; tr?: boolean; bw?: boolean; ronds?: boolean; who?: string; photo?: { src: string; w: number; h: number; x: number; y: number; z: number } | null; ill?: { src: string; w: number; h: number } | null }; // carré, fond transparent, noir et blanc, nom écrit, photo (couverture)
export type Modele = { id: string; name: string; draw: (c: Card, o: DrawOpt) => Draw; for?: Card['k'] }; // for : modèle réservé à ce style de carte ; sinon au choix

export const cdR = (v: number) => Math.round(v * 100) / 100;
// largeur d'un texte gras, sans mesurer (l'iPhone ne sait pas mesurer avant de dessiner) : large exprès, pour ne jamais dépasser
export const cdW = (s: string) => { let n = 0; for (const c of String(s)) n += /[iljtfrI.,:;'’!|()·\u202f\u00a0 ]/.test(c) ? 0.33 : /[mwMWœŒ@%]/.test(c) ? 0.94 : /[A-ZÀ-Þ]/.test(c) ? 0.74 : 0.61; return n; };
// lignes équilibrées : jamais de « … », jamais un mot coupé
export function cdWrap(s: string, fs: number, max: number): string[] {
  const W = String(s).trim().split(/\s+/), fit = (m: number) => { const L: string[] = []; let c = ''; W.forEach(w => { const t = c ? c + ' ' + w : w; if (c && cdW(t) * fs > m) { L.push(c); c = w; } else c = t; }); if (c) L.push(c); return L; };
  const L = fit(max); if (L.length < 2) return L; let best = L;
  for (let m = max; m > max * 0.4; m -= max * 0.02) { const k = fit(m); if (k.length > L.length) break; best = k; } return best;
}
// nom : 3 tailles selon sa longueur, puis 2 ou 3 lignes ; un nom encore trop long (exercice perso) rétrécit
export function cdName(s: string, base: number, max: number) {
  const n = String(s).length; let fs = base * (n <= 26 ? 1 : n <= 42 ? 0.84 : 0.7), L = cdWrap(s, fs, max);
  for (let k = 0; k < 30 && (L.length > 3 || L.some(x => cdW(x) * fs > max)); k++) { fs *= 0.92; L = cdWrap(s, fs, max); } return { fs, L };
}
