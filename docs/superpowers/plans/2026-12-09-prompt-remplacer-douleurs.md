Tu travailles sur « Remplacer un exercice », le badge « conseillé » et les douleurs dans mon app (surtout le domaine Muscu, un peu Programmes et Profil).

1. Lis CLAUDE.md, docs/ETAT.md et docs/journal.md. Récupère la branche `claude/remplacer-douleurs` (git fetch). Lis le cahier des charges qu'elle contient : `docs/superpowers/specs/2026-12-09-remplacer-conseille-douleurs-design.md`. Tous mes choix y sont, je les ai validés sur maquettes.
2. Regarde les maquettes sur mon Mac, dans `.private/propositions/` :
   - `2026-12-09-remplacer-c4-c7-corrige.jpg` : je garde C5, C6 et C7 ;
   - `2026-12-09-douleurs-maquettes.jpg` : je garde 1A, 3, 4c, 5, 6 et le bonus ;
   - `2026-12-09-douleurs-2e-tour.jpg` : je garde 2A et 4A.

   Lis aussi `.private/projet/mes-idees.md` (entrées du 06/12 et du 09/12).
3. Code dans l'ordre du § 6 du cahier :
   1. données des exercices : charge par articulation, niveau, niveau de popularité ;
   2. classement « conseillé » avec sa raison ;
   3. le menu ⋯ (C5), la fenêtre Remplacer (C6) et la confirmation (C7). Enlève « Pas envie » de la fiche ;
   4. mes douleurs : accord, page Profil › Mes douleurs (2A), bloc zones + intensité réutilisable ;
   5. « J'ai mal à… » dans la fenêtre Remplacer (4A), la ligne ⚠ dans la séance (4c), la section ⚠ de la fenêtre Remplacer ;
   6. la ligne « On tient compte de… » à la création d'un programme (3) ;
   7. le suivi « ça va mieux ? » (6), puis « Articulations sollicitées » dans la fiche › Instructions.

   Le questionnaire du début n'existe pas encore : ajoute juste ma question à sa liste dans la doc, ne le construis pas.
4. Ce travail part du catalogue d'exercices, sur la branche `claude/catalogue-exercices` (fait ce soir, peut-être par toi).
   - Récupère-le (git fetch) et pars de lui, ou fusionne-le dans ta branche. Si une autre session travaille encore dessus, dis-le-moi avant de toucher aux mêmes fichiers.
   - Réutilise le rang et le niveau de popularité, ainsi que la fiche Instructions (modèle B, que j'ai choisi), et ajoute « Articulations sollicitées » dans ce modèle.
   - Les nouvelles données (articulations, niveau de difficulté) vont dans les mêmes fichiers du catalogue.
5. Pour l'app iPhone et pour le web :
   - tests (dont ceux du § 3 : avec une douleur à l'épaule, le développé couché barre n'est jamais conseillé) ;
   - `testscenarios.py` ;
   - captures 390 × 844 avant / après ;
   - docs/ETAT.md, docs/journal.md et docs/domaines/muscu.md à jour.

   Livre avec la skill `livrer`.
6. Fais-moi un rapport complet :
   - chiffres (fonctions faites, tests réussis sur le total) ;
   - ce qui a été fait et ce qui a été retiré, avec les captures ;
   - les problèmes rencontrés ;
   - les questions qui restent, une à la fois.

Règles :
- jamais de push sur `main` sans mon « publie » ;
- ne supprime ni ne remplace rien d'autre sans me demander ;
- mes douleurs sont des données de santé : accord d'abord, dans mon compte seulement, jamais dans le dépôt public ;
- les analyses des autres applis restent dans `.private/` ;
- si un écran doit changer par rapport aux maquettes, montre-moi d'abord une maquette ;
- français simple, et ne me demande jamais de taper une commande.
