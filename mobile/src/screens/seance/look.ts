// Look de la séance (lot 1 du 28/12) : TOUTES les couleurs des écrans de la séance viennent de la liste unique
// dev/src/look-seance.json (modes « sombre » et « clair », mêmes noms), recopiée ici par dev/tools/look_sync.py
// (src/data/look-seance.json : ne jamais la modifier à la main). Tout recolorer = changer cette liste, rien d'autre.
// Aucune couleur en dur dans src/screens/seance/ : on passe par useLook() et par les reliefs ci-dessous.
// Les reliefs sont des aplats (fond, trait, ombre) : pas de dégradé tant que l'app n'a pas d'outil de dégradé installé ;
// le jour où il y en a un, seul ce fichier change (les paires « …Haut » / « …Bas » de la liste sont déjà là).
import { type TextStyle, useColorScheme, type ViewStyle } from 'react-native';

import look from '@/data/look-seance.json';
import type { Kind } from '@/data/seance-rows';
import type { Tokens } from '@/theme';

export type Look = typeof look.sombre;
export const lookOf = (dark: boolean): Look => (dark ? look.sombre : look.clair);
// Le mode suit celui de l'iPhone (comme tous les écrans natifs : useTokens → useColorScheme).
export function useLook(): Look { return lookOf(useColorScheme() === 'dark'); }

// Reliefs : une seule écriture par forme (bulle, panneau, case creusée, bouton, touche…)
export const relief = {
  bulle: (L: Look): ViewStyle => ({ backgroundColor: L.bulleBas, borderColor: L.bulleTrait, borderWidth: 1 }),
  // panneau : fond opaque (panneauPlein), pour que le bouton « Retirer » caché sous une ligne qu'on glisse ne se voie pas à travers
  panneau: (L: Look): ViewStyle => ({ backgroundColor: L.panneauPlein, borderColor: L.panneauTrait, borderWidth: 1 }),
  creux: (L: Look): ViewStyle => ({ backgroundColor: L.creux, borderColor: L.creuxTrait, borderWidth: 1 }),
  enCours: (L: Look): ViewStyle => ({ backgroundColor: L.enCoursFond, borderColor: L.enCoursTrait, borderWidth: 1.5 }),
  bouton: (L: Look): ViewStyle => ({ backgroundColor: L.boutonBas, shadowColor: L.boutonLueur, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }),
  pastille: (L: Look): ViewStyle => ({ backgroundColor: L.pastille }),
  rond: (L: Look): ViewStyle => ({ backgroundColor: L.rondFond, borderColor: L.rondTrait, borderWidth: 1 }),
  fait: (L: Look): ViewStyle => ({ backgroundColor: L.fait, borderColor: L.fait, borderWidth: 1 }),
  clavier: (L: Look): ViewStyle => ({ backgroundColor: L.clavierBas, borderColor: L.clavierTrait, borderTopWidth: 1 }),
  touche: (L: Look): ViewStyle => ({ backgroundColor: L.toucheHaut, shadowColor: L.toucheOmbre, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 0, height: 2 } }),
  repos: (L: Look): ViewStyle => ({ backgroundColor: L.reposBas, borderColor: L.reposTrait, borderWidth: 1, shadowColor: L.reposOmbre, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }),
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
