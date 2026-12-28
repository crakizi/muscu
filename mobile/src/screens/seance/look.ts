// Look de la séance (lot 1 du 28/12) : TOUTES les couleurs des écrans de la séance viennent de la liste unique
// dev/src/look-seance.json (modes « sombre » et « clair », mêmes noms), recopiée ici par dev/tools/look_sync.py
// (src/data/look-seance.json : ne jamais la modifier à la main). Tout recolorer = changer cette liste, rien d'autre.
// Aucune couleur en dur dans src/screens/seance/ : on passe par useLook() et par les reliefs ci-dessous.
// Les fondus (lot 1, corrections du 28/12) : le dégradé intégré à React Native (style « backgroundImage », écrit en tableau :
// rien à faire lire à l'app, aucun paquet en plus). Un seul outil, fondu(L, 'bulle'), et la table FONDUS dit quel couple
// « …Haut » / « …Bas » de la liste va où, avec le même angle que le web (dev/src/seancelook.css).
import { type TextStyle, useColorScheme, type ViewStyle } from 'react-native';

import look from '@/data/look-seance.json';
import type { Kind } from '@/data/seance-rows';
import type { Tokens } from '@/theme';

export type Look = typeof look.sombre;
export const lookOf = (dark: boolean): Look => (dark ? look.sombre : look.clair);
// Le mode suit celui de l'iPhone (comme tous les écrans natifs : useTokens → useColorScheme).
export function useLook(): Look { return lookOf(useColorScheme() === 'dark'); }

// Fondus : [couleur du haut, couleur du bas, angle en degrés, fin du fondu]. Mêmes couples et mêmes angles que le web.
type Cle = keyof Look;
const FONDUS = {
  hero: ['heroHaut', 'heroBas', 150], heroBouton: ['heroBoutonHaut', 'heroBoutonBas', 180],
  bulle: ['bulleHaut', 'bulleBas', 150, '60%'], panneau: ['panneauHaut', 'panneauBas', 170],
  bouton: ['boutonHaut', 'boutonBas', 180], touche: ['toucheHaut', 'toucheBas', 170], clavier: ['clavierHaut', 'clavierBas', 175], feuille: ['feuilleHaut', 'feuilleBas', 175],
  repos: ['reposHaut', 'reposBas', 165], reposBouton: ['reposBoutonHaut', 'reposBoutonBas', 180],
} as const satisfies Record<string, readonly [Cle, Cle, number, string?]>;
export type Fondu = keyof typeof FONDUS;
type Image = Exclude<ViewStyle['backgroundImage'], string | undefined>[number];
const ligne = (L: Look, q: Fondu): Image => { const [haut, bas, angle, fin] = FONDUS[q] as readonly [Cle, Cle, number, string?];
  return { type: 'linear-gradient', direction: `${angle}deg`, colorStops: [{ color: L[haut] }, fin ? { color: L[bas], positions: [fin] } : { color: L[bas] }] }; };
// la lueur de la grande carte « Prochaine séance » : un halo en haut à droite, posé sur son fondu
const halo = (L: Look): Image => ({ type: 'radial-gradient', shape: 'ellipse', size: { x: '90%', y: '120%' }, position: { left: '78%', top: '20%' },
  colorStops: [{ color: L.heroLueur }, { color: 'transparent', positions: ['70%'] }] });
export const fondu = (L: Look, q: Fondu): ViewStyle => ({ backgroundImage: q === 'hero' ? [halo(L), ligne(L, q)] : [ligne(L, q)] });

// Reliefs : une seule écriture par forme (bulle, panneau, case creusée, bouton, touche…). Les formes opaques gardent aussi leur
// couleur du bas en fond uni, sous le fondu : l'ombre reste nette, et sans le fondu la forme garde sa couleur.
const ombreTouche = (L: Look): ViewStyle => ({ boxShadow: [{ inset: true, offsetX: 0, offsetY: 1, blurRadius: 0, color: L.toucheReflet }, { offsetX: 0, offsetY: 3, blurRadius: 7, color: L.toucheOmbre }] });
// Lueurs (corrections du 28/12) : la même ombre colorée que le web, écrite en « boxShadow » pour être pareille sur iPhone et Android
// (les anciens réglages « shadowColor » ne faisaient rien sur Android). Sous « Commencer », « Terminer », « Relier », et autour des coches vertes.
const lueur = (color: string, y: number, blur: number): ViewStyle => ({ boxShadow: [{ offsetX: 0, offsetY: y, blurRadius: blur, color }] });
export const relief = {
  bulle: (L: Look): ViewStyle => ({ ...fondu(L, 'bulle'), borderColor: L.bulleTrait, borderWidth: 1 }),
  // la grande carte « Prochaine séance » : cerise, en clair comme en sombre
  hero: (L: Look): ViewStyle => ({ backgroundColor: L.heroBas, ...fondu(L, 'hero'), borderColor: L.heroTrait, borderWidth: 1 }),
  heroBouton: (L: Look): ViewStyle => ({ backgroundColor: L.heroBoutonBas, ...fondu(L, 'heroBouton'), ...lueur(L.boutonLueur, 8, 22) }),
  heroRond: (L: Look): ViewStyle => ({ backgroundColor: L.heroRond, borderColor: L.heroRondTrait, borderWidth: 1 }),
  plus: (L: Look): ViewStyle => ({ backgroundColor: L.plusFond }),
  // panneau des séries : en fondu, donc on voit à travers. Le bouton « Retirer » caché sous une ligne ne se montre que pendant qu'on la glisse (exercise-block.tsx, RemoveAction).
  panneau: (L: Look): ViewStyle => ({ ...fondu(L, 'panneau'), borderColor: L.panneauTrait, borderWidth: 1 }),
  // feuille du bas (« Superset avec… ») : prune en fondu, comme la maquette et le web
  feuille: (L: Look): ViewStyle => ({ backgroundColor: L.feuilleBas, ...fondu(L, 'feuille'), borderColor: L.feuilleTrait, borderTopWidth: 1 }),
  creux: (L: Look): ViewStyle => ({ backgroundColor: L.creux, borderColor: L.creuxTrait, borderWidth: 1 }),
  // la case en train d'être tapée : contour et lueur
  choisi: (L: Look): ViewStyle => ({ borderColor: L.choisiTrait, borderWidth: 1.5, boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 10, color: L.choisiLueur }] }),
  enCours: (L: Look): ViewStyle => ({ backgroundColor: L.enCoursFond, borderColor: L.enCoursTrait, borderWidth: 1.5 }),
  bouton: (L: Look): ViewStyle => ({ backgroundColor: L.boutonBas, ...fondu(L, 'bouton'), ...lueur(L.boutonLueur, 8, 22) }),
  pastille: (L: Look): ViewStyle => ({ backgroundColor: L.pastille }),
  rond: (L: Look): ViewStyle => ({ backgroundColor: L.rondFond, borderColor: L.rondTrait, borderWidth: 1 }),
  fait: (L: Look): ViewStyle => ({ backgroundColor: L.fait, borderColor: L.fait, borderWidth: 1, ...lueur(L.faitLueur, 0, 14) }),
  clavier: (L: Look): ViewStyle => ({ backgroundColor: L.clavierBas, ...fondu(L, 'clavier'), borderColor: L.clavierTrait, borderTopWidth: 1 }),
  touche: (L: Look): ViewStyle => ({ backgroundColor: L.toucheBas, ...fondu(L, 'touche'), ...ombreTouche(L) }),
  // les touches de côté (fermer, − pas, + pas, effacer) : plus foncées que les chiffres
  toucheFoncee: (L: Look): ViewStyle => ({ backgroundColor: L.toucheFoncee, ...ombreTouche(L) }),
  repos: (L: Look): ViewStyle => ({ backgroundColor: L.reposBas, ...fondu(L, 'repos'), borderColor: L.reposTrait, borderWidth: 1, shadowColor: L.reposOmbre, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }),
  // repos fini (« C'est reparti ! ») : vert uni, sans fondu
  reposFini: (L: Look): ViewStyle => ({ backgroundColor: L.fait, borderColor: L.fait, borderWidth: 1, shadowColor: L.reposOmbre, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }),
  reposBouton: (L: Look): ViewStyle => ({ backgroundColor: L.reposBoutonBas, ...fondu(L, 'reposBouton') }),
};
export const surBouton = (L: Look): TextStyle => ({ color: L.surBouton });

// Couleur d'un type de série : échauffement orange, drop set bleu, à l'échec rouge (le rouge = l'échec, jamais « moins bien »),
// techniques avancées en neutre.
const TECH: string[] = ['rp', 'my', 'pa', 'tp', 'pt', 'am', 'ng'];
export const kindLook = (k: Kind, L: Look) => (k === 'w' ? L.alerte : k === 'd' ? L.info : k === 'f' ? L.danger : TECH.includes(k) ? L.texte : L.doux);

// Les composants partagés avec le reste de l'app (vignette, grand titre…) attendent les jetons du thème : on leur donne
// les couleurs de la séance sous les mêmes noms.
export function lookTokens(L: Look, t: Tokens): Tokens {
  return { ...t, page: L.page, card: L.panneauPlein, sunken: L.creux, line: L.bulleTrait, text: L.texte, muted: L.doux,
    action: L.boutonBas, onAction: L.surBouton, accent: L.accent, soft: L.pastille, hero: L.reposBas, onHero: L.reposTexte };
}
