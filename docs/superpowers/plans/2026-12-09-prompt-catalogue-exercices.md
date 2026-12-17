Tu travailles sur le catalogue d'exercices de mon app (domaine Muscu).

1. Lis CLAUDE.md et docs/ETAT.md. Récupère la branche `claude/catalogue-exercices` (git fetch) et travaille sur elle ou sur une branche qui en part.
2. Sur cette branche, lis le cahier des charges : `docs/superpowers/specs/2026-12-09-catalogue-exercices-fiches-design.md`. Il contient tout ce que je veux : récurrence d'abord, catégories, toutes les variantes, noms précis, images exactes, fiche complète avec astuces.

Ce que je veux, dans l'ordre :
1. Popularité :
   - calcule le score de chaque fiche (§ 3), avec les listes des applis dans `.private/analyses/concurrents/catalogue-sources/` ;
   - l'outil privé est dans `outils/presence_build.py` (le CSV de la Sheet : `outils/sheet_csv.py`).
2. Catégories (§ 4) :
   - propose-moi la liste finale, une question à la fois, en français simple ;
   - quand je l'ai validée, complète les catégories marquées ➕ avec les exercices qu'on retrouve dans plusieurs applis du domaine ;
   - pour la maison et le HIIT, les applis sont installées sur mon iPhone : Nike Training Club, Freeletics, FizzUp, 7 Minutes, « Entraînement à la maison ».
3. Fiches complètes (§ 7) :
   - écris d'abord les 20 fiches les plus populaires : description, 2 à 4 astuces propres à la variante (respiration comprise), 2-3 erreurs, synonymes, variantes, alternatives ;
   - montre-les-moi et attends mon accord ;
   - ensuite, fais toutes les autres, famille par famille, dans l'ordre de popularité ;
   - aucun texte copié d'une autre appli.
4. Images (§ 8) : écris un brief image précis pour chaque fiche (ce qu'on doit voir exactement), pour la session « Visuels ». Ne fabrique pas d'images toi-même.
5. Dans l'app (§ 10) :
   - toutes les fiches enregistrées avec leur fiche complète ;
   - « Ajouter un exercice » trié par popularité, avec des filtres par catégorie, lieu (maison), matériel et muscle ;
   - pour tout changement d'écran, suis la méthode de CLAUDE.md : ce que font les autres applis, l'avis des utilisateurs, mon accord, plusieurs maquettes, puis seulement le code.
6. Mets à jour le CSV de la Sheet (nouvelles colonnes du § 9), docs/ETAT.md, docs/journal.md et docs/domaines/muscu.md. Livre avec la skill `livrer`.
7. Fais-moi un rapport complet :
   - chiffres ;
   - détail par catégorie ;
   - ce qui a été ajouté ;
   - problèmes rencontrés ;
   - questions qui restent.

Règles :
- jamais de push sur `main` sans mon « publie » ;
- ne supprime ni ne remplace rien sans me demander (lis `.private/projet/mes-idees.md`) ;
- les listes et analyses des autres applis restent dans `.private/`, jamais dans le dépôt public ;
- français simple, et ne me demande jamais de taper une commande.
