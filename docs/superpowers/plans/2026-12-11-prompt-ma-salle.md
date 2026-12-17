# Prompt pour la session Muscu — « Ma salle » (11/12/2026)

À coller tel quel dans la session Claude Code qui fait le domaine Muscu (branche `claude/muscu-7e5b82`). C'est la réponse à ta question du 10/12 sur « Ma salle ».

---

Voici mes réponses à ta question « comment l'appli doit-elle savoir quels exercices sont faisables dans la salle de chacun ? ». J'ai tout décidé avec la Coordination, après avoir regardé les autres applis et les avis.

En court :
- **Ta question principale** : la question du lieu (1) **et** la liste du matériel (2), toutes les deux dans le questionnaire du début, et modifiables dans Profil › Ma salle. La liste va jusqu'à chaque machine. Tout est coché de base.
- **a. Plusieurs lieux** : oui, tout de suite, mais simple. Trois lieux fixes (en salle, à la maison, dehors), chacun avec sa liste, et un bouton « Aujourd'hui : en salle ▾ » sur la séance.
- **b. Quand poser la question** : dans le questionnaire du début. Comme il n'existe pas encore, ouvre-la une seule fois au premier besoin (Remplacer ou le générateur), avec « Passer ».
- **« L'app apprend » (ton point 3)** : pas de bouton « Pas dans ma salle ». Il ferait presque la même chose que « Ne plus me le proposer ». À la place : dans Remplacer, une ligne « Pas cette machine ici ? Décocher › » qui corrige la liste du matériel, et une règle invisible (un exercice déjà fait dans un lieu y compte comme faisable).

1. Lis CLAUDE.md, docs/ETAT.md et docs/journal.md. Récupère la branche `claude/ma-salle` (git fetch) et lis le cahier des charges qu'elle contient : `docs/superpowers/specs/2026-12-11-ma-salle-design.md`. Toutes mes décisions y sont.
2. Regarde les maquettes sur mon Mac, dans `.private/propositions/` :
   - `2026-12-11-ma-salle-v3-ranger-la-liste.jpg` : l'écran « Ton matériel » à onglets. Je prends la maquette **B** ;
   - `2026-12-11-ma-salle-v3-liste-complete.jpg` : les trois onglets en entier, avec les 46 lignes ;
   - `2026-12-11-ma-salle-v2-liste-et-lieux.jpg` : la question du lieu, la version « À la maison », le lieu du jour sur la séance, Profil › Ma salle (la liste y est encore sur une seule page : c'est la version à onglets qui compte) ;
   - `2026-12-11-corriger-sa-salle-dans-remplacer.jpg` : la ligne « Pas cette machine ici ? » dans Remplacer ;
   - `2026-12-11-machines-3d-vignettes.jpg` : nos machines 3D rendues en petites images.

   Lis aussi `.private/projet/mes-idees.md` (entrées du 10/12 à 15 h 38 jusqu'au 11/12) et `.private/analyses/concurrents/2026-12-10-ma-salle-avis-et-conseil.md`.
3. Pars de ta branche actuelle (`claude/muscu-7e5b82`). Ne touche pas à ce qui est déjà prêt à fusionner, sauf si le cahier le demande. Garde « Tout afficher » dans Remplacer. Ne change pas le menu ⋯ de l'exercice ni la feuille « Ne plus te proposer ».
4. Fais les lots dans l'ordre du § 13 du cahier, avec un rapport à la fin de chaque lot :
   1. **Lot A** : les données (la liste, les trois lieux, les besoins de chaque exercice, la règle « faisable » avec l'exercice déjà fait) et le branchement de Remplacer, du générateur et des alternatives de la fiche. Aucun nouvel écran. Dans ton rapport : pour chaque ligne de la liste, combien d'exercices en ont besoin, et les exercices dont tu n'as pas pu deviner le besoin ;
   2. **Lot B** : l'écran « Ton matériel » à onglets, les images, et Profil › Ma salle ;
   3. **Lot C** : la question du lieu et son ouverture au premier besoin ;
   4. **Lot D** : le lieu du jour sur la séance ;
   5. **Lot E** : dans Remplacer, la ligne « Pas cette machine ici ? Décocher › » (§ 8.6 du cahier).
5. Pour les images (§ 9 du cahier) : nos modèles 3D, rendus une fois en petits fichiers, les mêmes sur le site et sur l'iPhone. Il faut modéliser simplement les objets qui manquent. Rien qui vienne de ma salle à moi sur les images.
6. Les 13 choix du § 15 du cahier n'ont pas été décidés par moi un par un : applique-les tels quels et rappelle-les-moi dans ton rapport, je te dirai si je veux en changer un.
7. Vérifie les 18 exemples du § 14 du cahier en tests, plus `testscenarios.py`.
8. Pour l'app iPhone et pour le web, à chaque lot :
   - des captures 390 × 844 avant / après, en clair et en sombre ;
   - docs/ETAT.md, docs/journal.md et docs/domaines/muscu.md à jour.
9. Si tu dois modifier un fichier d'un autre domaine (Profil, Programmes), dis-le-moi avant. Si une règle du cahier te paraît fausse ou impossible, arrête-toi et pose-moi la question, une à la fois, en français simple.
10. Ne publie rien : pousse seulement ta branche. Je dirai « publie » quand j'aurai vu les rapports et les captures.
