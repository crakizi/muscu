# App muscu + nutrition de Vuthy — règles pour Claude Code

PWA en ligne sur https://crakizi.github.io/muscu (dépôt **public** `crakizi/muscu`). Réponds toujours en **français simple** : Vuthy ne programme pas, ne lui demande jamais de taper une commande.

## Source de vérité (à lire au démarrage, dans cet ordre)
1. `docs/ETAT.md` — état actuel : fonctions en ligne, tâches en cours par domaine, bugs, décisions en attente, dépendances. **Toujours à jour.**
2. `docs/journal.md` — dernières modifications importantes (les 3 premières entrées suffisent).
3. `docs/regles.md` — règles de travail, domaines, branches, conflits, livraison, publication.
4. Les 3 fichiers de mémoire. **À chaque démarrage de session, sans exception** : `docs/questions-ouvertes.md` (ce qui attend Vuthy ; au moins les parties 1 et 2) et `docs/erreurs-a-ne-plus-faire.md` (en entier). Puis `docs/questions-tranchees.md`, le bloc de son domaine (ne jamais reposer une question réglée).
5. La skill `comparer-aux-concurrents` (`.claude/skills/`) : à lancer **avant toute nouvelle fonction ou modification d'une fonction**, avant les maquettes et le code. Ses résultats vont dans `.private/analyses/concurrents/comparaisons/`, jamais dans le dépôt public.
6. Selon la tâche : `docs/architecture.md`, `docs/design-system.md`, `docs/domaines/<domaine>.md`, `docs/vision-produit.md`, `docs/feuille-de-route.md`, `docs/decisions.md`.
7. **Sécurité** : lire `docs/securite.md` avant toute modification de la base, de la connexion, de l'IA, des paiements, des partages ou des fichiers ; ce qui est fait et ce qui reste : `docs/checklist-securite.md`.
8. Contexte privé (sur le Mac de Vuthy seulement, jamais commité) : `CLAUDE.local.md` et `.private/` — profil de Vuthy, cahier des charges complet, analyses des concurrents, historique des anciennes conversations.

## Les 3 règles qui priment
1. **Simplicité** : un écran = un but, 2-3 actions visibles au plus, le reste replié ; dire ce qui a été retiré.
2. **S'inspirer des meilleures apps, à notre sauce** : dire de quelle app vient l'idée et ce qu'on améliore.
3. **Ne rien casser** : jamais de push sur `main` sans le « publie » de Vuthy (le verrou du Mac reste installé, mais depuis le 20/12 Vuthy n'en a pas besoin : seul son « publie » compte ; ne jamais dire qu'il a cliqué sans l'avoir vu) ; jamais supprimer de fichier ou de branche, ni réécrire l'historique ; données hors ligne préservées ; clés et données personnelles jamais dans le dépôt public.
   **Identité de l'app** : avant de retirer, cacher, replier ou remplacer une fonction, lire `.private/projet/mes-idees.md` (privé, sur le Mac) et poser des questions à Vuthy (une à la fois, concrètes, en français simple) pour comprendre ce qu'il voulait ; on décide ensemble. Utiliser les skills quand elles servent (`superpowers:brainstorming` avant de concevoir une fonction).

## Délégation à Gemini (décidé par Vuthy le 12/12/2026)
Claude reste le cerveau et le seul responsable ; Gemini 4 Neon (CLI officiel `agy`, abonnement Google AI Pro de Vuthy, aucun outil tiers) est un assistant. **En cas de doute, Claude fait lui-même.** Économiser des tokens est un vrai but (demande de Vuthy du 19/12), mais jamais au prix de la qualité.
- **Catégories gardées** (essai du 12/12) : **A** lire et résumer de gros volumes (Claude vérifie les points importants dans les fichiers) ; **B** deuxième avis de relecture avant une grosse livraison (Claude trie : garde les vraies remarques, jette les fausses) ; **D** travail répétitif à format fixe — fiches du catalogue, traductions, données de test (Claude contrôle le format par programme et un échantillon sur le fond).
- **F — Images et visuels, pour chercher des pistes seulement** (essai du 12/12, décision de Vuthy : « oui nous aussi faut faire ça ») : identité visuelle, Kettle dans plusieurs poses (avec une image de référence pour qu'il reste le même), icône, illustrations d'écrans vides, badges, maquettes d'écrans en image, plus tard visuels de pub et captures App Store. Outil d'images intégré à `agy` (Nano Banana 2), lancé dans `~/gemini-images/` avec `--sandbox --mode accept-edits --add-dir ~/gemini-contexte` ; l'outil range ses images dans son propre dossier, Claude les recopie. Claude écrit la demande précise (taille, style, couleurs du design system, ce qu'il faut éviter) et vérifie chaque image (texte sans faute, rien de déformé, fidèle aux idées de Vuthy). **Chemin jusqu'à l'app, comme les applis connues (Duolingo)** : 1) pistes en image par Gemini, Vuthy choisit ; 2) redessin en vectoriel (SVG) aux couleurs exactes ; 3) animation en Rive ou Lottie aux moments clés. **L'app doit rester légère** (demande de Vuthy) : pas de vidéo ni de grosse image générée dans l'app ; annoncer le poids ajouté de chaque visuel avant de l'intégrer. Interdits : pas de vraies personnes, pas de marques ni de personnages d'autres apps, pas de copie du style exact d'une autre app ; aucune image n'entre dans l'app sans le choix de Vuthy ; les visuels d'exercices restent nos vidéos 3D maison.
- **Pas confié à Gemini** : recherche sur le web (C) et écriture de code (E) — essai non concluant ; à retester seulement si Vuthy le demande. **Exception décidée par Vuthy le 18/12** : le ramassage de diètes et de recettes sur Internet (sites, blogs, réseaux sociaux, vidéos, applis) peut être confié à Gemini pour le gros du travail ; Claude vérifie (format contrôlé par programme, calories recalculées par notre base, échantillon relu), textes réécrits, jamais de photos ni de données d'utilisateurs.
- **Jamais** : aucune décision (produit, design, choix entre maquettes, idées de Vuthy dans `mes-idees.md`, cahiers des charges, messages et rapports pour Vuthy) ; aucune écriture dans le dépôt, aucun git, aucune fusion ni publication (Gemini rend du texte, Claude relit, intègre et commite) ; pas de code sensible (`ui.js`, `core.js`, `actions.js`, `data.js`, `build.py`, synchro Supabase, calculs de charge, calories, macros, dépense, sécurité) ; aucun secret (clés, jetons, mots de passe).
- **Comment l'appeler** : refaire la copie en lecture `~/gemini-contexte/` (script privé `.private/outils/gemini-sync.sh` : tout le projet, `.private/` et la mémoire, secrets remplacés par `[SECRET RETIRÉ]`, consignes dans `GEMINI.md`), puis `agy -p "…" --model gemini-4-neon-high --sandbox --mode plan` lancé dans `~/gemini-contexte/`. Écrire dans la question « seulement lire des fichiers, aucune commande de terminal » (sinon l'appel revient vide). Jamais `--dangerously-skip-permissions`. Seule la Coordination appelle Gemini ; un domaine qui en a besoin le demande dans son rapport.
- **Suivi** : chaque compte-rendu porte la ligne « Gemini : N tâches, X gardées telles quelles, Y corrigées, Z refaites par Claude ». Une catégorie qui donne un résultat moins bon deux fois de suite n'est plus confiée à Gemini et Vuthy est prévenu. Quota Gemini épuisé : continuer sans Gemini, sans bloquer Vuthy.

## Délégation à Astra (décidé par Vuthy le 19/12/2026)
Astra (modèle d'OpenAI, appelé avec l'outil Codex intégré à l'appli ChatGPT du Mac, **connecté avec l'abonnement ChatGPT : jamais de clé API ni de facturation**) est un 2e assistant, comme Gemini. Claude reste le cerveau et le seul responsable.
- **Accord de Vuthy à chaque tâche** : le compte n'est pas celui de Vuthy. Avant chaque tâche, Claude la propose en une ligne (« Je te conseille Astra pour … : il verra …, environ … min ») et attend son oui. Sans ce oui, pas d'Astra.
- **Tâches possibles** : **A** lire et résumer de gros volumes ; **B** 2e avis de relecture, code compris, avant une grosse livraison (Claude trie les remarques) ; **D** travail répétitif à format fixe (Claude contrôle le format par programme et un échantillon sur le fond).
- **Ce qu'Astra voit** : seulement le contenu public du dépôt, copié dans `~/astra-contexte/` (`git archive` de la branche utile). Jamais `.private/`, `CLAUDE.local.md`, la mémoire de Claude, une clé ou une donnée personnelle. La consigne « lis seulement ce dossier, aucune autre commande » est écrite dans chaque question (le bac à sable de Codex empêche d'écrire, pas de lire ailleurs sur le Mac).
- **Comment l'appeler** : `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec -s read-only --ephemeral --skip-git-repo-check -C ~/astra-contexte -o <réponse.txt> "…"`. Jamais `--dangerously-bypass-approvals-and-sandbox`. Seule la Coordination appelle Astra.
- **Jamais** : aucune décision ; aucune écriture dans le dépôt, aucun git, aucune fusion ni publication (Astra rend du texte, Claude relit, intègre et commite) ; pas de code sensible à réécrire (`ui.js`, `core.js`, `actions.js`, `data.js`, `build.py`, synchro Supabase, calculs de charge, calories, macros, dépense, sécurité), relecture seulement.
- **Suivi** : chaque compte-rendu porte la ligne « Astra : N tâches, X gardées telles quelles, Y corrigées, Z refaites par Claude ». Une catégorie moins bonne deux fois de suite n'est plus confiée à Astra et Vuthy est prévenu. Quota épuisé ou refus de Vuthy : continuer sans Astra.

## Photos de plats avec ChatGPT (décidé par Vuthy le 18/12/2026)
Pour les photos des recettes et des diètes (vraies photos réalistes, Q47), Claude se sert de l'outil d'images de l'appli ChatGPT du Mac, **avec l'abonnement déjà payé : jamais de clé API ni de facturation** (si on en demande une, s'arrêter et demander à Vuthy). Claude reste le seul responsable, comme pour Gemini.
- **Comment** : Claude pilote l'appli sur le Mac (écran déverrouillé), dans une conversation réservée aux photos de plats. Il ne lit ni ne note rien des autres conversations du compte, et remet l'appli comme il l'a trouvée. Pour récupérer une image : l'ouvrir en grand et la capturer sans les boutons (ne jamais rogner le bas, ça décentre le plat).
- **Style** : la règle de style privée (`.private/propositions/2026-12-18-photos-plats/REGLE-DE-STYLE.md`) et les 6 photos modèles validées le 18/12. Claude vérifie chaque image : plat fidèle et bien centré, bols et assiettes vraiment ronds (mesurés), pas de rendu « IA », aucun texte, aucune personne ni main, aucune marque.
- **Jamais** : aucune décision (Vuthy choisit chaque image ; rien n'entre dans l'app sans son choix), aucun secret ni donnée personnelle dans les demandes, pas de code. Poids annoncé avant d'intégrer (≈ 30 à 60 Ko par photo en WebP 600×600).
- Gemini (catégorie F) reste en renfort pour chercher des pistes de visuels.
- **Suivi** : le compte-rendu porte la ligne « ChatGPT : N images, X gardées, Y refaites ».

## Organisation
- **Coordination** = la session principale : elle reçoit les demandes de Vuthy, les répartit aux sous-agents de domaine (`.claude/agents/` : nutrition, cuisine, muscu, programmes, amis, design, testeur, memoire), vérifie, fusionne et publie (skill `publier`).
- **Domaines** = un sous-agent ou une session par domaine, sur sa branche `sec/<domaine>` (worktree conseillé pour travailler en parallèle), qui livre avec la skill `livrer`.
- **Revue de la mémoire** : la Coordination lance la skill `revue-memoire` (agent `memoire`) **chaque dimanche** et **après chaque « publie »** de Vuthy. L'agent propose ; rien n'est supprimé, et ce qui touche une décision attend l'accord de Vuthy. Rapports dans `.private/revues-memoire/`.
- Toute modification importante est tracée dans `docs/journal.md` et `docs/ETAT.md` pour que les autres sessions la voient.

## Où sont les choses (rangé le 17/12/2026)
- **Ce dépôt** : `dev/src` (code de l'app web), `mobile/` (app iPhone), `docs/` (documents publics), `.claude/` (agents et skills).
- **`.private/`** (sur les ordinateurs de Vuthy seulement, dans `~/Applications/App/`, absent des autres dossiers de travail) :
  - `projet/` : les idées de Vuthy (`mes-idees.md`) et les cahiers en cours ;
  - `analyses/` : `concurrents/`, `nutrition/`, `exercices/`, `marche-et-outils/` ; son `LISEZMOI.md` dit quoi est où ;
  - `contexte/` (anciennes conversations), `propositions/` (maquettes et planches), `captures/`, `references/`, `rapports/`, `revues-memoire/`, `outils/` (scripts) ;
  - `archive/` : ce qui est vieux ou remplacé. À lire seulement pour l'historique, jamais comme source à jour.
- **`natif/`** (même endroit, pas dans git) : copie du projet Xcode de l'app Mac et de l'ancienne app iOS.
- **Autres dossiers de `~/Applications`** : copies de travail git, outils et sauvegardes ; liste dans `docs/ETAT.md`, « Où sont les choses ».
- **Ranger** : ne rien supprimer ; le vieux va dans `archive/` ; après un déplacement, corriger tous les chemins et vérifier par une recherche.

## Commandes utiles
- Compiler : `cd dev && python3 build.py --local` (copier/lier `../vendor`, `../icons` dans `dev/` si absents).
- Tests : `cd dev && python3 -m http.server 8765 &` puis `python3 testscenarios.py` (Playwright + Chrome).
