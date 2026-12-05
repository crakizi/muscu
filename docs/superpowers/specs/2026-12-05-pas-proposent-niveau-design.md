# Nutrition — les pas proposent un niveau d'activité — design court

_05/12/2026, domaine Nutrition. Choix de Vuthy : « C : pas proposent » (calories du début), puis « A : bilan du lundi » pour l'endroit ; son choix d'endroit valait accord pour les règles ci-dessous (montrées avec les maquettes)._

## Intention
Les calories du début viennent d'une formule : métabolisme × niveau d'activité du Profil (Peu actif 1,4 · Modéré 1,55 · Actif 1,7 · Très actif 1,85). Beaucoup de gens choisissent mal ce niveau. Quand les pas notés montrent un autre niveau, l'app le **propose** dans le « Bilan de la semaine » ; elle ne change **jamais** la cible toute seule (règle MacroFactor : les calories brûlées sont montrées, pas ajoutées).

## Approches considérées (choix de Vuthy : C)
| | Ce qui se passe | Raison du refus |
|---|---|---|
| A | rien ne change (niveau du Profil seulement) | les pas notés ne servent à rien pour la cible |
| B (proposition de l'Accueil) | la dépense mesurée (`actAvg(14)`) devient la cible de départ | sous-estime : pas de digestion, pas d'activité hors marche ; jours sans données = 0 (≈ 1 980 kcal au lieu de ≈ 2 760 sans montre) |
| **C** | la cible garde le niveau du Profil ; les pas **proposent** un niveau, un toucher pour accepter | — |

Endroit (choix de Vuthy : A) : dans le « Bilan de la semaine » (carte du lundi, Journal d'aujourd'hui), plutôt qu'une carte de plus dans le Journal (B) ou seulement dans le Profil (C, rarement vu). Idée de l'Apple Watch (chaque lundi, elle propose un nouvel objectif « Bouger ») et du bilan de MacroFactor ; en mieux : la phrase dit en mots simples combien de calories ça change, avant de toucher.

## Règles (validées avec le choix d'endroit)
1. **Données** : les 14 derniers jours finis (hier en arrière). Seuls les jours **avec des pas notés** comptent (même règle que l'Accueil : `actSource(k).hasSteps` quand `activite.js` est là, sinon `day(k).steps` noté). Il en faut **au moins 7**. Moyenne = sur ces jours-là seulement. Un jour lu par Santé **avant 20 h** ce jour-là (ou sans heure de lecture) ne compte pas : le pont iPhone n'écrit que les pas « jusqu'ici » (_ajout après la relecture, choix de Claude_).
2. **Repères** (pas par jour) : moins de 7 500 → Peu actif ; 7 500 à 9 999 → Modéré ; 10 000 à 12 499 → Actif ; 12 500 et plus → Très actif.
3. **Muscu** : 3 séances terminées ou plus par semaine en moyenne sur ces 14 jours → le niveau proposé monte d'un cran (au plus Très actif) ; une fois là, le cran **reste tant qu'il y a au moins 2 séances par semaine** (pas de va-et-vient entre 2 quinzaines ; _ajout après la relecture_).
4. **Marge** : on ne propose que si la moyenne dépasse d'au moins **500 pas** la limite du niveau actuel (pas de va-et-vient d'une semaine à l'autre).
5. **Deux sens** : plus de calories ou moins.
6. **Seulement pendant le calcul de départ** : pas de valeur manuelle (`manualKcal`) et dépense réelle pas encore mesurée (`adaptiveTDEE().ok` faux). Après, changer de niveau ne change presque rien : pas de proposition.
7. **« Non »** : plus proposé pendant **28 jours**.
8. **« Passer à X »** : change le niveau du Profil (`profile.activity`), un message court le confirme ; la proposition disparaît (niveau = proposé).

## Écran
Dans la carte « Bilan de la semaine », sous la ligne « Objectif », un encadré :
- « Tes pas : **11 500 par jour** (7 j notés). Plutôt « Actif » que « Modéré ». » ; dès qu'il y a des séances : « Tes pas : **8 500 par jour** (9 j notés) et 3 séances par semaine. Plutôt … » (_après la relecture : la phrase dit les séances dès qu'il y en a, pour qu'on voie pourquoi le niveau change ; « 1 séance » au singulier_). Moyenne affichée arrondie **vers le bas** à la centaine (jamais « 10 000 par jour » pour proposer « Modéré »).
- « +250 kcal par jour » (ou « −250 kcal par jour ») = métabolisme × écart de niveau × (1 + objectif), arrondi à 10.
- Boutons « Passer à Actif » et « Non ».
La carte s'affiche aussi quand la semaine passée n'a ni pesée ni repas, si une proposition existe. Le ✕ de la carte la ferme pour la semaine (comme aujourd'hui).

## Hors périmètre
- L'Accueil (Stats du jour, `actAvg`) : affichage seulement, inchangé.
- La montre (kcal actives) : pas utilisée ici, seulement les pas.
- Le Profil : la liste « Activité hors muscu » ne change pas.

## Relecture indépendante (05/12)
Corrigé : jour Santé lu le matin, va-et-vient du cran de la muscu, arrondi de la moyenne, tests qui recopiaient la formule (remplacés par l'écart réel de `targets()`). Laissé : le message de confirmation dit l'objectif moyen de la semaine (comme la ligne « Objectif » du bilan), pas celui du jour (anneau) ; « Modéré (étudiant + muscu) » contient déjà la muscu, et le cran de la muscu peut la compter deux fois : à surveiller avec Vuthy.

## Laissé au constructeur
Noms des fonctions et de la donnée « Non » (synchronisée comme le reste), arrondi de la moyenne affichée (à la centaine).
