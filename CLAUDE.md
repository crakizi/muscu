# App muscu + nutrition de Vuthy — règles pour Claude Code

PWA en ligne sur https://crakizi.github.io/muscu (dépôt **public** `crakizi/muscu`). Réponds toujours en **français simple** : Vuthy ne programme pas, ne lui demande jamais de taper une commande.

## Source de vérité (à lire au démarrage, dans cet ordre)
1. `docs/ETAT.md` — état actuel : fonctions en ligne, tâches en cours par domaine, bugs, décisions en attente, dépendances. **Toujours à jour.**
2. `docs/journal.md` — dernières modifications importantes (les 3 premières entrées suffisent).
3. `docs/regles.md` — règles de travail, domaines, branches, conflits, livraison, publication.
4. Selon la tâche : `docs/architecture.md`, `docs/design-system.md`, `docs/domaines/<domaine>.md`, `docs/vision-produit.md`, `docs/feuille-de-route.md`, `docs/decisions.md`.
5. Contexte privé (sur le Mac de Vuthy seulement, jamais commité) : `CLAUDE.local.md` et `.private/` — profil de Vuthy, cahier des charges complet, analyses des concurrents, historique des anciennes conversations.

## Les 3 règles qui priment
1. **Simplicité** : un écran = un but, 2-3 actions visibles au plus, le reste replié ; dire ce qui a été retiré.
2. **S'inspirer des meilleures apps, à notre sauce** : dire de quelle app vient l'idée et ce qu'on améliore.
3. **Ne rien casser** : jamais de push sur `main` sans le « publie » de Vuthy ; jamais supprimer de fichier ou de branche, ni réécrire l'historique ; données hors ligne préservées ; clés et données personnelles jamais dans le dépôt public.
   **Identité de l'app** : avant de retirer, cacher, replier ou remplacer une fonction, lire `.private/projet/mes-idees.md` (privé, sur le Mac) et poser des questions à Vuthy (une à la fois, concrètes, en français simple) pour comprendre ce qu'il voulait ; on décide ensemble. Utiliser les skills quand elles servent (`superpowers:brainstorming` avant de concevoir une fonction).

## Délégation à Gemini (décidé par Vuthy le 12/12/2026)
Claude reste le cerveau et le seul responsable ; Gemini 4 Neon (CLI officiel `agy`, abonnement Google AI Pro de Vuthy, aucun outil tiers) est un assistant. **En cas de doute, Claude fait lui-même.** Économiser des tokens n'est jamais une raison suffisante.
- **Catégories gardées** (essai du 12/12) : **A** lire et résumer de gros volumes (Claude vérifie les points importants dans les fichiers) ; **B** deuxième avis de relecture avant une grosse livraison (Claude trie : garde les vraies remarques, jette les fausses) ; **D** travail répétitif à format fixe — fiches du catalogue, traductions, données de test (Claude contrôle le format par programme et un échantillon sur le fond).
- **Pas confié à Gemini** : recherche sur le web (C) et écriture de code (E) — essai non concluant ; à retester seulement si Vuthy le demande.
- **Jamais** : aucune décision (produit, design, choix entre maquettes, idées de Vuthy dans `mes-idees.md`, cahiers des charges, messages et rapports pour Vuthy) ; aucune écriture dans le dépôt, aucun git, aucune fusion ni publication (Gemini rend du texte, Claude relit, intègre et commite) ; pas de code sensible (`ui.js`, `core.js`, `actions.js`, `data.js`, `build.py`, synchro Supabase, calculs de charge, calories, macros, dépense, sécurité) ; aucun secret (clés, jetons, mots de passe).
- **Comment l'appeler** : refaire la copie en lecture `~/gemini-contexte/` (script privé `.private/outils/gemini-sync.sh` : tout le projet, `.private/` et la mémoire, secrets remplacés par `[SECRET RETIRÉ]`, consignes dans `GEMINI.md`), puis `agy -p "…" --model gemini-4-neon-high --sandbox --mode plan` lancé dans `~/gemini-contexte/`. Écrire dans la question « seulement lire des fichiers, aucune commande de terminal » (sinon l'appel revient vide). Jamais `--dangerously-skip-permissions`. Seule la Coordination appelle Gemini ; un domaine qui en a besoin le demande dans son rapport.
- **Suivi** : chaque compte-rendu porte la ligne « Gemini : N tâches, X gardées telles quelles, Y corrigées, Z refaites par Claude ». Une catégorie qui donne un résultat moins bon deux fois de suite n'est plus confiée à Gemini et Vuthy est prévenu. Quota Gemini épuisé : continuer sans Gemini, sans bloquer Vuthy.

## Organisation
- **Coordination** = la session principale : elle reçoit les demandes de Vuthy, les répartit aux sous-agents de domaine (`.claude/agents/` : nutrition, cuisine, muscu, programmes, amis, design, testeur), vérifie, fusionne et publie (skill `publier`).
- **Domaines** = un sous-agent ou une session par domaine, sur sa branche `sec/<domaine>` (worktree conseillé pour travailler en parallèle), qui livre avec la skill `livrer`.
- Toute modification importante est tracée dans `docs/journal.md` et `docs/ETAT.md` pour que les autres sessions la voient.

## Commandes utiles
- Compiler : `cd dev && python3 build.py --local` (copier/lier `../vendor`, `../icons` dans `dev/` si absents).
- Tests : `cd dev && python3 -m http.server 8765 &` puis `python3 testscenarios.py` (Playwright + Chrome).
