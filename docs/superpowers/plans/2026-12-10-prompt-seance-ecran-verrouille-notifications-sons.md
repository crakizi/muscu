# Prompt pour la session Muscu — séance, sons, notifications, écran verrouillé et île dynamique (10/12/2026)

À coller tel quel dans la session Claude Code qui fait le domaine Muscu (branche `claude/muscu-7e5b82`).

---

Tu travailles sur la suite de la séance dans mon app : la fin de séance, la carte d'exercice, les supersets, les sons, les notifications, puis l'écran verrouillé et l'île dynamique.

1. Lis CLAUDE.md, docs/ETAT.md et docs/journal.md. Récupère la branche `claude/ecran-verrouille-notifications` (git fetch) et lis le cahier des charges qu'elle contient : `docs/superpowers/specs/2026-12-10-seance-ecran-verrouille-notifications-sons-design.md`. Tous mes choix y sont, je les ai validés sur maquettes après avoir regardé les autres applis et les avis.
2. Regarde les maquettes sur mon Mac, dans `.private/propositions/` :
   - `2026-12-10-seance-fin-carte-superset.jpg` : fin de séance (une case par changement), carte épurée + note épinglée, superset relié par un trait ;
   - `2026-12-09-sons-autres-et-notifications-corrigees.jpg` : Sons et vibrations, Notifications (3 profils, longue liste, rappel de séance au choix) ;
   - `2026-12-09-notifications-ecrans-des-autres.jpg` : l'écran « À quoi servent les notifications ? » ;
   - `2026-12-10-ecran-verrouille-final.jpg` : les 3 cartes de l'écran verrouillé, l'île fermée et l'île ouverte.

   Lis aussi `.private/projet/mes-idees.md` (entrées du 06/12, puis du 09/12 à partir de 21 h 50, et du 10/12).
3. Pars de ta branche actuelle (`claude/muscu-7e5b82`). Ne touche pas à ce qui est déjà prêt à fusionner (Remplacer, « conseillé », mes douleurs), sauf si le cahier le demande.
4. Fais les lots dans l'ordre du § 8 du cahier :
   1. **Lot 1, la séance** : fin de séance avec une case par changement (toutes cochées), carte épurée + note épinglée, superset relié par un trait ;
   2. **Lot 2, les sons** : la page « Sons et vibrations » dans Réglages muscu (5 ajouts) ;
   3. **Lot 3, les notifications** : l'écran Notifications (3 profils + « Personnaliser »), le rappel de séance au choix, la relance après 1 semaine, l'écran « À quoi servent les notifications ? » ;
   4. **Lot 4, l'écran verrouillé et l'île dynamique**.

   Fais les lots 1, 2 et 3 à la suite, avec un rapport à la fin de chaque lot. **Avant le lot 4**, réponds-moi d'abord, en mots simples, aux 6 points du § 7 du cahier (ce qu'il faut pour que ça marche sur mon iPhone, ce qui est possible ou pas), et attends mon accord.
5. Les 8 choix du § 9 du cahier n'ont pas été décidés par moi un par un : applique-les tels quels et rappelle-les-moi dans ton rapport, je te dirai si je veux en changer un.
6. Les notifications de la Nutrition (pesée, repas pas noté) et des Amis viendront quand on fera ces parties : n'affiche pas d'interrupteur qui ne fait rien. Si tu dois modifier un fichier d'un autre domaine (Profil, Nutrition, Amis), dis-le-moi avant.
7. Pour l'app iPhone et pour le web, à chaque lot :
   - les tests du § 8 du cahier, plus `testscenarios.py` ;
   - des captures 390 × 844 avant / après, en clair et en sombre ;
   - docs/ETAT.md, docs/journal.md et docs/domaines/muscu.md à jour.

   Livre avec la skill `livrer`.
8. Fais-moi un rapport complet à la fin de chaque lot :
   - chiffres (fonctions faites, tests réussis sur le total) ;
   - ce qui a été fait et ce qui a été retiré, avec les captures, de quelle appli vient l'idée et ce qu'on améliore ;
   - les problèmes rencontrés ;
   - les questions qui restent, une à la fois.

Règles :
- jamais de push sur `main` sans mon « publie » ;
- ne supprime ni ne remplace rien d'autre sans me demander ;
- ne paie rien, ne crée aucun compte, ne tape aucun mot de passe (compte développeur Apple compris) : si une étape le demande, arrête-toi et dis-le-moi ;
- les sons sont créés pour l'app ou libres de droits, jamais repris d'une autre appli ;
- jamais de notification de pub, de promo ou de série de jours ;
- réponds-moi en français simple, sans me demander de taper une commande.
