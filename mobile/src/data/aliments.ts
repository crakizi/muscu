// Base d'aliments (lot L2 Nutrition, 18/12) : petites fonctions de texte de l'app iPhone. La base, la recherche, le pays et
// les sources restent dans le moteur web (dev/src/aliments.js) : mêmes mots et mêmes résultats que le web.
// Testé dans aliments.test.ts.
export type Etat = 'cru' | 'cuit' | '';
export type AlSource = { t: string; l: string[]; url: string };
// pays : FR, US, ES ; devine = pas encore choisi (deviné d'après la région du téléphone) ; etat : ok, loading, err, off, idle
export type AlState = { pays: 'FR' | 'ES' | 'GB' | 'DE' | 'US'; devine: boolean; etat: string; n: number; ligne: string; choix: [string, string][]; sources: AlSource[]; note: string };

// pastille de la liste et de la fiche
export const etatPill = (e?: string | null) => (e === 'cru' ? 'CRU' : e === 'cuit' ? 'CUIT' : '');
// petit mot de la ligne d'un résultat (la source complète est sur la fiche)
export function srcWord(src?: string) {
  if (src === 'off') return 'produit de marque';
  if (src === 'perso') return 'mes aliments';
  if (src === 'récent') return 'récent';
  return ''; // tables officielles et anciens aliments : rien (la pastille et la fiche suffisent)
}
// ligne sous « Pays des aliments »
export function paysLine(s: AlState) { return s.ligne + (s.devine ? ' · deviné d’après ton téléphone' : ''); }
