// Un seul écran ouvert par toucher : un double toucher rapide sur « Modifier » ou « + Ajouter un exercice »
// empilait deux fois la même fenêtre (trouvé au simulateur, livraison 4, 30/11). Testé : once.test.ts.
export function makeOnce(ms: number, now: () => number = Date.now) {
  let last = -Infinity;
  return () => { const t = now(); if (t - last < ms) return false; last = t; return true; };
}
// partagé par les boutons qui ouvrent une fenêtre depuis la séance : `if (navOnce()) router.push(…)`
export const navOnce = makeOnce(800);
