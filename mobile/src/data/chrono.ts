// Chrono de la carte en durée (livraison 3b, option B choisie par Vuthy le 30/11) : ▶ lance, « Arrêter et noter » renvoie
// le temps, « Annuler » rien. Gardé hors de l'écran (clé « séance:place de l'exercice ») : il continue quand la carte est
// redessinée ou qu'on ouvre la fiche. Un seul chrono à la fois. Idée Hevy / Strong (minuteur dans la série), sans rien à taper.
type Run = { t0: number; goal: number; buzzed: boolean };
const runs = new Map<string, Run>();
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

export const Chrono = {
  start(key: string, goal: number, now = Date.now()) { runs.clear(); runs.set(key, { t0: now, goal, buzzed: false }); emit(); },
  get(key: string): Run | null { return runs.get(key) ?? null; },
  elapsed(key: string, now = Date.now()) { const r = runs.get(key); return r ? Math.max(0, Math.floor((now - r.t0) / 1000)) : 0; },
  // temps à noter (au moins 1 s), ou null si ce chrono ne tournait pas
  stop(key: string, now = Date.now()): number | null { const r = runs.get(key); if (!r) return null; runs.delete(key); emit(); return Math.max(1, Math.round((now - r.t0) / 1000)); },
  cancel(key: string) { if (runs.delete(key)) emit(); },
  clear() { if (runs.size) { runs.clear(); emit(); } },
  // vrai une seule fois, quand l'objectif est atteint (pour vibrer)
  goalHit(key: string, now = Date.now()) { const r = runs.get(key); if (!r || r.buzzed || !r.goal || (now - r.t0) / 1000 < r.goal) return false; r.buzzed = true; return true; },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
