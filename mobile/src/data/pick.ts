// « Ressemble à… → Autre… » : l'écran de recherche s'ouvre en mode choix et renvoie l'exercice touché au formulaire.
type Picked = { id: string; name: string };
let waiting: ((p: Picked) => void) | null = null;
export const Pick = {
  request(cb: (p: Picked) => void) { waiting = cb; },
  resolve(p: Picked) { const cb = waiting; waiting = null; cb?.(p); },
  cancel() { waiting = null; },
};
