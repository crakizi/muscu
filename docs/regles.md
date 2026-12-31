# Règles de développement

## Règle n°1 : la simplicité (prioritaire sur tout)
- Peu de fonctions, mais bonnes. On n'ajoute pas tout ce qui existe ailleurs : seulement ce qui sert vraiment.
- Un écran = un but principal, 2 ou 3 actions visibles au plus ; le reste est replié (« ⋯ », « Plus », réglages avancés).
- Textes courts ; pas d'explication affichée en permanence (aide « ? » si besoin).
- Avant d'ajouter un bouton, se demander si on peut en retirer un. Chaque livraison dit ce qui a été **retiré ou replié**.
- En cas de doute, ne pas ajouter : proposer à Vuthy.

## Règle n°2 : s'inspirer des meilleures apps, à notre sauce
Avant de proposer ou de coder une fonction, regarder ce que font les meilleures apps (analyses dans le contexte privé `.private/analyses/`, voir `CLAUDE.local.md`). Dans chaque proposition : de quelle app vient l'idée, et ce qu'on améliore (plus simple, mieux relié sport ↔ nutrition).

**Obligatoire : avant toute nouvelle fonction, ou avant d'en modifier une, lancer la skill `comparer-aux-concurrents`** (`.claude/skills/comparer-aux-concurrents/`). Elle donne toujours le même tableau : qui le fait et comment, ce que disent les avis, ce que personne ne fait bien, notre version. Pas de maquette ni de code avant. Le résultat reste dans `.private/analyses/concurrents/comparaisons/` ; aucun nom d'appli ni chiffre d'avis nouveau dans le dépôt public. Pas nécessaire pour corriger un bug sans changer ce que la personne voit.

## Règle n°3 : respect de l'utilisateur
Pas de pop-up, pas de pub, pas de pistage, jamais de rouge culpabilisant (« dépassé » en gris neutre), pas d'« IMC surpoids ». Rien de propre à Vuthy en dur dans le code : tout est un réglage (préparation du multi-comptes). Données hors ligne préservées. Clés jamais dans le code. Le dépôt est **public** : aucune donnée personnelle de Vuthy ni stratégie privée dans les fichiers commités.

## Règle n°4 : l'identité de l'app (ne rien retirer sans en parler)
- Les idées de départ de Vuthy sont l'identité de l'app. Elles ne sont pas intouchables, mais **aucune ne doit être supprimée, cachée, repliée ou remplacée sans lui en parler**.
- Avant de retirer ou remplacer une fonction : lire `.private/projet/mes-idees.md` (privé, sur le Mac, jamais commité), puis **poser des questions à Vuthy**, une à la fois, concrètes, en français simple, pour comprendre ce qu'il voulait. On décide ensemble ; rien n'est retiré « pour simplifier » sans son accord.
- Une fonction de l'app web pas encore refaite dans l'app iPhone n'est pas « retirée » : elle est **à refaire** (liste dans `docs/ETAT.md`).
- Concevoir une fonction : d'abord les questions (skill `superpowers:brainstorming`), ensuite le code.

## Règle n°5 : la mémoire du projet (3 fichiers, à lire au démarrage)
- `docs/questions-tranchees.md` : les décisions de Vuthy. On ne repose jamais une question qui y est.
- `docs/questions-ouvertes.md` : ce qui attend sa réponse, une ligne par question, avec un numéro.
- `docs/erreurs-a-ne-plus-faire.md` : une règle par erreur déjà faite.
- **Après chaque décision de Vuthy** : déplacer la question d'ouvertes vers tranchées, avec la date (ou ajouter la décision si elle n'était pas dans les ouvertes).
- **Après chaque erreur** (vue par Vuthy, un test ou une relecture) : ajouter une ligne dans `erreurs-a-ne-plus-faire.md`.
- Ces fichiers sont publics : aucune donnée personnelle, aucun nom d'appli concurrente. Un domaine les modifie sur sa branche ; en cas de conflit, garder les lignes des deux côtés.
- **Revue de la mémoire** : la skill `revue-memoire` lance l'agent `memoire` chaque dimanche et après chaque publication. Il cherche les contradictions, les doublons, les fichiers perdus, les fausses règles et les oublis de livraison. Il propose, il ne décide pas et ne supprime rien.
- **Une remarque n'est pas une règle** : une préférence dite une seule fois, sur un cas précis, se note avec ce cas. On ne l'applique partout qu'après l'avoir demandé à Vuthy.

## Domaines et fichiers
Chaque domaine a sa fiche dans `docs/domaines/<domaine>.md` et son sous-agent dans `.claude/agents/<domaine>.md`.

| Domaine | Fichiers possédés | Branche |
|---|---|---|
| Nutrition | `nutrition.js`, `nutri2.js`, `scanner.js` | `sec/nutrition` |
| Cuisine | `fridge.js`, `recipes.js`, `cuisine2.js`, `dishimg.js` | `sec/cuisine` |
| Muscu | `program.js`, `fatigue.js`, `body3d.js`, `anim.js`, `scene3d.js`, `extras.js`, `energy.js` | `sec/muscu` |
| Programmes | `programs2.js` (à créer) | `sec/programme` |
| Amis | `friends.js`, `dev/schema.sql` | `sec/amis` |
| Design | section « Design system » en tête de `style.css`, navigation dans `ui.js` | `sec/design-liftin` |
| Tests | `dev/demo_seed.js`, `dev/testscenarios.py`, `dev/test*.py` | — (avec chaque livraison) |

Fichiers partagés (`ui.js`, `core.js`, `actions.js`, `data.js`, `build.py`, `style.css`) : seulement de **petits points d'accroche**, protégés par `typeof f === "function"`. CSS d'un domaine ajouté **à la fin** de `style.css`, dans une section à son nom. Contrats entre domaines : voir `docs/architecture.md` (ne jamais les renommer).

## Branches, sessions et worktrees
- `main` = ce qui est en ligne. **Personne ne pousse sur `main`** sauf la Coordination, une fois le travail fini, testé et vérifié par un autre agent (depuis le 28/12/2026, sans attendre le « publie » de Vuthy ; exceptions : `CLAUDE.md`, règle 3). **Verrou (17/12)** : sur le Mac de Vuthy, tout `git push` écrit en clair qui peut toucher `main` ouvre une demande qu'il doit autoriser lui-même. Ne jamais contourner le verrou ; écrire la commande `git push origin main` en clair, seule. **Mise à jour du 20/12** : en mode automatique, la demande du verrou est validée sans que Vuthy la voie (publications des 19 et 20/12) ; Vuthy a dit « j'ai pas besoin du verrou » : on ne le répare pas et on ne le retire pas ; on ne dit jamais qu'il a cliqué sans l'avoir vu.
- Une branche par domaine (`sec/<domaine>`), toujours mise à jour depuis `main` avant de commencer (`git fetch && git merge origin/main`).
- Pour travailler sur plusieurs domaines en même temps sur le Mac : un **worktree** par domaine (`git worktree add ../muscu-<domaine> sec/<domaine>`), une session Claude Code par worktree. Sinon, la session Coordination délègue aux **sous-agents** (`.claude/agents/`), chacun dans son worktree.
- **Au moins toutes les heures pendant une longue tâche** (demande de Vuthy, 26/12/2026) : commit puis envoi de sa branche sur GitHub, même si le travail n'est pas fini (« En cours : … »), et toujours avant de s'arrêter. Jamais sur `main`. Avant chaque envoi : relire le diff, aucune clé ni donnée personnelle.
- Ne jamais supprimer une branche ni réécrire l'historique (pas de `push --force`, pas de `reset --hard` sur une branche poussée).

## Éviter les conflits
1. Chaque domaine reste dans ses fichiers.
2. CSS en fin de fichier, dans sa section.
3. Avant de livrer : fusionner `origin/main` dans sa branche et relancer les tests.
4. Seule la Coordination fusionne dans `main`, un domaine à la fois, avec `testscenarios.py` au vert après chaque fusion.
5. Si deux domaines doivent toucher la même fonction partagée : le noter dans `docs/ETAT.md` (« Dépendances ») avant de coder.

## Livrer (domaine) — voir la skill `livrer`
Compiler, lancer son test + `dev/testscenarios.py`, captures 390×844 avant/après, pousser sa branche, mettre à jour sa ligne dans `docs/ETAT.md`, rapport à Vuthy : fait / retiré ou replié (**vérifié dans `.private/projet/mes-idees.md` et accepté par Vuthy**) / d'où vient l'idée / tests / questions. Dire « prêt à fusionner ».

## Publier (Coordination seulement) — voir la skill `publier`
**Essai d'Amis (31/12, accord du propriétaire du projet)** : tant que l'essai dure, publier avec `AMIS_ESSAI=1 python3 build.py --pwa`. Une publication sans `AMIS_ESSAI=1` referme Amis pour tous les comptes de la liste. `build.py` dit le mode à la fin (« Amis : normal / essai / ouvert / test ») et l'écrit dans `version.json` (`amis`) : ne jamais publier `test`.

Travail fini, testé et vérifié par un autre agent : fusionner dans `main`, tous les tests, `build.py --pwa`, copier `dev/dist/*` à la racine, vérifier le site en ligne, ajouter une entrée dans `docs/journal.md`, mettre à jour `docs/ETAT.md`, puis montrer à Vuthy ce qui est en ligne.

## Délégation à Gemini
Depuis le 12/12/2026, la Coordination peut confier à Gemini 4 Neon (CLI `agy`) quatre catégories de tâches : gros résumés, deuxième avis de relecture, travail répétitif à format fixe, et images pour chercher des pistes visuelles (ce qui entre dans l'app est ensuite redessiné en vectoriel et animé en Rive ou Lottie, pour que l'app reste légère). Gemini ne décide rien, n'écrit jamais dans le dépôt, ne touche ni au code sensible ni aux secrets ; Claude relit tout. Règles complètes : `CLAUDE.md`, section « Délégation à Gemini ». En cas de doute, Claude fait lui-même.

## Communication avec Vuthy
- En français, simple, sans jargon : il ne programme pas. Ne jamais lui demander de taper une commande.
- Compte-rendu structuré : récapitulatif chiffré, détail par élément, problèmes rencontrés.
- Toujours montrer les captures avant / après, au plus tard juste après la publication. Prix aussi en euros.
- Ne jamais saisir de mot de passe ni de code à sa place, ne rien payer, ne rien publier sans la vérification d'un autre agent.
