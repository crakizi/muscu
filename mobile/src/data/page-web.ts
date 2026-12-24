// La page web arrêtée par l'iPhone ou introuvable, et ce qui attend qu'elle soit prête (24/12) : règles pures, testées (page-web.test.ts).

// iOS peut arrêter la page web (manque de mémoire) : elle restait blanche. On la recharge ; plus de 2 fois en 1 minute = on arrête
// et on montre « Réessayer », sinon elle tournerait en boucle
export function apresArret(avant: number[], now: number): { arrets: number[]; recharger: boolean } {
  const arrets = [...avant.filter(t => now - t < 60000), now];
  return { arrets, recharger: arrets.length <= 2 };
}

export type Echec = 'reseau' | 'serveur' | 'arret';
export const TEXTE_ECHEC: Record<Echec, { titre: string; texte: string }> = {
  reseau: { titre: 'Pas de connexion', texte: 'Pour l’instant, l’app a besoin d’internet pour s’ouvrir.' },
  serveur: { titre: 'L’app ne s’ouvre pas', texte: 'Le site ne répond pas comme prévu. Réessaie dans un moment.' },
  arret: { titre: 'L’app s’est arrêtée', texte: 'Tes données déjà enregistrées sont gardées.' },
};

// Après un arrêt, on revient sur l'onglet où l'on était (la page rechargée s'ouvre toujours sur l'Accueil). Seulement les onglets
// de la barre : une page ouverte par-dessus (réglages, modification d'une séance…) a besoin de ce qui était en mémoire
const ONGLETS = ['home', 'today', 'workout', 'progress', 'explore'];
export const ongletARendre = (web: string) => (ONGLETS.includes(web) ? web : null);

// Une demande faite avant que la page soit prête (notification touchée, app fermée) : gardée, puis faite dès qu'elle est prête.
// Une seule à la fois (la dernière) ; oubliée après 2 minutes, pour ne pas changer d'écran longtemps après
export function attente<T>(faire: (v: T) => Promise<unknown>, duree = 120000) {
  let d: { v: T; t: number } | null = null, enCours = false;
  const essayer = async (now = Date.now()) => {
    if (!d || enCours) return;
    if (now - d.t > duree) { d = null; return; }
    const x = d; enCours = true;
    try { await faire(x.v); if (d === x) d = null; } catch {} // pas prête : on garde, prochain essai quand elle le sera
    enCours = false;
  };
  return { demander(v: T, now = Date.now()) { d = { v, t: now }; return essayer(now); }, essayer };
}
