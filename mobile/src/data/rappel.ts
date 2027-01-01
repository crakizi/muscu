// Le rappel « Cocher » (séries oubliées) qu'un geste a fait partir : « Faire plus tard », « Terminer »… « Annuler » le rend, pendant 20 secondes.
// Gardé hors de l'écran Séance, qui se ferme quand on termine. Même règle que le web (koGarde, koRevient, dev/src/finseance.js).
export type Rappel = { i: number; id: string; T: number[] };
const DUREE = 20000;
let parti: { c: Rappel; at: number } | null = null;
export const RappelParti = {
  garde(c: Rappel | null, now = Date.now()) { if (c) parti = { c, at: now }; },
  // rendu une seule fois
  reprend(now = Date.now()): Rappel | null { const p = parti; parti = null; return p && now - p.at < DUREE ? p.c : null; },
};
// Tout a été coché à la main : « Cocher » n'a plus rien à cocher, il part tout de suite. Même règle que le web (koVide). L'exercice est retrouvé
// par ses séries déjà cochées (T), jamais par sa place ; introuvable : on ne décide rien ici
export function rappelVide(exs: { id: string; sets: { t?: number }[] }[], c: Rappel, reste: (i: number) => boolean): boolean {
  const k = exs.findIndex((e, i) => e.id === c.id && (c.T.length ? e.sets.some(x => x.t != null && c.T.includes(x.t)) : i === c.i));
  return k >= 0 && !reste(k);
}
