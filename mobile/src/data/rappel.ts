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
