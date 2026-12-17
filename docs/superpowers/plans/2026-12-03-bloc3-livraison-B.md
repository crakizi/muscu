# Bloc 3 · Livraison B — Écran Records (Moi | Amis)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal :** « Tous les records › » ouvre l'écran **Records** de la maquette (écrans 3 et 4). L'onglet **Moi** montre tous les records, groupés par période, avec leur type en pastille. L'onglet **Amis** est prêt, mais caché tant que la règle 3 n'est pas remplie.

**Architecture :**
- `dev/src/progres.js` :
  - `recordLog` produit des records de 3 types par exercice et par séance : `top` (1RM, ou REPS / TEMPS / DISTANCE selon la mesure), `charge`, `reps` ;
  - `progSubHTML("records")` dessine l'écran ; il appelle `friendRecords()` pour décider d'afficher l'onglet Amis ;
  - l'ancienne liste devient un bloc replié en bas de « Moi ».
- `dev/src/core.js` : `workoutRecords()` compte les lignes de `recordLog`. Le badge « N records » d'une séance et la tuile Records de l'Accueil donnent ainsi le même nombre que l'écran Records.
- Sur l'iPhone, Progrès est la page web dans la WebView : il n'y a rien de natif à faire.

**Spec :** `.private/archive/message-bloc3-progres.md` (livraison B), maquette `maquette-progres-finale.png`, écrans 3 et 4.

## Décisions de Vuthy (03/12)
- **Plusieurs records le même jour sur le même exercice** : une ligne par record (1RM, CHARGE, REPS). Si la même série bat plusieurs records, elle n'a qu'une seule ligne.
- **Ancienne liste « Ta meilleure série de chaque exercice »** : gardée en bas de « Moi », repliée (« Ma meilleure série par exercice »).

## Règles de calcul (mes choix, à valider dans le rapport)
Toujours sur les séances terminées et les séries `statSets`. La 1re fois sur un exercice ne compte pas, une égalité non plus. On compare toujours avec les séances d'avant.
- **top** : la meilleure série selon `setScore` (règle des livraisons précédentes). La pastille dépend de la mesure :
  - poids × reps, lesté, assisté → « 1RM » ;
  - reps seules → « REPS » ;
  - durée → « TEMPS » ;
  - distance → « DISTANCE ».
- **CHARGE** (poids × reps et lesté seulement) : la série la plus lourde de la séance (à égalité, celle qui a le plus de reps), strictement plus lourde que toutes les séries d'avant, et au-dessus de 0 kg.
- **REPS** (poids × reps, lesté, assisté) :
  - une série est un record de reps si elle a plus de reps que toutes les séries d'avant faites **à cette charge ou plus lourd** (assisté : avec autant d'aide ou moins) ;
  - il faut qu'au moins une série d'avant existe à cette charge ou plus lourd ;
  - si plusieurs séries de la séance sont des records de reps, on garde la plus lourde (puis celle qui a le plus de reps).
- **Même série, plusieurs records** : on garde une seule ligne. Ordre d'importance : 1RM, puis CHARGE, puis REPS.
- **Groupes** : « Cette semaine » (depuis lundi), puis un groupe par mois (« Novembre » ; « Décembre 2025 » pour une autre année). Le plus récent en haut.
  - Dans une séance, les records suivent l'ordre des exercices, puis l'ordre d'importance.
- **Date à droite** : « 2 déc. ».
- **Records récents** (carte de l'écran Progrès) : les mêmes lignes ; un seul record par exercice, le plus récent, puis le plus important.
- **Toast « Nouveau record » en séance** : pas changé (seulement le type top). L'étendre à CHARGE et REPS est à proposer à Vuthy.

## Amis (prêt, caché : règle 3)
- L'onglet « Amis » et le sélecteur Moi | Amis s'affichent **seulement si** `amisOn()` est vrai **et** qu'un ami de `frFriends()` a un partage `kind: 'record'` dans `FR.shares`.
- Le contenu de `payload` est proposé : `{ exId, mt, w, r, e1rm, date }`.
- Il y a 2 cartes :
  - **Derniers records de tes amis** : avatar à initiale, prénom, exercice · « hier / il y a N j », charge × reps ;
  - **« <exercice> entre amis »** : classement par 1RM estimé (toi + les amis qui l'ont partagé), avec un sélecteur « Change d'exercice ».
- Ligne grise : « Seulement les amis qui partagent leurs records (privé par défaut). »
- **👏** : rien n'existe dans le schéma Amis (`sec/amis`). On ne montre pas de faux bouton. La table `fr_cheers` et le type de partage `record` sont proposés à Vuthy dans le rapport (SQL écrit, pas exécuté).

## Global Constraints
- Jetons du design system seulement ; pastilles = mêmes couleurs que « NOUVEAU » (clair et sombre).
- Aucune clé du Store créée, renommée ou supprimée. L'état d'écran est dans `S` (`S.recTab`, `S.pgRankEx`).
- Séance en cours exclue. Pas de score de force, de rang, d'XP ni de ligue.

## Review Focus
1. Exercices lestés, assistés, au temps, à la distance et aux reps seules : bonne pastille, pas de « 0 kg », pas de CHARGE pour l'assisté.
2. Séries identiques (même charge, mêmes reps) dans une séance : une seule ligne, pas de doublon.
3. Historique de plusieurs années : groupes avec l'année, ordre correct.
4. Aucune séance, ou une seule : texte d'attente, ni NaN ni « undefined ».
5. Écran étroit (375 px) : nom coupé avec « … », la valeur, la pastille et la date restent lisibles.

---

### Task 1 : calculs (recordLog multi-types, workoutRecords)
- [ ] Test : `testrecords.py`, section calculs (types, dédoublonnage, REPS « à cette charge ou plus », assisté, temps, groupes).
- [ ] Code : `recordLog`, `recentRecords` (tri par importance), `workoutRecords` (comptes de lignes), `recordGroups`.
- [ ] Les tests passent, et `testprogres` / `testprogresfix` restent verts.

### Task 2 : écran Records (Moi + ancienne liste repliée + Amis caché)
- [ ] Test : rendu (titres de groupes, pastilles, dates, tap = fiche Historique, bloc replié, pas d'onglets sans amis, onglets et classement avec de faux amis marqués TEST).
- [ ] Code : `progSubHTML("records")`, CSS `.pgtag` / `.pgdate`, actions `recTab` et `pgRankEx`.
- [ ] Captures (clair, sombre, 375 px), testdesign2 (contrastes).

### Task 3 : livrer
- [ ] Toute la batterie (web + node + tsc + eslint), iPhone (simulateur), planches, ETAT, journal, domaines/muscu.md, rapport.

## Après la relecture indépendante (03/12)
- REPS : « à cette charge ou plus lourd » donnait un record à toute charge plus légère jamais faite (série de dégagement). Nouvelle règle : plus de reps qu'avant à une charge **déjà faite** (et pas moins que toute charge plus lourde). Si c'est faux : quelques records « REPS » en moins pour des charges nouvelles plus légères.
- REPS cherché parmi les séries qui n'ont pas déjà une ligne (100 × 6 en 1RM n'efface plus 80 × 12 en REPS).
- Lesté sans lest / assisté sans aide : pastille REPS au lieu de 1RM.
- Noms sur 2 lignes (`.pgrecs`, `.pgrec`), légende limitée aux pastilles affichées, pastille aussi dans « Records récents ».
- Amis (caché) : nom de l'exercice inconnu pris dans le `title` du partage, résumé trop long coupé, initiale = 1er caractère entier.
- Tests : `dev/testrecords.py` 55/55 (12 vérifications ajoutées, toutes vues en échec avant la correction).
