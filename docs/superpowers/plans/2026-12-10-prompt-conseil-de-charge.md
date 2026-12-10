# Prompt pour la session Muscu — conseil de charge (10/12/2026)

À coller tel quel dans la session Claude Code qui fait le domaine Muscu (branche `claude/muscu-7e5b82`).

---

Tu travailles sur le conseil de charge de la séance : je veux un bon conseil personnalisé, qui ne propose pas des poids n'importe comment, et qui marche sans le RIR.

1. Lis CLAUDE.md, docs/ETAT.md et docs/journal.md. Récupère la branche `claude/conseil-de-charge` (git fetch) et lis le cahier des charges qu'elle contient : `docs/superpowers/specs/2026-12-10-conseil-de-charge-design.md`. Toutes mes décisions y sont. Je les ai prises une par une, après avoir regardé les autres applis, les avis et les études.
2. Regarde les maquettes sur mon Mac, dans `.private/propositions/` :
   - `2026-12-10-conseil-de-charge-reglages-v2.jpg` : la page « Conseil de charge » (version M2 à jour, avec le choix « Gros paliers seulement » / « Toujours ») ;
   - `2026-12-10-stagnation-et-lignes-des-regles.jpg` : la stagnation (je prends S2) et les lignes de hausse, de baisse et de reprise ;
   - `2026-12-10-charge-trop-basse-adaptation.jpg` : les séries suivantes qui suivent la série du jour ;
   - `2026-12-10-claviers-nous-et-les-autres.jpg` : notre clavier, avec la rangée RIR à cacher.

   Lis aussi `.private/projet/mes-idees.md` (entrées du 10/12 à partir de 02 h 14) et, pour comprendre d'où viennent les chiffres, `.private/analyses/2026-12-10-charges-conseillees-autres-applis.md`.
3. Pars de ta branche actuelle (`claude/muscu-7e5b82`). Si tu n'as pas fini les lots 1 à 3 du prompt « Séance, sons, notifications », finis-les d'abord. Ne touche pas à ce qui est déjà prêt à fusionner, sauf si le cahier le demande.
4. Fais les lots dans l'ordre du § 11 du cahier, à la suite, avec un rapport à la fin de chaque lot :
   1. **Lot A** : le RIR caché de base (clavier compris) et la page Profil › Réglages muscu › « Conseil de charge » ;
   2. **Lot B** : les séries suivantes suivent la série du jour (la charge seulement, pas les reps), pareil sur le site et sur l'iPhone ;
   3. **Lot C** : la règle générale (monter par paliers avec un plafond de + 10 %, baisser, reprise après une pause) et les lignes dans la carte de l'exercice ;
   4. **Lot D** : la stagnation (l'app propose, je décide).
5. Les 9 choix du § 12 du cahier n'ont pas été décidés par moi un par un : applique-les tels quels et rappelle-les-moi dans ton rapport, je te dirai si je veux en changer un.
6. Vérifie les 4 points du § 10 du cahier (échauffement jamais sous le poids de la barre, une seule table de conversion entre matériels, mêmes règles sur le site et sur l'iPhone, aucun interrupteur qui ne fait rien) et dis-moi ce que tu as trouvé.
7. La règle propre à certains programmes viendra plus tard (§ 9 du cahier) : prépare seulement le code pour qu'un programme puisse fournir sa règle, sans écran.
8. Pour l'app iPhone et pour le web, à chaque lot :
   - les exemples chiffrés du § 11 du cahier en tests, plus `testscenarios.py` ;
   - des captures 390 × 844 avant / après, en clair et en sombre ;
   - docs/ETAT.md, docs/journal.md et docs/domaines/muscu.md à jour.
9. Si tu dois modifier un fichier d'un autre domaine (Profil, Programmes), dis-le-moi avant. Si une règle du cahier te paraît fausse ou impossible, arrête-toi et pose-moi la question, une à la fois, en français simple.
10. Ne publie rien : pousse seulement ta branche. Je dirai « publie » quand j'aurai vu les rapports et les captures.
