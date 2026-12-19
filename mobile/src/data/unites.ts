// Livres (lb) : décision Séance 10 de Vuthy (18/12/2026). Mêmes règles que l'app web (dev/src/unites.js, UNI), testées ensemble par
// dev/testlivres.py. Tout reste stocké en kg (séances, pesées, records, synchro) : les livres ne sont qu'une façon d'afficher et de
// taper. Saisie en lb → kg en précision pleine (100 lb = 45,359237 kg), relu 100 lb sans dérive ; une case pas retouchée n'est
// jamais réécrite. Réglage absent = kg. L'unité vient du moteur web (vm : uW, uB) et se pose ici à chaque affichage (comme setPlateMin).
export type Unit = 'kg' | 'lb';
export const LB = 0.45359237; // 1 livre en kg (valeur exacte)
export const PLATES_LB = [45, 35, 25, 10, 5, 2.5]; // disques en livres
export const BAR_LB: Record<string, number | null> = { barre: 45, ez: 25, smith: null };
export const STEP_LB = 5; // − / + du pavé en lb, cran de la charge conseillée
export const CC_LB = ['US', 'PR', 'LR', 'MM'];
const TZ = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Boise|Detroit|Menominee|Puerto_Rico|Indiana\/[A-Za-z_]+|Kentucky\/[A-Za-z_]+|North_Dakota\/[A-Za-z_]+)|Pacific\/Honolulu|Africa\/Monrovia|Asia\/(Yangon|Rangoon)|US\/[A-Za-z_-]+)$/;
export const isU = (u: unknown): u is Unit => u === 'lb' || u === 'kg';
const near = (x: number, k: number) => Math.abs(x * k - Math.round(x * k)) < 1e-6;

// charge affichée : kg tel quel ; lb exact au centième s'il a été tapé en lb, sinon au dixième (80 kg → 176,4 lb)
export function show(kg: number, u: Unit): number;
export function show(kg: number | null | undefined, u: Unit): number | null | undefined;
export function show(kg: number | null | undefined, u: Unit) {
  if (kg == null || u !== 'lb') return kg; const x = kg / LB; return near(x, 100) ? Math.round(x * 100) / 100 : Math.round(x * 10) / 10;
}
export function toKg(x: number, u: Unit): number;
export function toKg(x: number | null | undefined, u: Unit): number | null | undefined;
export function toKg(x: number | null | undefined, u: Unit) { return x == null || u !== 'lb' ? x : x * LB; }
export const num = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
export const txt = (kg: number | null | undefined, u: Unit) => `${num(show(+(kg ?? 0) || 0, u))} ${u === 'lb' ? 'lb' : 'kg'}`;
// vraie charge en livres : une valeur venue des kg est arrondie au cran (5 lb) ; une valeur déjà ronde en lb (au demi) est gardée
export function snap(kg: number, u: Unit, step?: number): number {
  if (u !== 'lb' || !(kg > 0)) return kg; const lb = kg / LB, s = step && step > 0 ? step : STEP_LB;
  if (near(lb, 2)) return kg;
  let r = Math.round(lb / s) * s; if (!r) r = Math.max(2.5, Math.round(lb / 2.5) * 2.5);
  return r * LB;
}
// − / + du pavé dans l'unité affichée (kg : exactement le calcul d'avant)
export function stepBy(kg: number | null | undefined, u: Unit, step: number, dir: number) {
  const d = u === 'lb' ? show(kg ?? 0, u) : kg ?? 0; const n = Math.max(0, Math.round((d + dir * step) * 100) / 100); return toKg(n, u);
}
export function plates(total: number, bar: number): { per: number; out: number[]; rest: number } | null {
  const per = Math.round((total - bar) / 2 * 100) / 100; if (per < 0) return null; let r = per; const out: number[] = [];
  for (const p of PLATES_LB) { while (r >= p - 1e-9) { out.push(p); r = Math.round((r - p) * 100) / 100; } }
  return { per, out, rest: r };
}
export const vol = (kg: number, u: Unit) => Math.round(u === 'lb' ? kg / LB : kg);
export const bShow = (kg: number | null | undefined, u: Unit) => (kg == null || u !== 'lb' ? kg : Math.round(kg / LB * 10) / 10);
export const bTxt = (kg: number | null | undefined, u: Unit) => `${num(bShow(+(kg ?? 0) || 0, u) as number)} ${u === 'lb' ? 'lb' : 'kg'}`;
export function country(locales: (string | null | undefined)[]): Unit {
  for (const l of locales || []) { const m = /[-_]([A-Za-z]{2})(?:[-_]|$)/.exec(String(l || '')); if (m) return CC_LB.includes(m[1].toUpperCase()) ? 'lb' : 'kg'; }
  return 'kg';
}
export const zone = (tz: string | null | undefined): Unit => (TZ.test(String(tz || '')) ? 'lb' : 'kg');
export type Trip = { asked?: Unit; home?: Unit };
export function trip(cur: Unit, z: Unit, t: Trip | null | undefined): { ask: Unit | null; back: boolean; save: Trip } | null {
  const x = t || {};
  if (isU(x.home) && x.home !== cur) return z === x.home ? { ask: x.home, back: true, save: {} } : null;
  if (z !== cur) return x.asked === z ? null : { ask: z, back: false, save: { asked: z } };
  return x.asked || x.home ? { ask: null, back: false, save: {} } : null;
}

// ---------- unité en cours (posée par l'écran depuis le moteur web) ----------
let W: Unit = 'kg', B: Unit = 'kg';
export function setUnits(w: unknown, b?: unknown) { W = isU(w) ? w : 'kg'; B = isU(b) ? b : 'kg'; }
export const uW = () => W;
export const uB = () => B;
export const isLb = () => W === 'lb';
export const wShow = (kg: number | null | undefined) => show(kg, W);
export const wIn = (x: number | null | undefined) => toKg(x, W);
export const wNum = (kg: number | null | undefined) => num(show(+(kg ?? 0) || 0, W));
export const wTxt = (kg: number | null | undefined) => txt(kg, W);
export const wSnap = (kg: number) => snap(kg, W);
export const wVol = (kg: number) => vol(kg, W);
export const wLab = () => W;
export const bTxtU = (kg: number | null | undefined) => bTxt(kg, B);
