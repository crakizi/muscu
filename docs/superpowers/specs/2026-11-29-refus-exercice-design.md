# Refus d'exercice 🚫 dans l'app iPhone — conception courte (29/11/2026)

Point 7 de « Ce qui manque dans l'écran Séance de l'app iPhone » (`docs/ETAT.md`). Idée de départ de Vuthy (V1.5) : remplaçants de la salle qui travaillent les mêmes muscles, option « ne plus jamais me le proposer ». Web : `program.js` `refuseSheet`, `replacementsFor`, `banEx`.

## Décidé avec Vuthy (29/11)
1. **Un bouton « 🚫 Pas envie »** en bas de la fiche iPhone (comme le web) ; il ouvre la liste des remplaçants **à la place de la fiche** (« ‹ Retour »), la fiche ne s'allonge pas.
2. **Séries déjà faites : même règle que les variantes**, dans les deux apps : sans série, le remplaçant prend la place ; avec des séries, elles restent sur l'ancien exercice (« terminé »), le remplaçant s'ajoute juste dessous avec ses propres charges, après « Tes N séries de … restent notées. On continue avec … ? ». (Le web déplaçait les séries vers le nouvel exercice : corrigé.)
3. **Exercices écartés** : liste dans Profil → Séance avec « Remettre » (visible seulement s'il y en a). « Remettre » permet de nouveau les propositions, sans le remettre dans les programmes.

## Ce que ça fait
- Liste « Pas envie de « X » ? » : jusqu'à 4 exercices de la salle (même calcul que le web, `replacementsFor`, sans ceux déjà dans la séance ni les écartés), photo, nom, muscle ciblé, « conseillé » sur le premier, « Prendre » sur chacun ; case « Ne plus jamais me proposer cet exercice » ; bouton « Juste le retirer de la séance ».
- « Juste le retirer » : sans série, l'exercice quitte la séance ; avec des séries, il passe « terminé » (les séries restent — mon choix, même logique que la règle n° 2).
- Case cochée : l'exercice est écarté (`program.banned`) et remplacé dans les programmes par le plus proche (comportement web actuel, inchangé).

## Approches
- Moteur commun dans l'app web (`takeAlt(i, id, ban)`, `dropEx(i, ban)`, `unbanEx(id)`), appelé par le web et par le pont — **retenue** (une seule règle, la même partout ; copie dans le pont si l'app web en ligne est plus ancienne).

## Laissé au constructeur
Mise en forme dans les jetons du design system, clair et sombre ; libellés exacts des boutons secondaires.
