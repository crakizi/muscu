// Onglets de l'app iPhone et séance « réduite » (06/12, retours de Vuthy sur la séance façon Hevy) : règles pures, testées (shell.test.ts).
// La page web garde sa barre d'onglets ; les onglets refaits en natif (Nutrition, Séance) s'affichent par-dessus.
// Séance en cours façon Hevy : on la RÉDUIT (⌄ ou en la glissant vers le bas) → elle devient une pastille au-dessus de la barre
// d'onglets, sur tous les onglets ; un tap sur la pastille la rouvre. Réduire ne change jamais d'onglet tout seul (avant : Accueil) :
// on reste sur l'onglet d'où on l'a ouverte (Séance, ou la page dont on venait : bouton « Reprendre » de l'Accueil, pastille…).
export type NativeTab = 'nutrition' | 'seance' | null;
export const NATIVE: Record<string, NativeTab> = { today: 'nutrition', workout: 'seance' };

// tab : écran natif affiché par-dessus la page web (null : la page web) ; nav : hauteur de la barre d'onglets du web ;
// web : onglet de la page web ; open : séance en cours dépliée (sinon : réduite en pastille) ;
// from : onglet où revenir en réduisant la séance (null : rester sur l'onglet Séance) ; rise : la séance s'ouvre en montant du bas
export type Shell = { tab: NativeTab; nav: number; web: string; open: boolean; from: string | null; rise: boolean };
// d'où vient le changement d'onglet : barre d'onglets, bouton ou action d'une page, démarrage de l'app, taille de l'écran
export type Via = 'nav' | 'act' | 'init' | 'resize';
export const SHELL0: Shell = { tab: null, nav: 90, web: 'home', open: true, from: null, rise: false };

// hauteur de barre plausible seulement (une mesure ratée au démarrage de la page donnait −66 : pastille et repos hors de l'écran)
export const navOk = (nav: number | undefined, prev: number) => (nav != null && nav >= 30 && nav <= 200 ? nav : prev);

export function onTab(sh: Shell, v: string, via: Via, nav?: number): Shell {
  const n = navOk(nav, sh.nav);
  if (via === 'resize') return { ...sh, nav: n };
  const tab = NATIVE[v] || null;
  // un autre onglet : la séance (s'il y en a une) se réduit en pastille
  if (v !== 'workout') return { ...sh, tab, nav: n, web: v, open: false, from: null, rise: false };
  // onglet Séance touché dans la barre (ou app ouverte dessus) : la séance s'affiche ; la réduire laisse sur l'onglet Séance
  if (via === 'nav' || via === 'init') return { ...sh, tab, nav: n, web: v, open: true, from: null, rise: false };
  // action de la page web qui l'affiche (« La faire maintenant » de l'Accueil…) : la réduire ramène à cette page
  return { ...sh, tab, nav: n, web: v, open: true, from: sh.web !== 'workout' ? sh.web : sh.from };
}

// tap sur la pastille, « Reprendre » (onglet Séance ou carte de l'Accueil) : la séance monte du bas tout de suite, PAR-DESSUS la page
// où l'on est, sans la changer (la page web met plusieurs secondes à dessiner sa page Séance) ; from = cette page, pour y revenir
export function openSeance(sh: Shell): Shell {
  return { ...sh, tab: 'seance', open: true, rise: true, from: sh.web === 'workout' ? null : sh.web };
}

// réduire (⌄ ou glissé vers le bas) : pastille, et retour à l'onglet d'où la séance a été ouverte (null : rester sur Séance).
// Ouverte par-dessus une page (pastille) : cette page est restée dessous, retour immédiat. Ouverte par une action de la page web
// (« La faire maintenant ») : la page web est passée sur Séance, go = la page à lui redemander (l'onglet Séance reste visible en
// attendant qu'elle soit dessinée : pas de flash), sauf onglet natif (Nutrition) : tout de suite
export function reduceSeance(sh: Shell): { sh: Shell; go: string | null } {
  const from = sh.from && sh.from !== 'workout' ? sh.from : null, done = { open: false, rise: false, from: null };
  if (!from) return { sh: { ...sh, ...done }, go: null };
  if (sh.web !== 'workout') return { sh: { ...sh, ...done, tab: NATIVE[sh.web] || null }, go: null };
  const nat = NATIVE[from] || null;
  return { sh: { ...sh, ...done, ...(nat ? { tab: nat, web: from } : {}) }, go: from };
}

// onglet à allumer dans la barre du web : « Séance » quand la séance est affichée par-dessus une autre page (sinon la barre
// montrerait l'Accueil allumé) ; null : la barre telle que la page web la dessine
export const navMark = (sh: Shell): string | null => (sh.tab === 'seance' && sh.web !== 'workout' ? 'workout' : null);

// la pastille « séance en cours » se montre quand une séance tourne et qu'elle n'est pas affichée en grand
export const pillShown = (sh: Shell, live: boolean) => live && !(sh.tab === 'seance' && sh.open);

// glissé vers le bas : réduire si on a tiré assez loin (un quart de l'écran) ou assez vite (geste « lancé ») ;
// « worklet » : appelée aussi pendant le geste, hors du fil JavaScript (sans effet dans les tests)
export function dragReduces(dy: number, vy: number, h: number) { 'worklet'; return dy > Math.min(160, h * 0.25) || (vy > 900 && dy > 24); }

// onglet Séance touché alors qu'il est déjà affiché : remonter en haut (24/12). ms : temps depuis le dernier changement d'onglet ;
// au premier toucher, la page web annonce l'onglet deux fois de suite (« act » puis « nav ») : ce n'est pas un deuxième toucher
export const retape = (sh: Shell, v: string, via: Via, live: boolean, ms: number) =>
  via === 'nav' && v === 'workout' && sh.web === v && sh.tab === 'seance' && (sh.open || !live) && ms > 500;
